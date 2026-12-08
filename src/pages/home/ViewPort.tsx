import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useMemo,
    useCallback,
    type MouseEvent as ReactMouseEvent,
} from "react";

import {
    Box,
    Stack,
    Paper,
    Typography,
    IconButton,
    Tooltip,
    Chip,
    alpha,
    useTheme,
} from "@mui/material";

import {
    CenterFocusStrongRounded,
    FitScreenRounded,
    MyLocationRounded,
    LayersRounded,
    AltRouteRounded,
    MapRounded,
    VisibilityRounded,
    VisibilityOffRounded,
    Inventory2Rounded,
    LocationOnRounded,
    WarningAmberRounded,
    OpenWithRounded,
    CloseRounded,
} from "@mui/icons-material";

import Draggable, {
    type DraggableData,
} from "react-draggable";

import {
    useAtom,
    useAtomValue,
    useSetAtom,
} from "jotai";

import {
    selectedTasksAtom,
    inventoriesAtom,
    mapLocationsAtom,
    scaleAtom,
    selectedLocationsAtom,
    shelvesAtom,
    transportTasksAtom,
    polygonAnnotationsAtom,
    textAnnotationsAtom,
} from "../../store";

import { LocationMapElement } from "../../components/LocationMapElement";

import { LocationDialog } from "../../components/LocationDialog";

import { TaskArrowManager } from "../../components/TaskArrowManager";

import { useDialog } from "../../hooks/useDialog";

import { getLocationElementId } from "../../types/location";

import type { Rectangle } from "../../types/rectangle";

import { intersect } from "../../types/map";

import type { InventoryMapModel } from "../../types/inventory";

import {
    generateLocationSelectedEvent,
    generateShelfSelectedEvent,
} from "../../types/event";

import {
    getAnnotationElementId,
    getPolygonAnnotationStyle,
    getTextAnnotationStyle,
} from "../../types/annotation";

import { enqueueSnackbar } from "notistack";


/* =========================================================
   WCM INTELLIGENCE
   Enterprise Warehouse Visualization Engine
   ========================================================= */


/* =========================================================
   1. COMPONENT TYPES
   ========================================================= */

interface Props {
    mapW: number;
    mapH: number;
}

interface Point {
    x: number;
    y: number;
}

interface ViewportSize {
    w: number;
    h: number;
}


/* =========================================================
   2. WAREHOUSE MAP CONFIGURATION
   ========================================================= */

const BORDER_WIDTH = 150;

const OVERSCAN = 250;

const MIN_ZOOM = 0.22;

const MAX_ZOOM = 1;

const DRAG_THRESHOLD = 5;

const MINIMAP_WIDTH = 200;

const MINIMAP_HEIGHT = 125;

const EMPTY_INVENTORIES: InventoryMapModel[] = [];

const ZOOM_LEVELS = [
    0.22,
    0.24,
    0.26,
    0.29,
    0.32,
    0.35,
    0.39,
    0.42,
    0.47,
    0.51,
    0.56,
    0.62,
    0.68,
    0.75,
    0.83,
    0.91,
    1,
];


/* =========================================================
   3. WAREHOUSE UTILITY FUNCTIONS
   ========================================================= */

function clamp(
    value: number,
    min: number,
    max: number
): number {
    return Math.max(
        min,
        Math.min(max, value)
    );
}

function safeDimension(
    value: number
): number {
    return Number.isFinite(value) &&
        value > 0
        ? value
        : 0;
}

function safeScale(
    value: number
): number {
    return Number.isFinite(value) &&
        value > 0
        ? clamp(value, MIN_ZOOM, MAX_ZOOM)
        : 1;
}

function formatNumber(
    value: number
): string {
    return new Intl.NumberFormat(
        "en-US"
    ).format(value);
}

function getCanvasBounds(
    canvasW: number,
    canvasH: number,
    viewportW: number,
    viewportH: number
) {
    return {
        left: Math.min(
            0,
            viewportW - canvasW
        ),

        right: Math.max(
            0,
            viewportW - canvasW
        ),

        top: Math.min(
            0,
            viewportH - canvasH
        ),

        bottom: Math.max(
            0,
            viewportH - canvasH
        ),
    };
}

function clampPosition(
    position: Point,
    bounds: ReturnType<
        typeof getCanvasBounds
    >
): Point {
    return {
        x: clamp(
            position.x,
            bounds.left,
            bounds.right
        ),

        y: clamp(
            position.y,
            bounds.top,
            bounds.bottom
        ),
    };
}

function getFitScale(
    mapW: number,
    mapH: number,
    viewportW: number,
    viewportH: number
): number {
    if (
        mapW <= 0 ||
        mapH <= 0 ||
        viewportW <= 0 ||
        viewportH <= 0
    ) {
        return 1;
    }

    const availableWidth = Math.max(
        1,
        viewportW - 48
    );

    const availableHeight = Math.max(
        1,
        viewportH - 48
    );

    const targetScale = Math.min(
        availableWidth / mapW,
        availableHeight / mapH,
        MAX_ZOOM
    );

    const supportedScale = [
        ...ZOOM_LEVELS,
    ]
        .reverse()
        .find(
            (level) =>
                level <= targetScale
        );

    return supportedScale ?? MIN_ZOOM;
}


/* =========================================================
   4. REUSABLE MAP CONTROL BUTTON
   ========================================================= */

interface MapButtonProps {
    title: string;
    children: React.ReactNode;
    onClick: () => void;
    active?: boolean;
    disabled?: boolean;
}

function MapButton({
    title,
    children,
    onClick,
    active,
    disabled = false,
}: MapButtonProps) {
    const theme = useTheme();

    return (
        <Tooltip
            title={title}
            placement="left"
            arrow
        >
            <span>
                <IconButton
                    size="small"
                    aria-label={title}
                    aria-pressed={active}
                    disabled={disabled}
                    onClick={onClick}
                    sx={{
                        width: 38,
                        height: 38,

                        borderRadius: 2,

                        color: active
                            ? "primary.main"
                            : "text.secondary",

                        bgcolor: active
                            ? alpha(
                                theme.palette.primary.main,
                                0.12
                            )
                            : "transparent",

                        "&:hover": {
                            bgcolor: alpha(
                                theme.palette.primary.main,
                                0.1
                            ),

                            color: "primary.main",
                        },

                        "&.Mui-focusVisible": {
                            outline: `2px solid ${theme.palette.primary.main}`,
                        },
                    }}
                >
                    {children}
                </IconButton>
            </span>
        </Tooltip>
    );
}


/* =========================================================
   5. MAIN WAREHOUSE VIEWPORT
   ========================================================= */

export function ViewPort({
    mapW,
    mapH,
}: Props) {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const dialog = useDialog();


    /* =====================================================
       6. EXISTING WAREHOUSE STATE
       ===================================================== */

    const [scale, setScale] =
        useAtom(scaleAtom);

    const locations =
        useAtomValue(mapLocationsAtom);

    const shelves =
        useAtomValue(shelvesAtom);

    const inventories =
        useAtomValue(inventoriesAtom);

    const tasks =
        useAtomValue(transportTasksAtom);

    const selectedLocations =
        useAtomValue(selectedLocationsAtom);

    const setSelectedTasks =
        useSetAtom(selectedTasksAtom);

    const polygonAnnotations =
        useAtomValue(polygonAnnotationsAtom);

    const textAnnotations =
        useAtomValue(textAnnotationsAtom);


    /* =====================================================
       7. VIEWPORT REFERENCES
       ===================================================== */

    const viewportRef =
        useRef<HTMLDivElement | null>(null);

    const dragNodeRef =
        useRef<HTMLDivElement | null>(null);

    const dragStartRef =
        useRef<Point>({
            x: 0,
            y: 0,
        });

    const dragMovedRef =
        useRef(false);

    const suppressClickUntilRef =
        useRef(0);

    const dialogLockRef =
        useRef(false);

    const previousScaleRef =
        useRef(safeScale(scale));

    const previousViewportRef =
        useRef<ViewportSize>({
            w: 0,
            h: 0,
        });

    const pendingFocusRef =
        useRef<Point | null>(null);

    const animationFrameRef =
        useRef<number | null>(null);

    const pendingPositionRef =
        useRef<Point | null>(null);


    /* =====================================================
       8. LOCAL VIEWPORT STATE
       ===================================================== */

    const [viewportSize, setViewportSize] =
        useState<ViewportSize>({
            w: 0,
            h: 0,
        });

    const [position, setPosition] =
        useState<Point>({
            x: 0,
            y: 0,
        });

    const [isDragging, setIsDragging] =
        useState(false);

    const [showAnnotations, setShowAnnotations] =
        useState(true);

    const [showTransportArrows, setShowTransportArrows] =
        useState(true);

    const [showMinimap, setShowMinimap] =
        useState(true);

    const [showGrid, setShowGrid] =
        useState(true);


    /* =====================================================
       9. ENTERPRISE MAP COLORS
       ===================================================== */

    const colors = {
        background: darkMode
            ? "#0B1220"
            : "#F8FAFC",

        surface: darkMode
            ? "#111C30"
            : "#FFFFFF",

        border: darkMode
            ? "#334155"
            : "#CBD5E1",

        grid: darkMode
            ? "#1E293B"
            : "#E2E8F0",

        majorGrid: darkMode
            ? "#334155"
            : "#CBD5E1",

        primary: darkMode
            ? "#60A5FA"
            : "#2563EB",

        muted: darkMode
            ? "#94A3B8"
            : "#64748B",

        available: "#10B981",

        occupied: "#3B82F6",

        exception: "#EF4444",

        disabled: "#94A3B8",

        transit: "#8B5CF6",

        selected: "#0891B2",
    };


    /* =====================================================
       10. WAREHOUSE DIMENSIONS
       ===================================================== */

    const warehouseWidth =
        safeDimension(mapW);

    const warehouseHeight =
        safeDimension(mapH);

    const currentScale =
        safeScale(scale);

    const mapReady =
        warehouseWidth > 0 &&
        warehouseHeight > 0;

    const canvasW =
        Math.round(
            warehouseWidth * currentScale
        ) +
        BORDER_WIDTH * 2;

    const canvasH =
        Math.round(
            warehouseHeight * currentScale
        ) +
        BORDER_WIDTH * 2;


    /* =====================================================
       11. RESPONSIVE VIEWPORT MEASUREMENT

       Measure the actual dashboard map container instead
       of using the entire browser window.
       ===================================================== */

    useLayoutEffect(() => {
        const element =
            viewportRef.current;

        if (!element) {
            return;
        }

        const measure = () => {
            const width =
                element.clientWidth;

            const height =
                element.clientHeight;

            setViewportSize((previous) => {
                if (
                    previous.w === width &&
                    previous.h === height
                ) {
                    return previous;
                }

                return {
                    w: width,
                    h: height,
                };
            });
        };

        measure();

        if (
            typeof ResizeObserver !==
            "undefined"
        ) {
            const observer =
                new ResizeObserver(measure);

            observer.observe(element);

            return () => {
                observer.disconnect();
            };
        }

        window.addEventListener(
            "resize",
            measure
        );

        return () => {
            window.removeEventListener(
                "resize",
                measure
            );
        };
    }, []);


    /* =====================================================
       12. DRAGGABLE WAREHOUSE BOUNDS
       ===================================================== */

    const draggableBounds = useMemo(() => {
        return getCanvasBounds(
            canvasW,
            canvasH,
            viewportSize.w,
            viewportSize.h
        );
    }, [
        canvasW,
        canvasH,
        viewportSize.w,
        viewportSize.h,
    ]);


    /* =====================================================
       13. OPTIMIZED WAREHOUSE DATA INDEXES

       Avoid repeatedly searching all inventory records
       for every rendered warehouse location.
       ===================================================== */

    const warehouseIndex = useMemo(() => {
        const locationByCode = new Map<
            string,
            typeof locations[number]
        >();

        const shelfByCode = new Map<
            string,
            typeof shelves[number]
        >();

        const shelfByLocation = new Map<
            string,
            typeof shelves[number]
        >();

        const inventoryByShelf = new Map<
            string,
            InventoryMapModel[]
        >();

        const departingTaskByLocation =
            new Map<
                string,
                typeof tasks[number]
            >();

        const arrivingTasksByLocation =
            new Map<
                string,
                typeof tasks
            >();

        const activeShelfCodes =
            new Set<string>();

        const destinationLocationCodes =
            new Set<string>();


        /* Index warehouse locations */

        for (const location of locations) {
            locationByCode.set(
                location.code,
                location
            );
        }


        /* Index warehouse racks */

        for (const shelf of shelves) {
            if (
                !shelfByCode.has(shelf.code)
            ) {
                shelfByCode.set(
                    shelf.code,
                    shelf
                );
            }

            if (
                shelf.locationCode != null &&
                !shelfByLocation.has(
                    shelf.locationCode
                )
            ) {
                shelfByLocation.set(
                    shelf.locationCode,
                    shelf
                );
            }
        }


        /* Index inventory records */

        for (const inventory of inventories) {
            if (
                inventory.shelfCode == null
            ) {
                continue;
            }

            const shelfCode =
                inventory.shelfCode;

            let records =
                inventoryByShelf.get(
                    shelfCode
                );

            if (!records) {
                records = [];

                inventoryByShelf.set(
                    shelfCode,
                    records
                );
            }

            records.push(inventory);
        }


        /* Index warehouse transport tasks */

        for (const task of tasks) {
            if (task.shelfCode != null) {
                activeShelfCodes.add(
                    task.shelfCode
                );
            }

            if (
                task.startLocationCode != null
            ) {
                if (
                    !departingTaskByLocation.has(
                        task.startLocationCode
                    )
                ) {
                    departingTaskByLocation.set(
                        task.startLocationCode,
                        task
                    );
                }
            }

            if (
                task.endLocationCode != null
            ) {
                destinationLocationCodes.add(
                    task.endLocationCode
                );

                let arrivingTasks =
                    arrivingTasksByLocation.get(
                        task.endLocationCode
                    );

                if (!arrivingTasks) {
                    arrivingTasks = [];

                    arrivingTasksByLocation.set(
                        task.endLocationCode,
                        arrivingTasks
                    );
                }

                arrivingTasks.push(task);
            }
        }

        return {
            locationByCode,
            shelfByCode,
            shelfByLocation,
            inventoryByShelf,
            departingTaskByLocation,
            arrivingTasksByLocation,
            activeShelfCodes,
            destinationLocationCodes,
        };
    }, [
        locations,
        shelves,
        inventories,
        tasks,
    ]);


    /* =====================================================
       14. SELECTED WAREHOUSE LOCATIONS
       ===================================================== */

    const selectedLocationSet =
        useMemo(() => {
            return new Set(
                selectedLocations
            );
        }, [selectedLocations]);

    const selectedLocationKey =
        useMemo(() => {
            return JSON.stringify(
                [...selectedLocationSet]
                    .sort()
            );
        }, [selectedLocationSet]);


    /* =====================================================
       15. WAREHOUSE OPERATIONAL COUNTERS

       All values are calculated from existing data.
       No fictional warehouse statistics are used.
       ===================================================== */

    const warehouseStats = useMemo(() => {
        let occupied = 0;

        let available = 0;

        let disabled = 0;

        let unassignedRacks = 0;

        for (const location of locations) {
            const shelf =
                warehouseIndex
                    .shelfByLocation
                    .get(location.code);

            if (!location.enabled) {
                disabled++;
                continue;
            }

            if (shelf) {
                occupied++;
                continue;
            }

            if (
                !warehouseIndex
                    .destinationLocationCodes
                    .has(location.code)
            ) {
                available++;
            }
        }

        for (const shelf of shelves) {
            if (
                shelf.locationCode == null ||
                !warehouseIndex
                    .locationByCode
                    .has(shelf.locationCode)
            ) {
                unassignedRacks++;
            }
        }

        return {
            totalLocations:
                locations.length,

            occupied,

            available,

            disabled,

            unassignedRacks,

            inventoryRecords:
                inventories.length,

            transportTasks:
                tasks.length,
        };
    }, [
        locations,
        shelves,
        inventories.length,
        tasks.length,
        warehouseIndex,
    ]);


    /* =====================================================
       16. CENTER MAP ON A WAREHOUSE COORDINATE
       ===================================================== */

    const centerOnPoint = useCallback(
        (
            point: Point,
            targetScale = currentScale
        ) => {
            const targetCanvasW =
                Math.round(
                    warehouseWidth *
                    targetScale
                ) +
                BORDER_WIDTH * 2;

            const targetCanvasH =
                Math.round(
                    warehouseHeight *
                    targetScale
                ) +
                BORDER_WIDTH * 2;

            const bounds =
                getCanvasBounds(
                    targetCanvasW,
                    targetCanvasH,
                    viewportSize.w,
                    viewportSize.h
                );

            const nextPosition =
                clampPosition(
                    {
                        x:
                            viewportSize.w / 2 -
                            BORDER_WIDTH -
                            point.x * targetScale,

                        y:
                            viewportSize.h / 2 -
                            BORDER_WIDTH -
                            point.y * targetScale,
                    },
                    bounds
                );

            setPosition(nextPosition);
        },
        [
            currentScale,
            warehouseWidth,
            warehouseHeight,
            viewportSize.w,
            viewportSize.h,
        ]
    );


    /* =====================================================
       17. CENTER ENTIRE WAREHOUSE
       ===================================================== */

    const handleCenterMap =
        useCallback(() => {
            centerOnPoint({
                x: warehouseWidth / 2,

                y: warehouseHeight / 2,
            });
        }, [
            centerOnPoint,
            warehouseWidth,
            warehouseHeight,
        ]);


    /* =====================================================
       18. FIT WAREHOUSE TO SCREEN
       ===================================================== */

    const handleFitMap =
        useCallback(() => {
            if (
                !mapReady ||
                viewportSize.w <= 0 ||
                viewportSize.h <= 0
            ) {
                return;
            }

            const nextScale =
                getFitScale(
                    warehouseWidth,
                    warehouseHeight,
                    viewportSize.w,
                    viewportSize.h
                );

            const center = {
                x: warehouseWidth / 2,

                y: warehouseHeight / 2,
            };

            if (
                nextScale !== currentScale
            ) {
                pendingFocusRef.current =
                    center;

                setScale(nextScale);
            } else {
                centerOnPoint(
                    center,
                    nextScale
                );
            }

            if (
                warehouseWidth * nextScale >
                    viewportSize.w ||
                warehouseHeight * nextScale >
                    viewportSize.h
            ) {
                enqueueSnackbar(
                    "The warehouse exceeds the available viewport at minimum zoom.",
                    {
                        variant: "info",
                    }
                );
            }
        }, [
            mapReady,
            warehouseWidth,
            warehouseHeight,
            viewportSize.w,
            viewportSize.h,
            currentScale,
            setScale,
            centerOnPoint,
        ]);


    /* =====================================================
       19. KEEP MAP CENTERED DURING ZOOM AND RESIZE
       ===================================================== */

    useLayoutEffect(() => {
        if (
            viewportSize.w <= 0 ||
            viewportSize.h <= 0
        ) {
            return;
        }

        const oldScale =
            previousScaleRef.current;

        const oldViewport =
            previousViewportRef.current;

        const firstMeasurement =
            oldViewport.w === 0 ||
            oldViewport.h === 0;

        const requestedFocus =
            pendingFocusRef.current;

        pendingFocusRef.current = null;

        previousScaleRef.current =
            currentScale;

        previousViewportRef.current =
            viewportSize;

        setPosition((previous) => {
            let focus: Point;

            if (requestedFocus) {
                focus = requestedFocus;
            } else if (firstMeasurement) {
                focus = {
                    x: warehouseWidth / 2,

                    y: warehouseHeight / 2,
                };
            } else {
                focus = {
                    x:
                        (
                            oldViewport.w / 2 -
                            previous.x -
                            BORDER_WIDTH
                        ) / oldScale,

                    y:
                        (
                            oldViewport.h / 2 -
                            previous.y -
                            BORDER_WIDTH
                        ) / oldScale,
                };
            }

            return clampPosition(
                {
                    x:
                        viewportSize.w / 2 -
                        BORDER_WIDTH -
                        focus.x * currentScale,

                    y:
                        viewportSize.h / 2 -
                        BORDER_WIDTH -
                        focus.y * currentScale,
                },
                draggableBounds
            );
        });
    }, [
        currentScale,
        viewportSize,
        warehouseWidth,
        warehouseHeight,
        draggableBounds,
    ]);


    /* =====================================================
       20. FOCUS SELECTED SEARCH RESULTS
       ===================================================== */

    const handleFocusSelection =
        useCallback(() => {
            const matchingLocations =
                selectedLocations
                    .map((code) =>
                        warehouseIndex
                            .locationByCode
                            .get(code)
                    )
                    .filter(
                        (
                            location
                        ): location is NonNullable<
                            typeof location
                        > =>
                            location != null
                    );

            if (
                matchingLocations.length === 0
            ) {
                return;
            }

            let minX = Infinity;

            let minY = Infinity;

            let maxX = -Infinity;

            let maxY = -Infinity;

            for (
                const location
                of matchingLocations
            ) {
                minX = Math.min(
                    minX,
                    location.x
                );

                minY = Math.min(
                    minY,
                    location.y
                );

                maxX = Math.max(
                    maxX,
                    location.x + location.w
                );

                maxY = Math.max(
                    maxY,
                    location.y + location.h
                );
            }

            if (
                !Number.isFinite(minX) ||
                !Number.isFinite(minY) ||
                !Number.isFinite(maxX) ||
                !Number.isFinite(maxY)
            ) {
                return;
            }

            centerOnPoint({
                x: (minX + maxX) / 2,

                y: (minY + maxY) / 2,
            });
        }, [
            selectedLocations,
            warehouseIndex.locationByCode,
            centerOnPoint,
        ]);


    /* Automatically navigate when search selection changes */

    const lastSelectionKeyRef =
        useRef("");

    useEffect(() => {
        if (
            viewportSize.w <= 0 ||
            viewportSize.h <= 0
        ) {
            return;
        }

        if (
            lastSelectionKeyRef.current ===
            selectedLocationKey
        ) {
            return;
        }

        lastSelectionKeyRef.current =
            selectedLocationKey;

        if (
            selectedLocationSet.size > 0
        ) {
            handleFocusSelection();
        }
    }, [
        selectedLocationKey,
        selectedLocationSet.size,
        viewportSize.w,
        viewportSize.h,
        handleFocusSelection,
    ]);


    /* =====================================================
       21. SMOOTH MAP DRAGGING
       ===================================================== */

    const handleDragStart = (
        _event: unknown,
        data: DraggableData
    ) => {
        dragStartRef.current = {
            x: data.x,
            y: data.y,
        };

        dragMovedRef.current = false;

        setIsDragging(true);
    };

    const handleDrag = (
        _event: unknown,
        data: DraggableData
    ) => {
        const distance = Math.hypot(
            data.x -
                dragStartRef.current.x,

            data.y -
                dragStartRef.current.y
        );

        if (
            distance >= DRAG_THRESHOLD
        ) {
            dragMovedRef.current = true;
        }

        pendingPositionRef.current = {
            x: data.x,
            y: data.y,
        };

        if (
            animationFrameRef.current != null
        ) {
            return;
        }

        animationFrameRef.current =
            requestAnimationFrame(() => {
                animationFrameRef.current =
                    null;

                const nextPosition =
                    pendingPositionRef.current;

                if (nextPosition) {
                    setPosition(
                        clampPosition(
                            nextPosition,
                            draggableBounds
                        )
                    );
                }
            });
    };

    const handleDragStop = (
        _event: unknown,
        data: DraggableData
    ) => {
        if (
            animationFrameRef.current != null
        ) {
            cancelAnimationFrame(
                animationFrameRef.current
            );

            animationFrameRef.current =
                null;
        }

        pendingPositionRef.current = null;

        setPosition(
            clampPosition(
                {
                    x: data.x,
                    y: data.y,
                },
                draggableBounds
            )
        );

        if (dragMovedRef.current) {
            suppressClickUntilRef.current =
                Date.now() + 250;
        }

        setIsDragging(false);
    };

    useEffect(() => {
        return () => {
            if (
                animationFrameRef.current != null
            ) {
                cancelAnimationFrame(
                    animationFrameRef.current
                );
            }
        };
    }, []);


    /* =====================================================
       22. MOUSE WHEEL ZOOM

       Ctrl + wheel or Cmd + wheel.
       Normal wheel scrolling remains available.
       ===================================================== */

    useEffect(() => {
        const element =
            viewportRef.current;

        if (!element) {
            return;
        }

        let lastZoomTime = 0;

        const handleWheel = (
            event: WheelEvent
        ) => {
            if (
                !event.ctrlKey &&
                !event.metaKey
            ) {
                return;
            }

            event.preventDefault();

            if (
                event.deltaY === 0 ||
                Date.now() - lastZoomTime < 80
            ) {
                return;
            }

            lastZoomTime = Date.now();

            const zoomIn =
                event.deltaY < 0;

            setScale((previous) => {
                const previousScale =
                    safeScale(previous);

                if (zoomIn) {
                    return (
                        ZOOM_LEVELS.find(
                            (level) =>
                                level >
                                previousScale +
                                0.000001
                        ) ??
                        previousScale
                    );
                }

                return (
                    [...ZOOM_LEVELS]
                        .reverse()
                        .find(
                            (level) =>
                                level <
                                previousScale -
                                0.000001
                        ) ??
                    previousScale
                );
            });
        };

        element.addEventListener(
            "wheel",
            handleWheel,
            {
                passive: false,
            }
        );

        return () => {
            element.removeEventListener(
                "wheel",
                handleWheel
            );
        };
    }, [setScale]);


    /* =====================================================
       23. LOCATION CLICK INTERACTIONS

       Preserve the existing warehouse event contracts.
       ===================================================== */

    const handleClick = async (
        event: ReactMouseEvent<HTMLDivElement>,
        isDoubleClick: boolean
    ) => {
        if (
            isDragging ||
            Date.now() <
                suppressClickUntilRef.current
        ) {
            return;
        }

        const target =
            event.target;

        if (
            !(target instanceof Element)
        ) {
            return;
        }

        const locationElement =
            target.closest(
                "[data-location-code]"
            );

        if (
            !locationElement ||
            !event.currentTarget.contains(
                locationElement
            )
        ) {
            return;
        }

        const locationCode =
            locationElement.getAttribute(
                "data-location-code"
            );

        if (!locationCode) {
            return;
        }

        event.preventDefault();


        /* Double-click: open location details */

        if (isDoubleClick) {
            if (dialogLockRef.current) {
                return;
            }

            dialogLockRef.current = true;

            try {
                await dialog.open(
                    LocationDialog,
                    {
                        code: locationCode,
                    }
                );
            } catch (error) {
                console.error(
                    "Unable to open warehouse location:",
                    error
                );

                enqueueSnackbar(
                    "Unable to open location details. Please try again.",
                    {
                        variant: "error",
                    }
                );
            } finally {
                dialogLockRef.current =
                    false;
            }

            return;
        }


        /* Single-click: preserve transport selection */

        setSelectedTasks({
            locationCode,
        });

        const shelf =
            warehouseIndex
                .shelfByLocation
                .get(locationCode);

        if (shelf) {
            const hasActiveTask =
                warehouseIndex
                    .activeShelfCodes
                    .has(shelf.code);

            if (
                shelf.enabled &&
                !hasActiveTask
            ) {
                window.dispatchEvent(
                    generateShelfSelectedEvent(
                        shelf.code
                    )
                );
            }

            return;
        }

        const location =
            warehouseIndex
                .locationByCode
                .get(locationCode);

        const hasArrivingTask =
            warehouseIndex
                .destinationLocationCodes
                .has(locationCode);

        if (
            location &&
            location.enabled &&
            !hasArrivingTask
        ) {
            window.dispatchEvent(
                generateLocationSelectedEvent(
                    locationCode
                )
            );
        }
    };


    /* =====================================================
       24. VIEWPORT CULLING WITH OVERSCAN

       Only render locations and annotations near the
       visible viewport to reduce DOM rendering load.
       ===================================================== */

    const viewBounds =
        useMemo<Rectangle>(() => {
            return {
                x:
                    -position.x -
                    OVERSCAN,

                y:
                    -position.y -
                    OVERSCAN,

                w:
                    viewportSize.w +
                    OVERSCAN * 2,

                h:
                    viewportSize.h +
                    OVERSCAN * 2,
            };
        }, [
            position.x,
            position.y,
            viewportSize.w,
            viewportSize.h,
        ]);


    /* =====================================================
       25. VISIBLE WAREHOUSE LOCATIONS
       ===================================================== */

    const visibleLocations =
        useMemo(() => {
            if (
                viewportSize.w <= 0 ||
                viewportSize.h <= 0
            ) {
                return [];
            }

            return locations.filter(
                (location) =>
                    intersect(
                        location,
                        BORDER_WIDTH,
                        BORDER_WIDTH,
                        currentScale,
                        viewBounds
                    )
            );
        }, [
            locations,
            currentScale,
            viewBounds,
            viewportSize.w,
            viewportSize.h,
        ]);


    /* =====================================================
       26. RENDER WAREHOUSE LOCATION ELEMENTS
       ===================================================== */

    const locationElements =
        useMemo(() => {
            return visibleLocations.map(
                (location) => {
                    const leaveTask =
                        warehouseIndex
                            .departingTaskByLocation
                            .get(location.code);

                    const arriveTasks =
                        warehouseIndex
                            .arrivingTasksByLocation
                            .get(location.code) ??
                        [];

                    let shelf =
                        warehouseIndex
                            .shelfByLocation
                            .get(location.code);


                    /* Preserve incoming rack behavior */

                    if (
                        !shelf &&
                        arriveTasks.length > 0
                    ) {
                        const arrivingShelf =
                            warehouseIndex
                                .shelfByCode
                                .get(
                                    arriveTasks[0]
                                        .shelfCode
                                );

                        if (
                            arrivingShelf &&
                            arrivingShelf
                                .locationCode ==
                                null
                        ) {
                            shelf =
                                arrivingShelf;
                        }
                    }

                    const shelfInventories =
                        shelf
                            ? (
                                warehouseIndex
                                    .inventoryByShelf
                                    .get(
                                        shelf.code
                                    ) ??
                                EMPTY_INVENTORIES
                            )
                            : EMPTY_INVENTORIES;

                    const selected =
                        selectedLocationSet.has(
                            location.code
                        );


                    /* Determine supported map status */

                    let status = "available";

                    if (!location.enabled) {
                        status = "disabled";
                    } else if (
                        shelf &&
                        !shelf.enabled
                    ) {
                        status = "exception";
                    } else if (
                        leaveTask ||
                        arriveTasks.length > 0
                    ) {
                        status = "in-transit";
                    } else if (shelf) {
                        status = "occupied";
                    }

                    const className = [
                        "map-location-box",

                        status,

                        selected
                            ? "map-search-match"
                            : "",
                    ]
                        .filter(Boolean)
                        .join(" ");

                    return (
                        <LocationMapElement
                            key={
                                getLocationElementId(
                                    location
                                )
                            }

                            location={location}

                            shelf={shelf}

                            inventories={
                                shelfInventories
                            }

                            arriveTasks={
                                arriveTasks
                            }

                            leaveTask={
                                leaveTask
                            }

                            onlyShelf={
                                currentScale <=
                                0.42
                            }

                            selected={
                                selected
                            }

                            className={
                                className
                            }
                        />
                    );
                }
            );
        }, [
            visibleLocations,
            warehouseIndex,
            selectedLocationSet,
            currentScale,
        ]);


    /* =====================================================
       27. POLYGON ANNOTATIONS
       ===================================================== */

    const polygonAnnotationElements =
        useMemo(() => {
            if (!showAnnotations) {
                return [];
            }

            return polygonAnnotations
                .filter((annotation) =>
                    intersect(
                        annotation,
                        BORDER_WIDTH,
                        BORDER_WIDTH,
                        currentScale,
                        viewBounds
                    )
                )

                .map((annotation) => (
                    <div
                        key={
                            getAnnotationElementId(
                                annotation
                            )
                        }

                        className="map-polygon-annotation map-element"

                        style={
                            getPolygonAnnotationStyle(
                                annotation
                            )
                        }

                        data-area-code={
                            annotation.type ===
                            "area"
                                ? annotation.areaCode
                                : undefined
                        }
                    />
                ));
        }, [
            polygonAnnotations,
            showAnnotations,
            currentScale,
            viewBounds,
        ]);


    /* =====================================================
       28. TEXT ANNOTATIONS
       ===================================================== */

    const textAnnotationElements =
        useMemo(() => {
            if (!showAnnotations) {
                return [];
            }

            return textAnnotations
                .filter((annotation) =>
                    intersect(
                        annotation,
                        BORDER_WIDTH,
                        BORDER_WIDTH,
                        currentScale,
                        viewBounds
                    )
                )

                .map((annotation) => (
                    <p
                        key={
                            getAnnotationElementId(
                                annotation
                            )
                        }

                        className="map-text-annotation map-element"

                        style={
                            getTextAnnotationStyle(
                                annotation
                            )
                        }
                    >
                        {annotation.content}
                    </p>
                ));
        }, [
            textAnnotations,
            showAnnotations,
            currentScale,
            viewBounds,
        ]);


    /* =====================================================
       29. WAREHOUSE MINIMAP GEOMETRY
       ===================================================== */

    const minimapScale =
        mapReady
            ? Math.min(
                MINIMAP_WIDTH /
                    warehouseWidth,

                MINIMAP_HEIGHT /
                    warehouseHeight
            )
            : 1;

    const minimapW =
        warehouseWidth * minimapScale;

    const minimapH =
        warehouseHeight * minimapScale;

    const minimapOffsetX =
        (MINIMAP_WIDTH - minimapW) / 2;

    const minimapOffsetY =
        (MINIMAP_HEIGHT - minimapH) / 2;


    /* Calculate the visible warehouse rectangle */

    const minimapViewport =
        useMemo(() => {
            const left = clamp(
                (
                    -position.x -
                    BORDER_WIDTH
                ) / currentScale,

                0,
                warehouseWidth
            );

            const top = clamp(
                (
                    -position.y -
                    BORDER_WIDTH
                ) / currentScale,

                0,
                warehouseHeight
            );

            const right = clamp(
                (
                    viewportSize.w -
                    position.x -
                    BORDER_WIDTH
                ) / currentScale,

                0,
                warehouseWidth
            );

            const bottom = clamp(
                (
                    viewportSize.h -
                    position.y -
                    BORDER_WIDTH
                ) / currentScale,

                0,
                warehouseHeight
            );

            return {
                x:
                    minimapOffsetX +
                    left * minimapScale,

                y:
                    minimapOffsetY +
                    top * minimapScale,

                w:
                    Math.max(
                        0,
                        right - left
                    ) * minimapScale,

                h:
                    Math.max(
                        0,
                        bottom - top
                    ) * minimapScale,
            };
        }, [
            position,
            currentScale,
            viewportSize,
            warehouseWidth,
            warehouseHeight,
            minimapScale,
            minimapOffsetX,
            minimapOffsetY,
        ]);


    /* =====================================================
       30. OPTIMIZED MINIMAP LOCATIONS

       Limit minimap rendering for very large warehouses.
       Always include selected locations.
       ===================================================== */

    const minimapLocations =
        useMemo(() => {
            const maximumLocations = 1500;

            const sampleStep = Math.max(
                1,
                Math.ceil(
                    locations.length /
                    maximumLocations
                )
            );

            return locations.filter(
                (location, index) =>
                    index % sampleStep === 0 ||
                    selectedLocationSet.has(
                        location.code
                    )
            );
        }, [
            locations,
            selectedLocationSet,
        ]);


    /* =====================================================
       31. INTERACTIVE MINIMAP NAVIGATION
       ===================================================== */

    const handleMinimapClick = (
        event: ReactMouseEvent<SVGSVGElement>
    ) => {
        if (!mapReady) {
            return;
        }

        const bounds =
            event.currentTarget
                .getBoundingClientRect();

        if (
            bounds.width <= 0 ||
            bounds.height <= 0
        ) {
            return;
        }

        const relativeX =
            (
                event.clientX -
                bounds.left
            ) *
            (
                MINIMAP_WIDTH /
                bounds.width
            );

        const relativeY =
            (
                event.clientY -
                bounds.top
            ) *
            (
                MINIMAP_HEIGHT /
                bounds.height
            );

        centerOnPoint({
            x: clamp(
                (
                    relativeX -
                    minimapOffsetX
                ) / minimapScale,

                0,
                warehouseWidth
            ),

            y: clamp(
                (
                    relativeY -
                    minimapOffsetY
                ) / minimapScale,

                0,
                warehouseHeight
            ),
        });
    };


    /* =====================================================
       32. MINIMAP LOCATION COLORS
       ===================================================== */

    const getMinimapLocationColor = (
        location: typeof locations[number]
    ): string => {
        if (
            selectedLocationSet.has(
                location.code
            )
        ) {
            return colors.selected;
        }

        if (!location.enabled) {
            return colors.disabled;
        }

        const shelf =
            warehouseIndex
                .shelfByLocation
                .get(location.code);

        if (
            shelf &&
            !shelf.enabled
        ) {
            return colors.exception;
        }

        if (
            warehouseIndex
                .departingTaskByLocation
                .has(location.code) ||

            warehouseIndex
                .destinationLocationCodes
                .has(location.code)
        ) {
            return colors.transit;
        }

        if (shelf) {
            return colors.occupied;
        }

        return colors.available;
    };


    /* =====================================================
       33. MAIN ENTERPRISE WAREHOUSE VIEWPORT
       ===================================================== */

    return (
        <Box
            ref={viewportRef}

            component="section"

            aria-label="Interactive warehouse operations map"

            data-theme={
                darkMode
                    ? "dark"
                    : "light"
            }

            sx={{
                position: "relative",

                width: "100%",

                height: "100%",

                minHeight: {
                    xs: 420,
                    md: 600,
                },

                overflow: "hidden",

                isolation: "isolate",

                zIndex: 0,

                bgcolor: colors.background,

                borderRadius: 2,

                userSelect: "none",

                touchAction: "none",

                cursor: isDragging
                    ? "grabbing"
                    : "grab",

                backgroundImage:
                    showGrid
                        ? `
                            linear-gradient(
                                ${colors.grid} 1px,
                                transparent 1px
                            ),
                            linear-gradient(
                                90deg,
                                ${colors.grid} 1px,
                                transparent 1px
                            )
                        `
                        : "none",

                backgroundSize:
                    "20px 20px",
            }}
        >

            {/* =============================================
                34. EMPTY WAREHOUSE STATE
               ============================================= */}

            {!mapReady && (
                <Stack
                    spacing={2}

                    alignItems="center"

                    justifyContent="center"

                    sx={{
                        position: "absolute",

                        inset: 0,

                        p: 3,

                        textAlign: "center",

                        cursor: "default",
                    }}
                >
                    <Box
                        sx={{
                            width: 72,
                            height: 72,

                            display: "grid",

                            placeItems: "center",

                            borderRadius: 4,

                            bgcolor: alpha(
                                colors.primary,
                                0.1
                            ),

                            color: colors.primary,
                        }}
                    >
                        <MapRounded
                            sx={{
                                fontSize: 38,
                            }}
                        />
                    </Box>

                    <Typography
                        variant="h6"

                        fontWeight={800}
                    >
                        No warehouse layout available
                    </Typography>

                    <Typography
                        variant="body2"

                        color="text.secondary"
                    >
                        Create or load a warehouse
                        layout to begin visualization.
                    </Typography>
                </Stack>
            )}


            {/* =============================================
                35. DRAGGABLE WAREHOUSE MAP
               ============================================= */}

            {mapReady && (
                <Draggable
                    nodeRef={dragNodeRef}

                    position={position}

                    bounds={draggableBounds}

                    onStart={handleDragStart}

                    onDrag={handleDrag}

                    onStop={handleDragStop}

                    cancel="button, input, textarea, select, a, [data-no-drag]"
                >
                    <div
                        ref={dragNodeRef}

                        style={{
                            position: "relative",

                            width:
                                `${canvasW}px`,

                            height:
                                `${canvasH}px`,

                            cursor: isDragging
                                ? "grabbing"
                                : "grab",

                            willChange:
                                isDragging
                                    ? "transform"
                                    : "auto",
                        }}
                    >

                        {/* Warehouse layout layer */}

                        <div
                            className="map-canvas"

                            style={{
                                width:
                                    `${warehouseWidth}px`,

                                height:
                                    `${warehouseHeight}px`,

                                left:
                                    `${BORDER_WIDTH}px`,

                                top:
                                    `${BORDER_WIDTH}px`,

                                transformOrigin:
                                    "left top",

                                transform:
                                    `scale(${currentScale})`,

                                position:
                                    "absolute",

                                backgroundColor:
                                    colors.surface,

                                backgroundImage:
                                    showGrid
                                        ? undefined
                                        : "none",

                                border:
                                    `1px solid ${colors.border}`,

                                boxSizing:
                                    "border-box",

                                boxShadow:
                                    darkMode
                                        ? "0 8px 30px rgba(0,0,0,0.25)"
                                        : "0 8px 30px rgba(15,23,42,0.08)",
                            }}

                            onClick={(event) => {
                                void handleClick(
                                    event,
                                    false
                                );
                            }}

                            onDoubleClick={(
                                event
                            ) => {
                                void handleClick(
                                    event,
                                    true
                                );
                            }}
                        >
                            {
                                polygonAnnotationElements
                            }

                            {
                                textAnnotationElements
                            }

                            {
                                locationElements
                            }
                        </div>


                        {/* Warehouse transport arrow layer */}

                        {showTransportArrows && (
                            <div
                                style={{
                                    width:
                                        `${warehouseWidth}px`,

                                    height:
                                        `${warehouseHeight}px`,

                                    left:
                                        `${BORDER_WIDTH}px`,

                                    top:
                                        `${BORDER_WIDTH}px`,

                                    transformOrigin:
                                        "left top",

                                    transform:
                                        `scale(${currentScale})`,

                                    position:
                                        "absolute",

                                    pointerEvents:
                                        "none",

                                    zIndex: 5,
                                }}
                            >
                                <TaskArrowManager />
                            </div>
                        )}
                    </div>
                </Draggable>
            )}


            {/* =============================================
                36. WAREHOUSE INFORMATION OVERLAY
               ============================================= */}

            {mapReady && (
                <Paper
                    elevation={0}

                    data-no-drag

                    sx={{
                        position: "absolute",

                        top: 12,

                        left: 12,

                        right: {
                            xs: 64,
                            md: "auto",
                        },

                        zIndex: 20,

                        p: 1.25,

                        borderRadius: 2.5,

                        bgcolor: alpha(
                            colors.surface,
                            0.96
                        ),

                        border:
                            `1px solid ${colors.border}`,

                        boxShadow:
                            "0 4px 15px rgba(15,23,42,0.06)",

                        cursor: "default",
                    }}
                >
                    <Stack spacing={1}>

                        <Stack
                            direction="row"

                            spacing={1}

                            alignItems="center"
                        >
                            <MapRounded
                                sx={{
                                    fontSize: 19,

                                    color:
                                        colors.primary,
                                }}
                            />

                            <Typography
                                variant="body2"

                                fontWeight={800}
                            >
                                Warehouse Map
                            </Typography>

                            <Chip
                                size="small"

                                label={
                                    `${Math.round(
                                        currentScale *
                                        100
                                    )}%`
                                }

                                sx={{
                                    height: 23,

                                    fontWeight: 750,

                                    color:
                                        colors.primary,

                                    bgcolor: alpha(
                                        colors.primary,
                                        0.1
                                    ),
                                }}
                            />
                        </Stack>

                        <Stack
                            direction="row"

                            spacing={0.75}

                            useFlexGap

                            flexWrap="wrap"
                        >
                            <Chip
                                size="small"

                                icon={
                                    <LocationOnRounded />
                                }

                                label={
                                    `${formatNumber(
                                        warehouseStats
                                            .totalLocations
                                    )} locations`
                                }

                                variant="outlined"
                            />

                            <Chip
                                size="small"

                                icon={
                                    <Inventory2Rounded />
                                }

                                label={
                                    `${formatNumber(
                                        warehouseStats
                                            .inventoryRecords
                                    )} inventory records`
                                }

                                variant="outlined"
                            />

                            <Chip
                                size="small"

                                icon={
                                    <AltRouteRounded />
                                }

                                label={
                                    `${formatNumber(
                                        warehouseStats
                                            .transportTasks
                                    )} tasks`
                                }

                                variant="outlined"
                            />
                        </Stack>

                        {selectedLocationSet.size > 0 && (
                            <Typography
                                variant="caption"

                                sx={{
                                    fontWeight: 750,

                                    color:
                                        colors.selected,
                                }}
                            >
                                {
                                    formatNumber(
                                        selectedLocationSet
                                            .size
                                    )
                                }{" "}
                                selected{" "}
                                {
                                    selectedLocationSet
                                        .size === 1
                                        ? "location"
                                        : "locations"
                                }
                            </Typography>
                        )}
                    </Stack>
                </Paper>
            )}


            {/* =============================================
                37. FLOATING MAP NAVIGATION CONTROLS
               ============================================= */}

            {mapReady && (
                <Paper
                    elevation={0}

                    data-no-drag

                    sx={{
                        position: "absolute",

                        top: 12,

                        right: 12,

                        zIndex: 25,

                        p: 0.5,

                        borderRadius: 2.5,

                        bgcolor:
                            colors.surface,

                        border:
                            `1px solid ${colors.border}`,

                        boxShadow:
                            "0 4px 15px rgba(15,23,42,0.08)",

                        cursor: "default",
                    }}
                >
                    <Stack spacing={0.5}>

                        <MapButton
                            title="Fit warehouse to screen"

                            onClick={
                                handleFitMap
                            }
                        >
                            <FitScreenRounded />
                        </MapButton>

                        <MapButton
                            title="Center warehouse map"

                            onClick={
                                handleCenterMap
                            }
                        >
                            <CenterFocusStrongRounded />
                        </MapButton>

                        <MapButton
                            title="Focus selected locations"

                            disabled={
                                selectedLocationSet
                                    .size === 0
                            }

                            onClick={
                                handleFocusSelection
                            }
                        >
                            <MyLocationRounded />
                        </MapButton>

                        <MapButton
                            title={
                                showGrid
                                    ? "Hide map grid"
                                    : "Show map grid"
                            }

                            active={showGrid}

                            onClick={() => {
                                setShowGrid(
                                    (previous) =>
                                        !previous
                                );
                            }}
                        >
                            <LayersRounded />
                        </MapButton>

                        <MapButton
                            title={
                                showTransportArrows
                                    ? "Hide transport arrows"
                                    : "Show transport arrows"
                            }

                            active={
                                showTransportArrows
                            }

                            onClick={() => {
                                setShowTransportArrows(
                                    (previous) =>
                                        !previous
                                );
                            }}
                        >
                            <AltRouteRounded />
                        </MapButton>

                        <MapButton
                            title={
                                showAnnotations
                                    ? "Hide annotations"
                                    : "Show annotations"
                            }

                            active={
                                showAnnotations
                            }

                            onClick={() => {
                                setShowAnnotations(
                                    (previous) =>
                                        !previous
                                );
                            }}
                        >
                            {showAnnotations
                                ? <VisibilityRounded />
                                : <VisibilityOffRounded />
                            }
                        </MapButton>

                        <MapButton
                            title={
                                showMinimap
                                    ? "Hide warehouse minimap"
                                    : "Show warehouse minimap"
                            }

                            active={showMinimap}

                            onClick={() => {
                                setShowMinimap(
                                    (previous) =>
                                        !previous
                                );
                            }}
                        >
                            <MapRounded />
                        </MapButton>

                    </Stack>
                </Paper>
            )}


            {/* =============================================
                38. WAREHOUSE MINIMAP
               ============================================= */}

            {mapReady && showMinimap && (
                <Paper
                    elevation={0}

                    data-no-drag

                    sx={{
                        position: "absolute",

                        right: 12,

                        bottom: 48,

                        zIndex: 20,

                        width: MINIMAP_WIDTH + 20,

                        p: 1,

                        display: {
                            xs: "none",
                            sm: "block",
                        },

                        borderRadius: 2.5,

                        bgcolor: colors.surface,

                        border:
                            `1px solid ${colors.border}`,

                        boxShadow:
                            "0 6px 20px rgba(15,23,42,0.1)",

                        cursor: "default",
                    }}
                >
                    <Stack spacing={0.75}>

                        <Stack
                            direction="row"

                            alignItems="center"

                            justifyContent="space-between"
                        >
                            <Typography
                                variant="caption"

                                fontWeight={800}
                            >
                                Warehouse Overview
                            </Typography>

                            <IconButton
                                size="small"

                                aria-label="Close minimap"

                                onClick={() => {
                                    setShowMinimap(
                                        false
                                    );
                                }}

                                sx={{
                                    p: 0.25,
                                }}
                            >
                                <CloseRounded
                                    sx={{
                                        fontSize: 15,
                                    }}
                                />
                            </IconButton>
                        </Stack>

                        <Box
                            sx={{
                                bgcolor:
                                    colors.background,

                                borderRadius: 1.5,

                                border:
                                    `1px solid ${colors.border}`,

                                overflow: "hidden",
                            }}
                        >
                            <svg
                                viewBox={
                                    `0 0 ${MINIMAP_WIDTH} ${MINIMAP_HEIGHT}`
                                }

                                width="100%"

                                height={
                                    MINIMAP_HEIGHT
                                }

                                role="img"

                                aria-label="Warehouse overview map. Click to navigate."

                                onClick={
                                    handleMinimapClick
                                }

                                style={{
                                    display: "block",

                                    cursor: "crosshair",
                                }}
                            >

                                {/* Warehouse boundary */}

                                <rect
                                    x={
                                        minimapOffsetX
                                    }

                                    y={
                                        minimapOffsetY
                                    }

                                    width={
                                        minimapW
                                    }

                                    height={
                                        minimapH
                                    }

                                    fill={
                                        colors.surface
                                    }

                                    stroke={
                                        colors.border
                                    }

                                    strokeWidth={0.8}
                                />


                                {/* Warehouse locations */}

                                {
                                    minimapLocations.map(
                                        (location) => (
                                            <rect
                                                key={
                                                    getLocationElementId(
                                                        location
                                                    )
                                                }

                                                x={
                                                    minimapOffsetX +
                                                    location.x *
                                                    minimapScale
                                                }

                                                y={
                                                    minimapOffsetY +
                                                    location.y *
                                                    minimapScale
                                                }

                                                width={
                                                    Math.max(
                                                        1,
                                                        location.w *
                                                        minimapScale
                                                    )
                                                }

                                                height={
                                                    Math.max(
                                                        1,
                                                        location.h *
                                                        minimapScale
                                                    )
                                                }

                                                fill={
                                                    getMinimapLocationColor(
                                                        location
                                                    )
                                                }

                                                opacity={
                                                    selectedLocationSet
                                                        .has(
                                                            location.code
                                                        )
                                                        ? 1
                                                        : 0.65
                                                }

                                                rx={0.5}
                                            />
                                        )
                                    )
                                }


                                {/* Current visible viewport */}

                                <rect
                                    x={
                                        minimapViewport.x
                                    }

                                    y={
                                        minimapViewport.y
                                    }

                                    width={
                                        minimapViewport.w
                                    }

                                    height={
                                        minimapViewport.h
                                    }

                                    fill={
                                        alpha(
                                            colors.primary,
                                            0.08
                                        )
                                    }

                                    stroke={
                                        colors.primary
                                    }

                                    strokeWidth={1.5}

                                    strokeDasharray="4 2"

                                    pointerEvents="none"
                                />

                            </svg>
                        </Box>

                        <Typography
                            variant="caption"

                            color="text.secondary"

                            sx={{
                                fontSize: 10,
                            }}
                        >
                            Click the overview to navigate.
                        </Typography>

                    </Stack>
                </Paper>
            )}


            {/* =============================================
                39. WAREHOUSE MAP STATUS BAR
               ============================================= */}

            {mapReady && (
                <Paper
                    elevation={0}

                    data-no-drag

                    sx={{
                        position: "absolute",

                        left: 0,

                        right: 0,

                        bottom: 0,

                        zIndex: 20,

                        borderRadius: 0,

                        borderTop:
                            `1px solid ${colors.border}`,

                        bgcolor: alpha(
                            colors.surface,
                            0.97
                        ),

                        px: 1.5,

                        py: 0.85,

                        cursor: "default",
                    }}
                >
                    <Stack
                        direction="row"

                        spacing={1.5}

                        useFlexGap

                        flexWrap="wrap"

                        alignItems="center"
                    >

                        <Stack
                            direction="row"

                            spacing={0.5}

                            alignItems="center"
                        >
                            <OpenWithRounded
                                sx={{
                                    fontSize: 15,

                                    color:
                                        colors.muted,
                                }}
                            />

                            <Typography
                                variant="caption"

                                color="text.secondary"
                            >
                                Drag to navigate
                            </Typography>
                        </Stack>

                        <Typography
                            variant="caption"

                            color="text.secondary"

                            sx={{
                                display: {
                                    xs: "none",
                                    md: "block",
                                },
                            }}
                        >
                            Double-click for location details
                        </Typography>

                        <Typography
                            variant="caption"

                            color="text.secondary"

                            sx={{
                                display: {
                                    xs: "none",
                                    lg: "block",
                                },
                            }}
                        >
                            Ctrl / Cmd + scroll to zoom
                        </Typography>

                        <Box sx={{ flex: 1 }} />

                        <Typography
                            variant="caption"

                            color="text.secondary"
                        >
                            {
                                formatNumber(
                                    visibleLocations.length
                                )
                            }{" "}
                            rendered
                        </Typography>

                        <Typography
                            variant="caption"

                            sx={{
                                fontWeight: 750,

                                color:
                                    colors.occupied,
                            }}
                        >
                            {
                                formatNumber(
                                    warehouseStats
                                        .occupied
                                )
                            }{" "}
                            occupied
                        </Typography>

                        <Typography
                            variant="caption"

                            sx={{
                                fontWeight: 750,

                                color:
                                    colors.available,
                            }}
                        >
                            {
                                formatNumber(
                                    warehouseStats
                                        .available
                                )
                            }{" "}
                            available
                        </Typography>

                        {
                            warehouseStats
                                .unassignedRacks > 0 && (
                                <Stack
                                    direction="row"

                                    spacing={0.5}

                                    alignItems="center"
                                >
                                    <WarningAmberRounded
                                        sx={{
                                            fontSize: 15,

                                            color:
                                                colors.exception,
                                        }}
                                    />

                                    <Typography
                                        variant="caption"

                                        sx={{
                                            color:
                                                colors.exception,

                                            fontWeight: 750,
                                        }}
                                    >
                                        {
                                            formatNumber(
                                                warehouseStats
                                                    .unassignedRacks
                                            )
                                        }{" "}
                                        unassigned racks
                                    </Typography>
                                </Stack>
                            )
                        }

                    </Stack>
                </Paper>
            )}

        </Box>
    );
}