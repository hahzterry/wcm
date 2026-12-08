import {
    useAtom,
    useAtomValue,
    useSetAtom,
} from "jotai";

import { useDrop } from "react-dnd";

import {
    useCallback,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
    type Ref,
    type MouseEvent,
} from "react";

import {
    Box,
    Stack,
    Paper,
    Typography,
    Button,
    IconButton,
    Tooltip,
    Chip,
    Divider,
    Select,
    MenuItem,
    alpha,
    useTheme,
} from "@mui/material";

import {
    GridOnRounded,
    GridOffRounded,
    SaveRounded,
    NearMeRounded,
    OpenWithRounded,
    AddLocationAltRounded,
    FormatShapesRounded,
    TextFieldsRounded,
    SelectAllRounded,
    DeselectRounded,
    WarehouseRounded,
    InfoOutlined,
    CenterFocusStrongRounded,
} from "@mui/icons-material";

import Selecto from "react-selecto";
import Moveable from "react-moveable";

import { enqueueSnackbar } from "notistack";

import {
    Menu,
    Item,
    useContextMenu,
    type ItemParams,
    type TriggerEvent,
} from "react-contexify";

import {
    inventoriesAtom,
    mapLocationsAtom,
    mapSizeAtom,
    polygonAnnotationsAtom,
    shelvesAtom,
    textAnnotationsAtom,
} from "../../store";

import type {
    InventoryMapModel,
} from "../../types/inventory";

import {
    getLocationElementId,
    type LocationModel,
} from "../../types/location";

import {
    getAnnotationElementId,
    getPolygonAnnotationStyle,
    getTextAnnotationStyle,
} from "../../types/annotation";

import {
    LocationMapElement,
} from "../../components/LocationMapElement";

import { useDialog } from "../../hooks/useDialog";

import {
    AddAnnotationDialog,
} from "./AddAnnotationDialog";

import {
    TextAnnotationPropDialog,
} from "./TextAnnotationPropDialog";

import {
    PolygonAnnotationPropDialog,
} from "./PolygonAnnotationPropDialog";


/* =========================================================
   WCM INTELLIGENCE
   Enterprise Warehouse Design Canvas
   ========================================================= */


/* =========================================================
   1. TYPES
   ========================================================= */

export interface MapCanvasHandle {
    saveLayout: () => void;
}

interface MapCanvasProps {
    ref: Ref<MapCanvasHandle>;
}

interface Geometry {
    x: number;
    y: number;
    w: number;
    h: number;
}

interface CanvasSize {
    w: number;
    h: number;
}

interface Point {
    x: number;
    y: number;
}

type CanvasTarget =
    HTMLElement | SVGElement;

type GridSize =
    5 | 10 | 20 | 50;

type ContextMode =
    "canvas" | "annotation" | "location";


/* =========================================================
   2. CONFIGURATION
   ========================================================= */

const MENU_ID =
    "wcm-warehouse-editor-context-menu";

const MIN_CANVAS_WIDTH = 800;

const MIN_CANVAS_HEIGHT = 600;

const CANVAS_PADDING = 100;

const LAYOUT_PADDING = 50;

const DEFAULT_LOCATION_WIDTH = 100;

const DEFAULT_LOCATION_HEIGHT = 100;

const DEFAULT_GRID_SIZE: GridSize = 5;

const MIN_POSITION = 0;

const EMPTY_INVENTORIES:
    InventoryMapModel[] = [];

const GRID_OPTIONS: GridSize[] = [
    5,
    10,
    20,
    50,
];


/* =========================================================
   3. GEOMETRY UTILITIES
   ========================================================= */

function safeNumber(
    value: unknown,
    fallback = 0
): number {
    const number =
        typeof value === "number"
            ? value
            : Number.parseFloat(
                String(value)
            );

    return Number.isFinite(number)
        ? number
        : fallback;
}

function snapToGrid(
    value: number,
    grid: number
): number {
    return Math.max(
        MIN_POSITION,
        Math.round(value / grid) * grid
    );
}

function formatNumber(
    value: number
): string {
    return new Intl.NumberFormat(
        "en-US"
    ).format(value);
}


/* =========================================================
   4. READ ELEMENT GEOMETRY

   Supports both matrix() and matrix3d() transforms.
   Includes CSS individual translate properties.
   ========================================================= */

function getOffsetAndSize(
    element: HTMLElement
): Geometry | null {
    const style =
        window.getComputedStyle(element);

    let x = safeNumber(style.left);

    let y = safeNumber(style.top);

    const transform =
        style.transform || "none";

    if (transform !== "none") {
        try {
            const matrix =
                new DOMMatrixReadOnly(
                    transform
                );

            x += matrix.m41;

            y += matrix.m42;
        } catch {
            const match =
                transform.match(
                    /matrix(3d)?\((.*?)\)/
                );

            if (match) {
                const values =
                    match[2]
                        .split(/\s*,\s*/)
                        .map(Number);

                if (
                    values.length === 16
                ) {
                    x += safeNumber(
                        values[12]
                    );

                    y += safeNumber(
                        values[13]
                    );
                } else if (
                    values.length === 6
                ) {
                    x += safeNumber(
                        values[4]
                    );

                    y += safeNumber(
                        values[5]
                    );
                }
            }
        }
    }

    const translate =
        style.translate || "none";

    if (translate !== "none") {
        const values =
            translate
                .trim()
                .split(/\s+/);

        const resolveTranslate = (
            value: string | undefined,
            dimension: number
        ) => {
            if (!value) {
                return 0;
            }

            if (value.endsWith("%")) {
                return (
                    safeNumber(value) *
                    dimension / 100
                );
            }

            return safeNumber(value);
        };

        x += resolveTranslate(
            values[0],
            element.offsetWidth
        );

        y += resolveTranslate(
            values[1],
            element.offsetHeight
        );
    }

    const w = safeNumber(
        style.width,
        element.offsetWidth
    );

    const h = safeNumber(
        style.height,
        element.offsetHeight
    );

    if (
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        !Number.isFinite(w) ||
        !Number.isFinite(h)
    ) {
        return null;
    }

    return {
        x: Math.max(
            0,
            Math.round(x)
        ),

        y: Math.max(
            0,
            Math.round(y)
        ),

        w: Math.max(
            1,
            Math.round(w)
        ),

        h: Math.max(
            1,
            Math.round(h)
        ),
    };
}


/* =========================================================
   5. RESIZE VALIDATION

   Warehouse storage locations retain their existing
   dimensions. Polygon annotations can be resized.
   ========================================================= */

function checkAllowResize(
    elements: CanvasTarget[]
): boolean {
    return (
        elements.length === 1 &&

        elements[0].tagName === "DIV" &&

        elements[0].getAttribute(
            "data-annotation-id"
        ) !== null &&

        elements[0].classList.contains(
            "map-polygon-annotation"
        )
    );
}


/* =========================================================
   6. KEYBOARD TARGET VALIDATION
   ========================================================= */

function isEditableTarget(
    target: EventTarget | null
): boolean {
    if (!(target instanceof Element)) {
        return false;
    }

    return Boolean(
        target.closest(
            [
                "input",
                "textarea",
                "select",
                "[contenteditable='true']",
                "[role='textbox']",
                "[role='dialog']",
                "[role='menu']",
            ].join(",")
        )
    );
}


/* =========================================================
   7. REUSABLE TOOLBAR BUTTON
   ========================================================= */

interface ToolButtonProps {
    title: string;
    children: React.ReactNode;
    onClick: () => void;
    active?: boolean;
    disabled?: boolean;
}

function ToolButton({
    title,
    children,
    onClick,
    active,
    disabled = false,
}: ToolButtonProps) {
    const theme = useTheme();

    return (
        <Tooltip
            title={title}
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
                        width: 36,

                        height: 36,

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

                            color:
                                "primary.main",
                        },

                        "&.Mui-focusVisible": {
                            outline:
                                `2px solid ${theme.palette.primary.main}`,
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
   8. MAIN WAREHOUSE DESIGN CANVAS
   ========================================================= */

export function MapCanvas({
    ref,
}: MapCanvasProps) {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const dialog = useDialog();


    /* =====================================================
       9. WAREHOUSE STATE
       ===================================================== */

    const setMapSize =
        useSetAtom(mapSizeAtom);

    const [
        mapLocations,
        setMapLocations,
    ] = useAtom(mapLocationsAtom);

    const shelves =
        useAtomValue(shelvesAtom);

    const inventories =
        useAtomValue(inventoriesAtom);

    const [
        polygonAnnotations,
        setPolygonAnnotations,
    ] = useAtom(
        polygonAnnotationsAtom
    );

    const [
        textAnnotations,
        setTextAnnotations,
    ] = useAtom(
        textAnnotationsAtom
    );


    /* =====================================================
       10. WORKSPACE REFERENCES
       ===================================================== */

    const workspaceRef =
        useRef<HTMLDivElement>(null);

    const scrollRef =
        useRef<HTMLDivElement>(null);

    const canvasRef =
        useRef<HTMLDivElement | null>(
            null
        );

    const moveableRef =
        useRef<Moveable>(null);

    const selectoRef =
        useRef<Selecto>(null);

    const saveLockRef =
        useRef(false);

    const dialogLockRef =
        useRef(false);

    const contextPointRef =
        useRef<Point>({
            x: 50,
            y: 50,
        });

    const contextElementRef =
        useRef<HTMLElement | null>(
            null
        );


    /* =====================================================
       11. WORKSPACE STATE
       ===================================================== */

    const [targets, setTargets] =
        useState<CanvasTarget[]>([]);

    const [gridSize, setGridSize] =
        useState<GridSize>(
            DEFAULT_GRID_SIZE
        );

    const [showGrid, setShowGrid] =
        useState(true);

    const [snapEnabled, setSnapEnabled] =
        useState(true);

    const [dirty, setDirty] =
        useState(false);

    const [saving, setSaving] =
        useState(false);

    const [contextMode, setContextMode] =
        useState<ContextMode>(
            "canvas"
        );

    const [lastSaved, setLastSaved] =
        useState<Date | null>(null);

    const [size, setSize] =
        useState<CanvasSize>({
            w: MIN_CANVAS_WIDTH,

            h: MIN_CANVAS_HEIGHT,
        });


    /* =====================================================
       12. THEME COLORS
       ===================================================== */

    const colors = {
        background: darkMode
            ? "#0B1220"
            : "#F1F5F9",

        surface: darkMode
            ? "#111C30"
            : "#FFFFFF",

        border: darkMode
            ? "#334155"
            : "#CBD5E1",

        grid: darkMode
            ? "#263449"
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

        success: darkMode
            ? "#34D399"
            : "#059669",

        warning: darkMode
            ? "#FBBF24"
            : "#D97706",
    };


    /* =====================================================
       13. WAREHOUSE DATA INDEXES
       ===================================================== */

    const warehouseIndex = useMemo(() => {
        const shelfByLocation =
            new Map<
                string,
                typeof shelves[number]
            >();

        const inventoryByShelf =
            new Map<
                string,
                InventoryMapModel[]
            >();

        const locationCodes =
            new Set<string>();

        for (
            const location
            of mapLocations
        ) {
            locationCodes.add(
                location.code
            );
        }

        for (const shelf of shelves) {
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

        for (
            const inventory
            of inventories
        ) {
            if (
                inventory.shelfCode == null
            ) {
                continue;
            }

            let records =
                inventoryByShelf.get(
                    inventory.shelfCode
                );

            if (!records) {
                records = [];

                inventoryByShelf.set(
                    inventory.shelfCode,
                    records
                );
            }

            records.push(inventory);
        }

        return {
            shelfByLocation,
            inventoryByShelf,
            locationCodes,
        };
    }, [
        mapLocations,
        shelves,
        inventories,
    ]);


    /* =====================================================
       14. CALCULATE EXISTING WAREHOUSE DIMENSIONS
       ===================================================== */

    const layoutDimensions =
        useMemo(() => {
            let width = 0;

            let height = 0;

            const elements = [
                ...mapLocations,
                ...polygonAnnotations,
                ...textAnnotations,
            ];

            for (
                const element
                of elements
            ) {
                width = Math.max(
                    width,

                    safeNumber(element.x) +
                    safeNumber(element.w)
                );

                height = Math.max(
                    height,

                    safeNumber(element.y) +
                    safeNumber(element.h)
                );
            }

            return {
                w: Math.ceil(width),

                h: Math.ceil(height),
            };
        }, [
            mapLocations,
            polygonAnnotations,
            textAnnotations,
        ]);


    /* Automatically expand when warehouse data changes */

    useEffect(() => {
        setSize((previous) => ({
            w: Math.max(
                previous.w,

                MIN_CANVAS_WIDTH,

                layoutDimensions.w +
                    CANVAS_PADDING
            ),

            h: Math.max(
                previous.h,

                MIN_CANVAS_HEIGHT,

                layoutDimensions.h +
                    CANVAS_PADDING
            ),
        }));
    }, [layoutDimensions]);


    /* =====================================================
       15. EXPAND CANVAS FOR MOVED ELEMENTS
       ===================================================== */

    const expandCanvas =
        useCallback(
            (geometry: Geometry) => {
                setSize((previous) => {
                    const width =
                        Math.max(
                            previous.w,

                            geometry.x +
                            geometry.w +
                            CANVAS_PADDING
                        );

                    const height =
                        Math.max(
                            previous.h,

                            geometry.y +
                            geometry.h +
                            CANVAS_PADDING
                        );

                    if (
                        width === previous.w &&
                        height === previous.h
                    ) {
                        return previous;
                    }

                    return {
                        w: width,
                        h: height,
                    };
                });
            },
            []
        );


    /* =====================================================
       16. DRAG-AND-DROP LOCATION CREATION
       ===================================================== */

    const [
        { isOver, canDrop },
        drop,
    ] = useDrop(
        () => ({
            accept: "location",

            canDrop: (
                item: LocationModel
            ) => {
                return Boolean(
                    item.code &&

                    !warehouseIndex
                        .locationCodes
                        .has(item.code)
                );
            },

            drop: (
                item: LocationModel,
                monitor
            ) => {
                const canvas =
                    canvasRef.current;

                const clientOffset =
                    monitor.getClientOffset();

                const initialClientOffset =
                    monitor.getInitialClientOffset();

                const initialSourceOffset =
                    monitor.getInitialSourceClientOffset();

                if (
                    !canvas ||
                    !clientOffset ||
                    !initialClientOffset ||
                    !initialSourceOffset
                ) {
                    return {
                        code: "MapCanvas",
                        offset: null,
                    };
                }

                if (
                    warehouseIndex
                        .locationCodes
                        .has(item.code)
                ) {
                    enqueueSnackbar(
                        `Location ${item.code} already exists.`,

                        {
                            variant: "warning",
                        }
                    );

                    return {
                        code: "MapCanvas",
                        offset: null,
                    };
                }

                const rect =
                    canvas.getBoundingClientRect();

                const sourceOffsetX =
                    initialClientOffset.x -
                    initialSourceOffset.x;

                const sourceOffsetY =
                    initialClientOffset.y -
                    initialSourceOffset.y;

                const rawX =
                    clientOffset.x -
                    sourceOffsetX -
                    rect.left;

                const rawY =
                    clientOffset.y -
                    sourceOffsetY -
                    rect.top;

                const x = snapEnabled
                    ? snapToGrid(
                        rawX,
                        gridSize
                    )
                    : Math.max(
                        0,
                        Math.round(rawX)
                    );

                const y = snapEnabled
                    ? snapToGrid(
                        rawY,
                        gridSize
                    )
                    : Math.max(
                        0,
                        Math.round(rawY)
                    );

                const location = {
                    ...item,

                    x,

                    y,

                    w: DEFAULT_LOCATION_WIDTH,

                    h: DEFAULT_LOCATION_HEIGHT,
                };

                setMapLocations(
                    (previous) => {
                        if (
                            previous.some(
                                (existing) =>
                                    existing.code ===
                                    item.code
                            )
                        ) {
                            return previous;
                        }

                        return [
                            ...previous,
                            location,
                        ];
                    }
                );

                expandCanvas(location);

                setDirty(true);

                enqueueSnackbar(
                    `Location ${item.code} added to the warehouse layout.`,

                    {
                        variant: "success",
                    }
                );

                return {
                    code: "MapCanvas",

                    offset: {
                        x,
                        y,
                    },
                };
            },

            collect: (monitor) => ({
                isOver:
                    monitor.isOver(),

                canDrop:
                    monitor.canDrop(),
            }),
        }),

        [
            warehouseIndex.locationCodes,
            gridSize,
            snapEnabled,
            setMapLocations,
            expandCanvas,
        ]
    );


    /* =====================================================
       17. CONNECT CANVAS TO DRAG-AND-DROP
       ===================================================== */

    const setCanvasRef =
        useCallback(
            (
                node:
                    HTMLDivElement | null
            ) => {
                canvasRef.current =
                    node;

                drop(node);
            },
            [drop]
        );


    /* =====================================================
       18. SELECT WAREHOUSE ELEMENTS
       ===================================================== */

    const updateSelection =
        useCallback(
            (elements: CanvasTarget[]) => {
                const validElements =
                    elements.filter(
                        (element) =>
                            element.isConnected
                    );

                setTargets(validElements);

                selectoRef.current
                    ?.setSelectedTargets(
                        validElements
                    );
            },
            []
        );

    const clearSelection =
        useCallback(() => {
            updateSelection([]);
        }, [updateSelection]);

    const selectAll =
        useCallback(() => {
            const canvas =
                canvasRef.current;

            if (!canvas) {
                return;
            }

            const elements =
                Array.from(
                    canvas.querySelectorAll<
                        HTMLElement
                    >(".map-element")
                );

            updateSelection(elements);
        }, [updateSelection]);


    /* =====================================================
       19. SAVE WAREHOUSE LAYOUT

       Reads edited geometry and updates Jotai state
       without mutating the existing arrays.
       ===================================================== */

    const saveLayout =
        useCallback(() => {
            const canvas =
                canvasRef.current;

            if (!canvas) {
                throw new Error(
                    "Warehouse canvas is unavailable."
                );
            }

            if (saveLockRef.current) {
                return;
            }

            saveLockRef.current = true;

            setSaving(true);

            try {
                const elements =
                    canvas.querySelectorAll<
                        HTMLElement
                    >(".map-element");

                const locationGeometry =
                    new Map<
                        string,
                        Geometry
                    >();

                const polygonGeometry =
                    new Map<
                        string,
                        Geometry & {
                            backgroundColor: string;
                        }
                    >();

                const textGeometry =
                    new Map<
                        string,
                        Geometry & {
                            size: number;
                            color: string;
                        }
                    >();

                for (
                    const element
                    of elements
                ) {
                    const geometry =
                        getOffsetAndSize(
                            element
                        );

                    if (!geometry) {
                        throw new Error(
                            "Unable to read warehouse element geometry."
                        );
                    }

                    const locationCode =
                        element.getAttribute(
                            "data-location-code"
                        );

                    if (locationCode) {
                        locationGeometry.set(
                            locationCode,
                            geometry
                        );

                        continue;
                    }

                    const annotationId =
                        element.getAttribute(
                            "data-annotation-id"
                        );

                    if (!annotationId) {
                        continue;
                    }

                    const style =
                        window.getComputedStyle(
                            element
                        );

                    if (
                        element.classList.contains(
                            "map-polygon-annotation"
                        )
                    ) {
                        polygonGeometry.set(
                            annotationId,

                            {
                                ...geometry,

                                backgroundColor:
                                    element.style.backgroundColor ||
                                    style.backgroundColor,
                            }
                        );

                        continue;
                    }

                    if (
                        element.classList.contains(
                            "map-text-annotation"
                        )
                    ) {
                        textGeometry.set(
                            annotationId,

                            {
                                ...geometry,

                                size: safeNumber(
                                    style.fontSize,
                                    14
                                ),

                                color:
                                    element.style.color ||
                                    style.color,
                            }
                        );
                    }
                }


                /* Update warehouse storage locations */

                const nextLocations =
                    mapLocations.map(
                        (location) => {
                            const geometry =
                                locationGeometry.get(
                                    location.code
                                );

                            if (!geometry) {
                                return location;
                            }

                            return {
                                ...location,

                                x: geometry.x,

                                y: geometry.y,
                            };
                        }
                    );


                /* Update polygon annotations */

                const nextPolygons =
                    polygonAnnotations.map(
                        (annotation) => {
                            const geometry =
                                polygonGeometry.get(
                                    annotation.id
                                );

                            if (!geometry) {
                                return annotation;
                            }

                            return {
                                ...annotation,

                                ...geometry,
                            };
                        }
                    );


                /* Update text annotations */

                const nextTexts =
                    textAnnotations.map(
                        (annotation) => {
                            const geometry =
                                textGeometry.get(
                                    annotation.id
                                );

                            if (!geometry) {
                                return annotation;
                            }

                            return {
                                ...annotation,

                                ...geometry,
                            };
                        }
                    );


                /* Calculate saved warehouse dimensions */

                let width = 0;

                let height = 0;

                const allElements = [
                    ...nextLocations,
                    ...nextPolygons,
                    ...nextTexts,
                ];

                for (
                    const element
                    of allElements
                ) {
                    width = Math.max(
                        width,

                        element.x +
                        element.w
                    );

                    height = Math.max(
                        height,

                        element.y +
                        element.h
                    );
                }

                const nextMapSize = {
                    w: Math.max(
                        100,

                        Math.ceil(width) +
                            LAYOUT_PADDING
                    ),

                    h: Math.max(
                        100,

                        Math.ceil(height) +
                            LAYOUT_PADDING
                    ),
                };


                /*
                 * Normalize temporary Moveable transforms.
                 * React receives the saved geometry below.
                 */

                for (
                    const element
                    of elements
                ) {
                    element.style.transform =
                        "none";
                }

                setMapLocations(
                    nextLocations
                );

                setPolygonAnnotations(
                    nextPolygons
                );

                setTextAnnotations(
                    nextTexts
                );

                setMapSize(
                    nextMapSize
                );

                clearSelection();

                setDirty(false);

                setLastSaved(
                    new Date()
                );

                enqueueSnackbar(
                    "Warehouse layout updated successfully.",

                    {
                        variant: "success",
                    }
                );
            } catch (error) {
                console.error(
                    "[WCM Intelligence] Layout save failed:",
                    error
                );

                enqueueSnackbar(
                    "Unable to update the warehouse layout.",

                    {
                        variant: "error",
                    }
                );

                throw error;
            } finally {
                saveLockRef.current =
                    false;

                setSaving(false);
            }
        }, [
            mapLocations,
            polygonAnnotations,
            textAnnotations,
            setMapLocations,
            setPolygonAnnotations,
            setTextAnnotations,
            setMapSize,
            clearSelection,
        ]);


    /* =====================================================
       20. EXPOSE SAVE METHOD TO EDITOR AND SIDEBAR
       ===================================================== */

    useImperativeHandle(
        ref,

        () => ({
            saveLayout,
        }),

        [saveLayout]
    );


    /* =====================================================
       21. MOVE SELECTED ELEMENTS WITH KEYBOARD
       ===================================================== */

    const moveSelection =
        useCallback(
            (
                deltaX: number,
                deltaY: number
            ) => {
                for (
                    const target
                    of targets
                ) {
                    if (
                        !(target instanceof HTMLElement)
                    ) {
                        continue;
                    }

                    const geometry =
                        getOffsetAndSize(
                            target
                        );

                    if (!geometry) {
                        continue;
                    }

                    const nextX =
                        Math.max(
                            0,

                            geometry.x +
                            deltaX
                        );

                    const nextY =
                        Math.max(
                            0,

                            geometry.y +
                            deltaY
                        );

                    const movementX =
                        nextX - geometry.x;

                    const movementY =
                        nextY - geometry.y;

                    const currentTransform =
                        window
                            .getComputedStyle(
                                target
                            )
                            .transform;

                    const existingTransform =
                        currentTransform ===
                        "none"
                            ? ""
                            : currentTransform;

                    target.style.transform =
                        `translate(${movementX}px, ${movementY}px) ${existingTransform}`;

                    expandCanvas({
                        ...geometry,

                        x: nextX,

                        y: nextY,
                    });
                }

                moveableRef.current
                    ?.updateRect();

                if (targets.length > 0) {
                    setDirty(true);
                }
            },
            [
                targets,
                expandCanvas,
            ]
        );


    /* =====================================================
       22. KEYBOARD SHORTCUTS
       ===================================================== */

    useEffect(() => {
        const handleKeyDown = (
            event: KeyboardEvent
        ) => {
            const workspace =
                workspaceRef.current;

            if (
                !workspace ||
                isEditableTarget(
                    event.target
                )
            ) {
                return;
            }

            if (
                !workspace.contains(
                    document.activeElement
                )
            ) {
                return;
            }

            const modifier =
                event.ctrlKey ||
                event.metaKey;

            if (
                modifier &&
                event.key.toLowerCase() ===
                    "a"
            ) {
                event.preventDefault();

                selectAll();

                return;
            }

            if (
                event.key === "Escape"
            ) {
                clearSelection();

                return;
            }

            if (
                targets.length === 0 ||
                modifier
            ) {
                return;
            }

            const step =
                event.shiftKey
                    ? gridSize
                    : 1;

            switch (event.key) {
                case "ArrowLeft":
                    event.preventDefault();

                    moveSelection(
                        -step,
                        0
                    );

                    break;

                case "ArrowRight":
                    event.preventDefault();

                    moveSelection(
                        step,
                        0
                    );

                    break;

                case "ArrowUp":
                    event.preventDefault();

                    moveSelection(
                        0,
                        -step
                    );

                    break;

                case "ArrowDown":
                    event.preventDefault();

                    moveSelection(
                        0,
                        step
                    );

                    break;

                default:
                    break;
            }
        };

        window.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [
        targets.length,
        gridSize,
        selectAll,
        clearSelection,
        moveSelection,
    ]);


    /* =====================================================
       23. UNSAVED CHANGE PROTECTION
       ===================================================== */

    useEffect(() => {
        if (!dirty) {
            return;
        }

        const handleBeforeUnload = (
            event: BeforeUnloadEvent
        ) => {
            event.preventDefault();

            event.returnValue = "";
        };

        window.addEventListener(
            "beforeunload",
            handleBeforeUnload
        );

        return () => {
            window.removeEventListener(
                "beforeunload",
                handleBeforeUnload
            );
        };
    }, [dirty]);


    /* =====================================================
       24. CONTEXT MENU MANAGEMENT
       ===================================================== */

    const { show } =
        useContextMenu({
            id: MENU_ID,
        });

    const handleContextMenu = (
        event: MouseEvent
    ) => {
        const canvas =
            canvasRef.current;

        const target =
            event.target;

        if (
            !canvas ||
            !(target instanceof Element)
        ) {
            return;
        }

        event.preventDefault();

        const locationElement =
            target.closest(
                "[data-location-code]"
            );

        const annotationElement =
            target.closest<HTMLElement>(
                "[data-annotation-id]"
            );

        const rect =
            canvas.getBoundingClientRect();

        contextPointRef.current = {
            x: Math.max(
                0,

                Math.round(
                    event.clientX -
                    rect.left
                )
            ),

            y: Math.max(
                0,

                Math.round(
                    event.clientY -
                    rect.top
                )
            ),
        };

        contextElementRef.current =
            annotationElement;

        if (locationElement) {
            setContextMode(
                "location"
            );

            return;
        }

        if (annotationElement) {
            setContextMode(
                "annotation"
            );
        } else {
            setContextMode(
                "canvas"
            );
        }

        clearSelection();

        show({
            event,
        });
    };


    /* =====================================================
       25. ADD WAREHOUSE ANNOTATION
       ===================================================== */

    const openAddAnnotation =
        useCallback(
            async (point: Point) => {
                if (
                    dialogLockRef.current
                ) {
                    return;
                }

                dialogLockRef.current =
                    true;

                try {
                    const x =
                        snapEnabled
                            ? snapToGrid(
                                point.x,
                                gridSize
                            )
                            : Math.round(
                                point.x
                            );

                    const y =
                        snapEnabled
                            ? snapToGrid(
                                point.y,
                                gridSize
                            )
                            : Math.round(
                                point.y
                            );

                    await dialog.open(
                        AddAnnotationDialog,

                        {
                            x,
                            y,
                        }
                    );

                    setDirty(true);
                } catch (error) {
                    console.error(
                        "Unable to create annotation:",
                        error
                    );

                    enqueueSnackbar(
                        "Unable to open the annotation editor.",

                        {
                            variant: "error",
                        }
                    );
                } finally {
                    dialogLockRef.current =
                        false;
                }
            },
            [
                dialog,
                gridSize,
                snapEnabled,
            ]
        );

    const handleAddAnnotation =
        async (
            _event: ItemParams<
                TriggerEvent,
                undefined
            >
        ) => {
            await openAddAnnotation(
                contextPointRef.current
            );
        };


    /* =====================================================
       26. REMOVE WAREHOUSE ANNOTATION
       ===================================================== */

    const handleRemoveAnnotation =
        async (
            _event: ItemParams<
                TriggerEvent,
                undefined
            >
        ) => {
            const element =
                contextElementRef.current;

            if (
                !element ||
                dialogLockRef.current
            ) {
                return;
            }

            const annotationId =
                element.getAttribute(
                    "data-annotation-id"
                );

            if (!annotationId) {
                return;
            }

            dialogLockRef.current =
                true;

            try {
                const confirmed =
                    await dialog.confirm(
                        "Are you sure you want to remove this warehouse annotation?",

                        {
                            severity:
                                "warning",
                        }
                    );

                if (!confirmed) {
                    return;
                }

                if (
                    element.classList.contains(
                        "map-polygon-annotation"
                    )
                ) {
                    setPolygonAnnotations(
                        (previous) =>
                            previous.filter(
                                (annotation) =>
                                    annotation.id !==
                                    annotationId
                            )
                    );
                } else if (
                    element.classList.contains(
                        "map-text-annotation"
                    )
                ) {
                    setTextAnnotations(
                        (previous) =>
                            previous.filter(
                                (annotation) =>
                                    annotation.id !==
                                    annotationId
                            )
                    );
                }

                clearSelection();

                setDirty(true);

                enqueueSnackbar(
                    "Warehouse annotation removed.",

                    {
                        variant: "success",
                    }
                );
            } catch (error) {
                console.error(
                    "Unable to remove annotation:",
                    error
                );

                enqueueSnackbar(
                    "Unable to remove the annotation.",

                    {
                        variant: "error",
                    }
                );
            } finally {
                dialogLockRef.current =
                    false;
            }
        };


    /* =====================================================
       27. EDIT ANNOTATION PROPERTIES
       ===================================================== */

    const openPropDialog =
        async (
            _event: ItemParams<
                TriggerEvent,
                undefined
            >
        ) => {
            const element =
                contextElementRef.current;

            if (
                !element ||
                !element.isConnected ||
                dialogLockRef.current
            ) {
                return;
            }

            const annotationId =
                element.getAttribute(
                    "data-annotation-id"
                );

            if (!annotationId) {
                return;
            }

            dialogLockRef.current =
                true;

            try {
                if (
                    element.classList.contains(
                        "map-polygon-annotation"
                    )
                ) {
                    const annotation =
                        polygonAnnotations.find(
                            (item) =>
                                item.id ===
                                annotationId
                        );

                    await dialog.open(
                        PolygonAnnotationPropDialog,

                        {
                            element:
                                element as HTMLDivElement,

                            areaCode:
                                annotation
                                    ? annotation.areaCode
                                    : null,
                        }
                    );
                } else if (
                    element.classList.contains(
                        "map-text-annotation"
                    )
                ) {
                    await dialog.open(
                        TextAnnotationPropDialog,

                        {
                            element:
                                element as HTMLParagraphElement,
                        }
                    );
                }

                const geometry =
                    getOffsetAndSize(
                        element
                    );

                if (geometry) {
                    expandCanvas(
                        geometry
                    );
                }

                setDirty(true);
            } catch (error) {
                console.error(
                    "Unable to edit annotation:",
                    error
                );

                enqueueSnackbar(
                    "Unable to open annotation properties.",

                    {
                        variant: "error",
                    }
                );
            } finally {
                dialogLockRef.current =
                    false;
            }
        };


    /* =====================================================
       28. CENTER WORKSPACE
       ===================================================== */

    const centerWorkspace =
        useCallback(() => {
            const container =
                scrollRef.current;

            if (!container) {
                return;
            }

            container.scrollTo({
                left: Math.max(
                    0,

                    (
                        container.scrollWidth -
                        container.clientWidth
                    ) / 2
                ),

                top: Math.max(
                    0,

                    (
                        container.scrollHeight -
                        container.clientHeight
                    ) / 2
                ),

                behavior: "smooth",
            });
        }, []);


    /* =====================================================
       29. ADD ANNOTATION FROM TOOLBAR
       ===================================================== */

    const addAnnotationAtViewport =
        useCallback(() => {
            const container =
                scrollRef.current;

            const canvas =
                canvasRef.current;

            if (
                !container ||
                !canvas
            ) {
                return;
            }

            const containerRect =
                container.getBoundingClientRect();

            const canvasRect =
                canvas.getBoundingClientRect();

            const point = {
                x: Math.max(
                    0,

                    containerRect.left +
                    container.clientWidth / 2 -
                    canvasRect.left
                ),

                y: Math.max(
                    0,

                    containerRect.top +
                    container.clientHeight / 2 -
                    canvasRect.top
                ),
            };

            void openAddAnnotation(
                point
            );
        }, [openAddAnnotation]);


    /* =====================================================
       30. WAREHOUSE STATISTICS
       ===================================================== */

    const warehouseStats =
        useMemo(() => {
            let occupied = 0;

            let available = 0;

            let disabled = 0;

            for (
                const location
                of mapLocations
            ) {
                if (!location.enabled) {
                    disabled++;

                    continue;
                }

                if (
                    warehouseIndex
                        .shelfByLocation
                        .has(location.code)
                ) {
                    occupied++;
                } else {
                    available++;
                }
            }

            return {
                locations:
                    mapLocations.length,

                occupied,

                available,

                disabled,

                polygons:
                    polygonAnnotations.length,

                text:
                    textAnnotations.length,

                annotations:
                    polygonAnnotations.length +
                    textAnnotations.length,
            };
        }, [
            mapLocations,
            polygonAnnotations.length,
            textAnnotations.length,
            warehouseIndex.shelfByLocation,
        ]);


    /* =====================================================
       31. RENDER WAREHOUSE STORAGE LOCATIONS
       ===================================================== */

    const locationElements =
        useMemo(() => {
            return mapLocations.map(
                (location) => {
                    const shelf =
                        warehouseIndex
                            .shelfByLocation
                            .get(
                                location.code
                            );

                    const shelfInventories =
                        shelf
                            ? (
                                warehouseIndex
                                    .inventoryByShelf
                                    .get(shelf.code) ??
                                EMPTY_INVENTORIES
                            )
                            : EMPTY_INVENTORIES;

                    let status =
                        "available";

                    if (!location.enabled) {
                        status =
                            "disabled";
                    } else if (
                        shelf &&
                        !shelf.enabled
                    ) {
                        status =
                            "exception";
                    } else if (shelf) {
                        status =
                            "occupied";
                    }

                    return (
                        <LocationMapElement
                            key={
                                getLocationElementId(
                                    location
                                )
                            }

                            location={
                                location
                            }

                            shelf={
                                shelf
                            }

                            inventories={
                                shelfInventories
                            }

                            arriveTasks={
                                []
                            }

                            onlyShelf={
                                false
                            }

                            selected={
                                false
                            }

                            className={
                                `map-location-box2 map-element ${status}`
                            }
                        />
                    );
                }
            );
        }, [
            mapLocations,
            warehouseIndex,
        ]);


    /* =====================================================
       32. RENDER POLYGON ANNOTATIONS
       ===================================================== */

    const polygonAnnotationElements =
        useMemo(() => {
            return polygonAnnotations.map(
                (annotation) => (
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

                        data-annotation-id={
                            annotation.id
                        }
                    />
                )
            );
        }, [polygonAnnotations]);


    /* =====================================================
       33. RENDER TEXT ANNOTATIONS
       ===================================================== */

    const textAnnotationElements =
        useMemo(() => {
            return textAnnotations.map(
                (annotation) => (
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

                        data-annotation-id={
                            annotation.id
                        }
                    >
                        {
                            annotation.content
                        }
                    </p>
                )
            );
        }, [textAnnotations]);


    /* =====================================================
       34. GRID BACKGROUND
       ===================================================== */

    const gridBackground =
        showGrid
            ? `
                linear-gradient(
                    ${colors.majorGrid} 1px,
                    transparent 1px
                ),
                linear-gradient(
                    90deg,
                    ${colors.majorGrid} 1px,
                    transparent 1px
                ),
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
            : "none";


    /* =====================================================
       35. MAIN DESIGN STUDIO WORKSPACE
       ===================================================== */

    return (
        <Box
            ref={workspaceRef}

            tabIndex={0}

            data-theme={
                darkMode
                    ? "dark"
                    : "light"
            }

            aria-label="Warehouse layout design workspace"

            sx={{
                position: "relative",

                display: "flex",

                flexDirection: "column",

                width: "100%",

                height: "100%",

                minHeight: 420,

                minWidth: 0,

                overflow: "hidden",

                bgcolor:
                    colors.background,

                outline: "none",

                "&:focus-visible": {
                    outline:
                        `2px solid ${colors.primary}`,

                    outlineOffset: -2,
                },
            }}
        >

            {/* =============================================
                36. WORKSPACE TOOLBAR
               ============================================= */}

            <Paper
                square

                elevation={0}

                sx={{
                    px: 1.5,

                    py: 1,

                    zIndex: 10,

                    bgcolor:
                        colors.surface,

                    borderBottom:
                        `1px solid ${colors.border}`,
                }}
            >
                <Stack
                    direction="row"

                    spacing={1}

                    useFlexGap

                    flexWrap="wrap"

                    alignItems="center"
                >

                    <Stack
                        direction="row"

                        spacing={1}

                        alignItems="center"
                    >
                        <WarehouseRounded
                            sx={{
                                color:
                                    colors.primary,

                                fontSize: 22,
                            }}
                        />

                        <Typography
                            variant="body2"

                            fontWeight={800}
                        >
                            Layout Designer
                        </Typography>
                    </Stack>

                    <Divider
                        orientation="vertical"

                        flexItem
                    />

                    <ToolButton
                        title="Select all warehouse elements"

                        onClick={
                            selectAll
                        }
                    >
                        <SelectAllRounded />
                    </ToolButton>

                    <ToolButton
                        title="Clear selection"

                        disabled={
                            targets.length === 0
                        }

                        onClick={
                            clearSelection
                        }
                    >
                        <DeselectRounded />
                    </ToolButton>

                    <ToolButton
                        title={
                            showGrid
                                ? "Hide grid"
                                : "Show grid"
                        }

                        active={
                            showGrid
                        }

                        onClick={() => {
                            setShowGrid(
                                (previous) =>
                                    !previous
                            );
                        }}
                    >
                        {
                            showGrid
                                ? <GridOnRounded />
                                : <GridOffRounded />
                        }
                    </ToolButton>

                    <ToolButton
                        title={
                            snapEnabled
                                ? "Disable grid snapping"
                                : "Enable grid snapping"
                        }

                        active={
                            snapEnabled
                        }

                        onClick={() => {
                            setSnapEnabled(
                                (previous) =>
                                    !previous
                            );
                        }}
                    >
                        <NearMeRounded />
                    </ToolButton>

                    <Select
                        size="small"

                        value={
                            gridSize
                        }

                        inputProps={{
                            "aria-label":
                                "Grid snapping size",
                        }}

                        onChange={(event) => {
                            const value =
                                Number(
                                    event.target.value
                                );

                            if (
                                GRID_OPTIONS.includes(
                                    value as GridSize
                                )
                            ) {
                                setGridSize(
                                    value as GridSize
                                );
                            }
                        }}

                        sx={{
                            height: 34,

                            minWidth: 85,

                            fontSize: 12,

                            borderRadius: 2,
                        }}
                    >
                        {
                            GRID_OPTIONS.map(
                                (option) => (
                                    <MenuItem
                                        key={
                                            option
                                        }

                                        value={
                                            option
                                        }
                                    >
                                        {option}px
                                    </MenuItem>
                                )
                            )
                        }
                    </Select>

                    <Divider
                        orientation="vertical"

                        flexItem
                    />

                    <ToolButton
                        title="Add warehouse annotation"

                        onClick={
                            addAnnotationAtViewport
                        }
                    >
                        <FormatShapesRounded />
                    </ToolButton>

                    <ToolButton
                        title="Center workspace"

                        onClick={
                            centerWorkspace
                        }
                    >
                        <CenterFocusStrongRounded />
                    </ToolButton>

                    <Box
                        sx={{
                            flex: 1,
                        }}
                    />

                    <Chip
                        size="small"

                        label={
                            dirty
                                ? "Unsaved changes"
                                : lastSaved
                                    ? "Layout updated"
                                    : "Ready"
                        }

                        sx={{
                            fontWeight: 700,

                            color: dirty
                                ? colors.warning
                                : colors.success,

                            bgcolor: alpha(
                                dirty
                                    ? colors.warning
                                    : colors.success,

                                0.1
                            ),
                        }}
                    />

                    <Button
                        size="small"

                        variant="contained"

                        disabled={
                            saving
                        }

                        startIcon={
                            <SaveRounded />
                        }

                        onClick={() => {
                            try {
                                saveLayout();
                            } catch {
                                // Error notification is
                                // handled by saveLayout.
                            }
                        }}

                        sx={{
                            borderRadius: 2,

                            textTransform:
                                "none",

                            fontWeight: 750,

                            boxShadow: "none",
                        }}
                    >
                        {
                            saving
                                ? "Saving..."
                                : "Save layout"
                        }
                    </Button>

                </Stack>
            </Paper>


            {/* =============================================
                37. WAREHOUSE INFORMATION STRIP
               ============================================= */}

            <Box
                sx={{
                    px: 1.5,

                    py: 1,

                    bgcolor:
                        colors.surface,

                    borderBottom:
                        `1px solid ${colors.border}`,
                }}
            >
                <Stack
                    direction="row"

                    spacing={1}

                    useFlexGap

                    flexWrap="wrap"

                    alignItems="center"
                >
                    <Chip
                        size="small"

                        icon={
                            <AddLocationAltRounded />
                        }

                        label={
                            `${formatNumber(
                                warehouseStats.locations
                            )} locations`
                        }

                        variant="outlined"
                    />

                    <Chip
                        size="small"

                        icon={
                            <FormatShapesRounded />
                        }

                        label={
                            `${formatNumber(
                                warehouseStats.polygons
                            )} shapes`
                        }

                        variant="outlined"
                    />

                    <Chip
                        size="small"

                        icon={
                            <TextFieldsRounded />
                        }

                        label={
                            `${formatNumber(
                                warehouseStats.text
                            )} text labels`
                        }

                        variant="outlined"
                    />

                    <Chip
                        size="small"

                        color="primary"

                        variant="outlined"

                        label={
                            `${targets.length} selected`
                        }
                    />

                    <Box
                        sx={{
                            flex: 1,
                        }}
                    />

                    <Typography
                        variant="caption"

                        color="text.secondary"
                    >
                        Canvas:{" "}

                        {
                            formatNumber(
                                size.w
                            )
                        }

                        {" × "}

                        {
                            formatNumber(
                                size.h
                            )
                        }

                        {" px"}
                    </Typography>
                </Stack>
            </Box>


            {/* =============================================
                38. SCROLLABLE WAREHOUSE CANVAS
               ============================================= */}

            <Box
                ref={scrollRef}

                sx={{
                    position: "relative",

                    flex: 1,

                    minHeight: 0,

                    minWidth: 0,

                    overflow: "auto",

                    bgcolor:
                        colors.background,

                    "&::-webkit-scrollbar": {
                        width: 10,

                        height: 10,
                    },

                    "&::-webkit-scrollbar-thumb": {
                        bgcolor:
                            colors.border,

                        borderRadius: 8,
                    },
                }}
            >

                {/* =========================================
                    39. MOVEABLE EDITING ENGINE
                   ========================================= */}

                <Moveable
                    ref={
                        moveableRef
                    }

                    target={
                        targets
                    }

                    draggable={
                        true
                    }

                    snappable={
                        snapEnabled
                    }

                    snapGridWidth={
                        gridSize
                    }

                    snapGridHeight={
                        gridSize
                    }

                    isDisplayGridGuidelines={
                        showGrid &&
                        snapEnabled
                    }

                    bounds={{
                        top: 0,

                        left: 0,
                    }}

                    resizable={
                        checkAllowResize(
                            targets
                        )
                    }

                    onClickGroup={(event) => {
                        selectoRef.current
                            ?.clickTarget(
                                event.inputEvent,

                                event.inputTarget
                            );
                    }}

                    onRender={(event) => {
                        event.target.style.cssText +=
                            event.cssText;

                        if (
                            event.target instanceof HTMLElement
                        ) {
                            const geometry =
                                getOffsetAndSize(
                                    event.target
                                );

                            if (geometry) {
                                expandCanvas(
                                    geometry
                                );
                            }
                        }

                        setDirty(true);
                    }}

                    onRenderGroup={(event) => {
                        for (
                            const item
                            of event.events
                        ) {
                            item.target.style.cssText +=
                                item.cssText;

                            if (
                                item.target instanceof HTMLElement
                            ) {
                                const geometry =
                                    getOffsetAndSize(
                                        item.target
                                    );

                                if (geometry) {
                                    expandCanvas(
                                        geometry
                                    );
                                }
                            }
                        }

                        setDirty(true);
                    }}
                />


                {/* =========================================
                    40. SELECTO SELECTION ENGINE
                   ========================================= */}

                <Selecto
                    ref={
                        selectoRef
                    }

                    dragContainer={
                        ".wcm-editor-canvas"
                    }

                    selectableTargets={[
                        ".wcm-editor-canvas .map-element",
                    ]}

                    hitRate={0}

                    selectByClick={
                        true
                    }

                    selectFromInside={
                        false
                    }

                    ratio={0}

                    continueSelect={
                        false
                    }

                    toggleContinueSelect="shift"

                    onDragStart={(event) => {
                        const target =
                            event.inputEvent.target;

                        if (
                            !target ||
                            !moveableRef.current
                        ) {
                            return;
                        }

                        if (
                            moveableRef.current
                                .isMoveableElement(
                                    target
                                ) ||

                            targets.some(
                                (element) =>
                                    element === target ||
                                    element.contains(
                                        target
                                    )
                            )
                        ) {
                            event.stop();
                        }
                    }}

                    onSelect={(event) => {
                        if (
                            event.isDragStartEnd
                        ) {
                            return;
                        }

                        setTargets(
                            event.selected
                        );
                    }}

                    onSelectEnd={(event) => {
                        setTargets(
                            event.selected
                        );

                        if (
                            event.isDragStartEnd &&
                            moveableRef.current
                        ) {
                            event.inputEvent
                                .preventDefault();

                            void moveableRef.current
                                .waitToChangeTarget()
                                .then(() => {
                                    moveableRef.current
                                        ?.dragStart(
                                            event.inputEvent
                                        );
                                });
                        }
                    }}
                />


                {/* =========================================
                    41. WAREHOUSE DESIGN SURFACE
                   ========================================= */}

                <Box
                    ref={
                        setCanvasRef
                    }

                    className="map-canvas wcm-editor-canvas"

                    onContextMenu={
                        handleContextMenu
                    }

                    onMouseDown={() => {
                        workspaceRef.current
                            ?.focus({
                                preventScroll: true,
                            });
                    }}

                    sx={{
                        position: "relative",

                        width:
                            `${size.w}px`,

                        height:
                            `${size.h}px`,

                        minWidth:
                            MIN_CANVAS_WIDTH,

                        minHeight:
                            MIN_CANVAS_HEIGHT,

                        m: 2,

                        userSelect: "none",

                        bgcolor:
                            colors.surface,

                        backgroundImage:
                            gridBackground,

                        backgroundSize: `
                            ${gridSize * 5}px ${gridSize * 5}px,
                            ${gridSize * 5}px ${gridSize * 5}px,
                            ${gridSize}px ${gridSize}px,
                            ${gridSize}px ${gridSize}px
                        `,

                        border:
                            `1px solid ${colors.border}`,

                        borderRadius: 1,

                        boxShadow:
                            darkMode
                                ? "0 8px 30px rgba(0,0,0,0.25)"
                                : "0 8px 30px rgba(15,23,42,0.08)",

                        outline:
                            isOver && canDrop
                                ? `3px solid ${colors.primary}`
                                : "none",

                        outlineOffset: -3,

                        transition:
                            "outline-color 150ms ease",
                    }}
                >

                    {/* Empty warehouse workspace */}

                    {
                        warehouseStats.locations === 0 &&
                        warehouseStats.annotations === 0 && (
                            <Stack
                                spacing={1.5}

                                alignItems="center"

                                justifyContent="center"

                                sx={{
                                    position: "absolute",

                                    top: 100,

                                    left: 0,

                                    right: 0,

                                    p: 3,

                                    textAlign: "center",

                                    pointerEvents: "none",
                                }}
                            >
                                <Box
                                    sx={{
                                        width: 76,

                                        height: 76,

                                        display: "grid",

                                        placeItems: "center",

                                        borderRadius: 4,

                                        bgcolor: alpha(
                                            colors.primary,
                                            0.1
                                        ),

                                        color:
                                            colors.primary,
                                    }}
                                >
                                    <WarehouseRounded
                                        sx={{
                                            fontSize: 40,
                                        }}
                                    />
                                </Box>

                                <Typography
                                    variant="h6"

                                    fontWeight={800}
                                >
                                    Design your warehouse
                                </Typography>

                                <Typography
                                    variant="body2"

                                    color="text.secondary"

                                    sx={{
                                        maxWidth: 350,
                                    }}
                                >
                                    Drag storage locations
                                    from the sidebar onto
                                    the canvas. Right-click
                                    to add warehouse zones,
                                    shapes and text labels.
                                </Typography>
                            </Stack>
                        )
                    }

                    {
                        polygonAnnotationElements
                    }

                    {
                        textAnnotationElements
                    }

                    {
                        locationElements
                    }

                </Box>
            </Box>


            {/* =============================================
                42. WORKSPACE STATUS BAR
               ============================================= */}

            <Paper
                square

                elevation={0}

                sx={{
                    px: 1.5,

                    py: 1,

                    bgcolor:
                        colors.surface,

                    borderTop:
                        `1px solid ${colors.border}`,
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
                                fontSize: 16,

                                color:
                                    colors.muted,
                            }}
                        />

                        <Typography
                            variant="caption"

                            color="text.secondary"
                        >
                            {
                                checkAllowResize(
                                    targets
                                )
                                    ? "Move and resize"
                                    : "Move mode"
                            }
                        </Typography>
                    </Stack>

                    <Typography
                        variant="caption"

                        color="text.secondary"
                    >
                        {
                            snapEnabled
                                ? `${gridSize}px snapping`
                                : "Free positioning"
                        }
                    </Typography>

                    <Typography
                        variant="caption"

                        color="text.secondary"
                    >
                        Shift + click to multi-select
                    </Typography>

                    <Box
                        sx={{
                            flex: 1,
                        }}
                    />

                    <Typography
                        variant="caption"

                        sx={{
                            color:
                                colors.success,

                            fontWeight: 750,
                        }}
                    >
                        {
                            warehouseStats.available
                        }{" "}

                        unassigned
                    </Typography>

                    <Typography
                        variant="caption"

                        sx={{
                            color:
                                colors.primary,

                            fontWeight: 750,
                        }}
                    >
                        {
                            warehouseStats.occupied
                        }{" "}

                        occupied
                    </Typography>

                    {
                        warehouseStats.disabled > 0 && (
                            <Typography
                                variant="caption"

                                color="text.secondary"
                            >
                                {
                                    warehouseStats.disabled
                                }{" "}

                                disabled
                            </Typography>
                        )
                    }

                    <Tooltip
                        arrow

                        title={
                            lastSaved
                                ? `Last layout update: ${lastSaved.toLocaleString("en-US")}`
                                : "Warehouse layout editor"
                        }
                    >
                        <InfoOutlined
                            sx={{
                                fontSize: 16,

                                color:
                                    colors.muted,
                            }}
                        />
                    </Tooltip>

                </Stack>
            </Paper>


            {/* =============================================
                43. ENGLISH CONTEXT MENU
               ============================================= */}

            <Menu
                id={
                    MENU_ID
                }

                animation="scale"

                theme={
                    darkMode
                        ? "dark"
                        : "light"
                }
            >

                <Item
                    id="add"

                    disabled={
                        contextMode !==
                        "canvas"
                    }

                    onClick={
                        handleAddAnnotation
                    }
                >
                    Add annotation
                </Item>

                <Item
                    id="remove"

                    disabled={
                        contextMode !==
                        "annotation"
                    }

                    onClick={
                        handleRemoveAnnotation
                    }
                >
                    Remove annotation
                </Item>

                <Item
                    id="properties"

                    disabled={
                        contextMode !==
                        "annotation"
                    }

                    onClick={
                        openPropDialog
                    }
                >
                    Annotation properties
                </Item>

            </Menu>

        </Box>
    );
}