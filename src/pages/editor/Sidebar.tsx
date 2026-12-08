import {
    useCallback,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Divider,
    IconButton,
    InputAdornment,
    LinearProgress,
    MenuItem,
    Paper,
    Stack,
    TextField,
    Tooltip,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import {
    WarehouseRounded,
    SaveRounded,
    SearchRounded,
    CloseRounded,
    Inventory2Rounded,
    LocationOnRounded,
    LayersRounded,
    CheckCircleRounded,
    WarningAmberRounded,
    BlockRounded,
    GridViewRounded,
    DragIndicatorRounded,
    FilterAltOffRounded,
    InfoOutlined,
    DashboardCustomizeRounded,
    MouseRounded,
} from "@mui/icons-material";

import {
    useAtomValue,
    useAtom,
} from "jotai";

import { enqueueSnackbar } from "notistack";

import {
    inventoriesAtom,
    locationsAtom,
    shelvesAtom,
} from "../../store";

import type {
    InventoryMapModel,
} from "../../types/inventory";

import type {
    ShelfMapElementModel,
} from "../../types/shelf";

import {
    getLocationElementId,
} from "../../types/location";

import { LocationItem } from "./LocationItem";


/* =========================================================
   WCM INTELLIGENCE
   Warehouse Design Studio — Location Library

   Features:
   - Warehouse location search
   - Area filtering
   - Operational status filtering
   - Rack assignment intelligence
   - Inventory indexing
   - Session placement tracking
   - Layout saving
   - Drag-and-drop location placement
   - Responsive design
   - Dark mode
   ========================================================= */


/* =========================================================
   1. TYPES
   ========================================================= */

interface SidebarProps {
    save: () => void | Promise<void>;
}

type LocationFilter =
    | "all"
    | "occupied"
    | "available"
    | "exception"
    | "disabled";

type SortMode =
    | "location"
    | "area"
    | "inventory";

interface SearchFilters {
    areaCode: string;
    locationCode: string;
    status: LocationFilter;
    sort: SortMode;
}

interface MetricProps {
    label: string;
    value: number;
    color: string;
}

const DEFAULT_FILTERS: SearchFilters = {
    areaCode: "",
    locationCode: "",
    status: "all",
    sort: "location",
};

const STATUS_FILTERS: {
    value: LocationFilter;
    label: string;
}[] = [
    {
        value: "all",
        label: "All",
    },
    {
        value: "occupied",
        label: "Occupied",
    },
    {
        value: "available",
        label: "Available",
    },
    {
        value: "exception",
        label: "Exceptions",
    },
    {
        value: "disabled",
        label: "Disabled",
    },
];


/* =========================================================
   2. FORMAT UTILITIES
   ========================================================= */

const numberFormatter =
    new Intl.NumberFormat("en-US");

function formatNumber(
    value: number
): string {
    return numberFormatter.format(value);
}

function normalizeCode(
    value: unknown
): string {
    if (
        value === null ||
        value === undefined
    ) {
        return "";
    }

    return String(value)
        .trim()
        .toLowerCase();
}

function compareCodes(
    first: string,
    second: string
): number {
    return first.localeCompare(
        second,
        "en",
        {
            numeric: true,
            sensitivity: "base",
        }
    );
}


/* =========================================================
   3. REUSABLE METRIC CARD
   ========================================================= */

function SidebarMetric({
    label,
    value,
    color,
}: MetricProps) {
    const theme = useTheme();

    return (
        <Paper
            variant="outlined"
            sx={{
                p: 1.25,
                minWidth: 0,
                borderRadius: 2.5,

                bgcolor: alpha(
                    color,
                    theme.palette.mode === "dark"
                        ? 0.07
                        : 0.035
                ),

                borderColor: alpha(
                    color,
                    0.20
                ),
            }}
        >
            <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={650}
                sx={{
                    display: "block",
                    lineHeight: 1.3,
                }}
            >
                {label}
            </Typography>

            <Typography
                variant="h5"
                fontWeight={800}
                sx={{
                    mt: 0.5,
                    color,
                    lineHeight: 1.2,
                    fontVariantNumeric:
                        "tabular-nums",
                }}
            >
                {formatNumber(value)}
            </Typography>
        </Paper>
    );
}


/* =========================================================
   4. MAIN SIDEBAR COMPONENT
   ========================================================= */

export function Sidebar({
    save,
}: SidebarProps) {

    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";


    /* =====================================================
       5. WAREHOUSE STORE
       ===================================================== */

    const [
        locations,
        setLocations,
    ] = useAtom(locationsAtom);

    const shelves =
        useAtomValue(shelvesAtom);

    const inventories =
        useAtomValue(inventoriesAtom);


    /* =====================================================
       6. LOCAL COMPONENT STATE
       ===================================================== */

    const [
        filters,
        setFilters,
    ] = useState<SearchFilters>(
        DEFAULT_FILTERS
    );

    const [
        saving,
        setSaving,
    ] = useState(false);

    const [
        placedLocationCodes,
        setPlacedLocationCodes,
    ] = useState<Set<string>>(
        () => new Set()
    );

    const saveLockRef =
        useRef(false);


    /* =====================================================
       7. WAREHOUSE COLOR SYSTEM
       ===================================================== */

    const colors = {
        primary: darkMode
            ? "#60A5FA"
            : "#2563EB",

        success: darkMode
            ? "#34D399"
            : "#059669",

        warning: darkMode
            ? "#FBBF24"
            : "#D97706",

        error: darkMode
            ? "#F87171"
            : "#DC2626",

        purple: darkMode
            ? "#C4B5FD"
            : "#7C3AED",

        neutral: darkMode
            ? "#CBD5E1"
            : "#475569",
    };


    /* =====================================================
       8. RACK LOOKUP INDEX

       Avoids repeatedly scanning the entire rack array
       for every warehouse location.
       ===================================================== */

    const shelfByLocation =
        useMemo(() => {

            const index =
                new Map<
                    string,
                    ShelfMapElementModel
                >();

            for (const shelf of shelves) {

                if (
                    shelf.locationCode === null ||
                    shelf.locationCode === undefined
                ) {
                    continue;
                }

                const code =
                    String(shelf.locationCode);

                if (!index.has(code)) {
                    index.set(
                        code,
                        shelf
                    );
                }
            }

            return index;

        }, [shelves]);


    /* =====================================================
       9. INVENTORY LOOKUP INDEX

       Groups inventory records by rack code.
       ===================================================== */

    const inventoriesByShelf =
        useMemo(() => {

            const index =
                new Map<
                    string,
                    InventoryMapModel[]
                >();

            for (const inventory of inventories) {

                if (
                    inventory.shelfCode === null ||
                    inventory.shelfCode === undefined
                ) {
                    continue;
                }

                const shelfCode =
                    String(
                        inventory.shelfCode
                    );

                const records =
                    index.get(shelfCode);

                if (records) {
                    records.push(inventory);
                } else {
                    index.set(
                        shelfCode,
                        [inventory]
                    );
                }
            }

            return index;

        }, [inventories]);


    /* =====================================================
       10. ENRICH LOCATION RECORDS

       Combines location, rack and inventory information
       without modifying the original warehouse models.
       ===================================================== */

    const locationRecords =
        useMemo(() => {

            return locations.map(
                (location) => {

                    const shelf =
                        shelfByLocation.get(
                            String(location.code)
                        );

                    const shelfInventories =
                        shelf
                            ? inventoriesByShelf.get(
                                String(shelf.code)
                            ) ?? []
                            : [];

                    let status:
                        Exclude<
                            LocationFilter,
                            "all"
                        >;

                    if (!location.enabled) {

                        status = "disabled";

                    } else if (
                        shelf &&
                        !shelf.enabled
                    ) {

                        status = "exception";

                    } else if (shelf) {

                        status = "occupied";

                    } else {

                        status = "available";
                    }

                    return {
                        location,
                        shelf,
                        inventories:
                            shelfInventories,
                        status,
                    };
                }
            );

        }, [
            locations,
            shelfByLocation,
            inventoriesByShelf,
        ]);


    /* =====================================================
       11. WAREHOUSE AREA INDEX
       ===================================================== */

    const warehouseAreas =
        useMemo(() => {

            const areas =
                new Map<string, number>();

            for (const location of locations) {

                if (
                    location.areaCode === null ||
                    location.areaCode === undefined ||
                    location.areaCode === ""
                ) {
                    continue;
                }

                const areaCode =
                    String(location.areaCode);

                areas.set(
                    areaCode,
                    (areas.get(areaCode) ?? 0) + 1
                );
            }

            return Array.from(
                areas.entries()
            ).sort(
                (first, second) =>
                    compareCodes(
                        first[0],
                        second[0]
                    )
            );

        }, [locations]);


    /* =====================================================
       12. LOCATION LIBRARY STATISTICS
       ===================================================== */

    const statistics =
        useMemo(() => {

            let occupied = 0;

            let available = 0;

            let disabled = 0;

            let exceptions = 0;

            let assignedRacks = 0;

            let inventoryRecords = 0;

            for (const record of locationRecords) {

                if (record.shelf) {
                    assignedRacks++;
                }

                inventoryRecords +=
                    record.inventories.length;

                switch (record.status) {

                    case "occupied":
                        occupied++;
                        break;

                    case "available":
                        available++;
                        break;

                    case "disabled":
                        disabled++;
                        break;

                    case "exception":
                        exceptions++;
                        break;
                }
            }

            return {
                total:
                    locationRecords.length,

                areas:
                    warehouseAreas.length,

                occupied,

                available,

                disabled,

                exceptions,

                assignedRacks,

                inventoryRecords,
            };

        }, [
            locationRecords,
            warehouseAreas,
        ]);


    /* =====================================================
       13. SESSION PLACEMENT PROGRESS

       Tracks locations successfully removed from the
       unplaced location library during this session.

       Locations returned to the library are no longer
       counted as placed.
       ===================================================== */

    const placedCount =
        useMemo(() => {

            const remainingCodes =
                new Set(
                    locations.map(
                        (location) =>
                            location.code
                    )
                );

            let count = 0;

            for (
                const code
                of placedLocationCodes
            ) {
                if (!remainingCodes.has(code)) {
                    count++;
                }
            }

            return count;

        }, [
            locations,
            placedLocationCodes,
        ]);

    const sessionTotal =
        statistics.total +
        placedCount;

    const placementProgress =
        sessionTotal > 0
            ? Math.round(
                (
                    placedCount /
                    sessionTotal
                ) * 100
            )
            : 0;


    /* =====================================================
       14. SEARCH AND FILTER ENGINE
       ===================================================== */

    const filteredLocations =
        useMemo(() => {

            const keyword =
                normalizeCode(
                    filters.locationCode
                );

            const selectedArea =
                filters.areaCode;

            const result =
                locationRecords.filter(
                    (record) => {

                        const {
                            location,
                            shelf,
                            inventories:
                                records,
                            status,
                        } = record;


                        // Warehouse area filter

                        if (
                            selectedArea !== "" &&
                            String(
                                location.areaCode ?? ""
                            ) !== selectedArea
                        ) {
                            return false;
                        }


                        // Operational status filter

                        if (
                            filters.status !== "all" &&
                            status !== filters.status
                        ) {
                            return false;
                        }


                        // No keyword entered

                        if (keyword === "") {
                            return true;
                        }


                        // Location identifiers

                        const locationMatch =
                            normalizeCode(
                                location.code
                            ).includes(keyword) ||

                            normalizeCode(
                                location.areaCode
                            ).includes(keyword);


                        // Rack identifiers

                        const shelfMatch =
                            Boolean(
                                shelf &&
                                normalizeCode(
                                    shelf.code
                                ).includes(keyword)
                            );


                        // Inventory identifiers

                        const inventoryMatch =
                            records.some(
                                (inventory) =>
                                    normalizeCode(
                                        inventory.code
                                    ).includes(keyword) ||

                                    normalizeCode(
                                        inventory.materialCode
                                    ).includes(keyword) ||

                                    normalizeCode(
                                        inventory.materialName
                                    ).includes(keyword) ||

                                    normalizeCode(
                                        inventory.supplierCode
                                    ).includes(keyword)
                            );

                        return (
                            locationMatch ||
                            shelfMatch ||
                            inventoryMatch
                        );
                    }
                );


            /* Sort by selected preference */

            result.sort(
                (first, second) => {

                    if (
                        filters.sort === "inventory"
                    ) {

                        const difference =
                            second.inventories.length -
                            first.inventories.length;

                        if (difference !== 0) {
                            return difference;
                        }
                    }

                    if (
                        filters.sort === "area"
                    ) {

                        const difference =
                            compareCodes(
                                String(
                                    first.location.areaCode ?? ""
                                ),

                                String(
                                    second.location.areaCode ?? ""
                                )
                            );

                        if (difference !== 0) {
                            return difference;
                        }
                    }

                    return compareCodes(
                        first.location.code,
                        second.location.code
                    );
                }
            );

            return result;

        }, [
            locationRecords,
            filters,
        ]);


    /* =====================================================
       15. FILTER STATE MANAGEMENT
       ===================================================== */

    const hasActiveFilters =
        filters.areaCode !== "" ||

        filters.locationCode !== "" ||

        filters.status !== "all" ||

        filters.sort !== "location";

    const resetFilters =
        useCallback(() => {

            setFilters({
                ...DEFAULT_FILTERS,
            });

        }, []);

    const handleSearchChange =
        useCallback(
            (locationCode: string) => {

                setFilters(
                    (previous) => ({
                        ...previous,
                        locationCode,
                    })
                );

            },
            []
        );

    const handleAreaChange =
        useCallback(
            (areaCode: string) => {

                setFilters(
                    (previous) => ({
                        ...previous,
                        areaCode,
                    })
                );

            },
            []
        );

    const handleStatusChange =
        useCallback(
            (status: LocationFilter) => {

                setFilters(
                    (previous) => ({
                        ...previous,
                        status,
                    })
                );

            },
            []
        );

    const handleSortChange =
        useCallback(
            (sort: SortMode) => {

                setFilters(
                    (previous) => ({
                        ...previous,
                        sort,
                    })
                );

            },
            []
        );


    /* =====================================================
       16. DRAG-AND-DROP COMPLETION

       Preserves the original LocationItem dropEnd contract.

       The existing drag-and-drop implementation remains
       responsible for adding the location to MapCanvas.
       ===================================================== */

    const handleDropEnd =
        useCallback(
            (code: string) => {

                if (
                    !locations.some(
                        (location) =>
                            location.code === code
                    )
                ) {
                    return;
                }

                setLocations(
                    (previous) =>
                        previous.filter(
                            (location) =>
                                location.code !== code
                        )
                );

                setPlacedLocationCodes(
                    (previous) => {

                        if (previous.has(code)) {
                            return previous;
                        }

                        const updated =
                            new Set(previous);

                        updated.add(code);

                        return updated;
                    }
                );

            },
            [
                locations,
                setLocations,
            ]
        );


    /* =====================================================
       17. SAVE WAREHOUSE LAYOUT

       Supports synchronous and asynchronous save handlers.
       A synchronous callback does not prove persistence.
       ===================================================== */

    const handleSave =
        useCallback(async () => {

            if (saveLockRef.current) {
                return;
            }

            saveLockRef.current = true;

            setSaving(true);

            try {

                await save();

            } catch (error) {

                console.error(
                    "[WCM Intelligence] Layout save failed.",
                    error
                );

                enqueueSnackbar(
                    "Unable to save the warehouse layout.",

                    {
                        variant: "error",
                    }
                );

            } finally {

                saveLockRef.current = false;

                setSaving(false);
            }

        }, [save]);


    /* =====================================================
       18. STATUS DISPLAY HELPERS
       ===================================================== */

    const getStatusColor = (
        status: Exclude<
            LocationFilter,
            "all"
        >
    ): string => {

        switch (status) {

            case "occupied":
                return colors.primary;

            case "available":
                return colors.success;

            case "exception":
                return colors.error;

            case "disabled":
                return colors.neutral;
        }
    };

    const getStatusLabel = (
        status: Exclude<
            LocationFilter,
            "all"
        >
    ): string => {

        switch (status) {

            case "occupied":
                return "Occupied";

            case "available":
                return "Available";

            case "exception":
                return "Rack exception";

            case "disabled":
                return "Disabled";
        }
    };


    /* =====================================================
       19. SIDEBAR INTERFACE
       ===================================================== */

    return (
        <Box
            component="aside"

            aria-label="Warehouse location library"

            data-theme={
                darkMode
                    ? "dark"
                    : "light"
            }

            sx={{
                display: "flex",

                flexDirection: "column",

                width: "100%",

                height: "100%",

                minWidth: 0,

                minHeight: 0,

                overflow: "hidden",

                bgcolor:
                    darkMode
                        ? "#111C30"
                        : "#F8FAFC",

                color: "text.primary",

                borderRight:
                    `1px solid ${theme.palette.divider}`,
            }}
        >

            {/* =============================================
                20. SIDEBAR HEADER
               ============================================= */}

            <Box
                sx={{
                    px: 1.5,

                    py: 1.75,

                    flexShrink: 0,

                    bgcolor:
                        "background.paper",

                    borderBottom:
                        `1px solid ${theme.palette.divider}`,
                }}
            >
                <Stack
                    direction="row"

                    spacing={1.25}

                    alignItems="center"
                >
                    <Box
                        sx={{
                            width: 40,

                            height: 40,

                            flexShrink: 0,

                            display: "grid",

                            placeItems: "center",

                            borderRadius: 2.5,

                            bgcolor: alpha(
                                colors.primary,
                                0.12
                            ),

                            color:
                                colors.primary,
                        }}
                    >
                        <WarehouseRounded
                            sx={{
                                fontSize: 25,
                            }}
                        />
                    </Box>

                    <Box
                        sx={{
                            minWidth: 0,
                            flex: 1,
                        }}
                    >
                        <Typography
                            variant="caption"

                            color="text.secondary"

                            fontWeight={750}

                            sx={{
                                fontSize: 9,

                                letterSpacing: 0.8,

                                textTransform:
                                    "uppercase",
                            }}
                        >
                            WCM Intelligence
                        </Typography>

                        <Typography
                            variant="subtitle1"

                            fontWeight={850}

                            sx={{
                                lineHeight: 1.2,
                            }}
                        >
                            Location Library
                        </Typography>

                        <Typography
                            variant="caption"

                            color="text.secondary"

                            sx={{
                                fontSize: 10,
                            }}
                        >
                            Warehouse Design Studio
                        </Typography>
                    </Box>
                </Stack>


                {/* Save warehouse layout */}

                <Button
                    fullWidth

                    variant="contained"

                    disabled={saving}

                    onClick={() =>
                        void handleSave()
                    }

                    startIcon={
                        saving
                            ? (
                                <CircularProgress
                                    size={17}
                                    color="inherit"
                                />
                            )
                            : <SaveRounded />
                    }

                    sx={{
                        mt: 1.75,

                        minHeight: 40,

                        borderRadius: 2,

                        fontSize: 12,

                        fontWeight: 750,

                        textTransform: "none",

                        boxShadow: "none",

                        "&:hover": {
                            boxShadow: "none",
                        },
                    }}
                >
                    {
                        saving
                            ? "Saving layout..."
                            : "Save warehouse layout"
                    }
                </Button>
            </Box>


            {/* =============================================
                21. SCROLLABLE SIDEBAR CONTENT
               ============================================= */}

            <Box
                sx={{
                    flex: 1,

                    minHeight: 0,

                    overflowY: "auto",

                    overflowX: "hidden",

                    scrollbarWidth: "thin",

                    "&::-webkit-scrollbar": {
                        width: 5,
                    },

                    "&::-webkit-scrollbar-thumb": {
                        borderRadius: 8,

                        bgcolor: alpha(
                            theme.palette.text.secondary,
                            0.25
                        ),
                    },
                }}
            >
                <Stack
                    spacing={1.75}

                    sx={{
                        p: 1.5,
                    }}
                >


                    {/* =====================================
                        22. LOCATION LIBRARY OVERVIEW
                       ===================================== */}

                    <Stack spacing={1}>
                        <Stack
                            direction="row"

                            alignItems="center"

                            spacing={0.75}
                        >
                            <DashboardCustomizeRounded
                                sx={{
                                    fontSize: 17,

                                    color:
                                        colors.primary,
                                }}
                            />

                            <Typography
                                variant="subtitle2"

                                fontWeight={800}
                            >
                                Library overview
                            </Typography>
                        </Stack>

                        <Box
                            sx={{
                                display: "grid",

                                gridTemplateColumns:
                                    "repeat(2, minmax(0, 1fr))",

                                gap: 1,
                            }}
                        >
                            <SidebarMetric
                                label="Unplaced"

                                value={
                                    statistics.total
                                }

                                color={
                                    colors.primary
                                }
                            />

                            <SidebarMetric
                                label="Areas"

                                value={
                                    statistics.areas
                                }

                                color={
                                    colors.purple
                                }
                            />

                            <SidebarMetric
                                label="With racks"

                                value={
                                    statistics.assignedRacks
                                }

                                color={
                                    colors.success
                                }
                            />

                            <SidebarMetric
                                label="Available"

                                value={
                                    statistics.available
                                }

                                color={
                                    colors.warning
                                }
                            />
                        </Box>
                    </Stack>


                    {/* =====================================
                        23. SESSION PLACEMENT PROGRESS
                       ===================================== */}

                    <Paper
                        variant="outlined"

                        sx={{
                            p: 1.5,

                            borderRadius: 2.5,

                            bgcolor:
                                "background.paper",
                        }}
                    >
                        <Stack spacing={1}>
                            <Stack
                                direction="row"

                                alignItems="center"

                                justifyContent="space-between"
                            >
                                <Typography
                                    variant="caption"

                                    fontWeight={750}
                                >
                                    Placement progress
                                </Typography>

                                <Typography
                                    variant="subtitle2"

                                    fontWeight={850}

                                    color="primary.main"
                                >
                                    {placementProgress}%
                                </Typography>
                            </Stack>

                            <LinearProgress
                                variant="determinate"

                                value={
                                    placementProgress
                                }

                                aria-label="Session location placement progress"

                                sx={{
                                    height: 7,

                                    borderRadius: 10,

                                    bgcolor: alpha(
                                        colors.primary,
                                        0.12
                                    ),

                                    "& .MuiLinearProgress-bar": {
                                        borderRadius: 10,
                                    },
                                }}
                            />

                            <Stack
                                direction="row"

                                justifyContent="space-between"

                                spacing={1}
                            >
                                <Typography
                                    variant="caption"

                                    color="success.main"

                                    fontWeight={700}
                                >
                                    {
                                        formatNumber(
                                            placedCount
                                        )
                                    } placed
                                </Typography>

                                <Typography
                                    variant="caption"

                                    color="text.secondary"
                                >
                                    {
                                        formatNumber(
                                            statistics.total
                                        )
                                    } remaining
                                </Typography>
                            </Stack>

                            <Typography
                                variant="caption"

                                color="text.secondary"

                                sx={{
                                    fontSize: 10,
                                }}
                            >
                                Current editing session
                            </Typography>
                        </Stack>
                    </Paper>


                    {/* =====================================
                        24. WAREHOUSE EXCEPTION SUMMARY
                       ===================================== */}

                    {
                        (
                            statistics.exceptions > 0 ||
                            statistics.disabled > 0
                        ) && (

                        <Alert
                            severity="warning"

                            icon={
                                <WarningAmberRounded
                                    fontSize="small"
                                />
                            }

                            sx={{
                                borderRadius: 2,

                                py: 0.5,

                                "& .MuiAlert-message": {
                                    minWidth: 0,
                                },
                            }}
                        >
                            <Typography
                                variant="caption"

                                fontWeight={750}

                                sx={{
                                    display: "block",
                                }}
                            >
                                Configuration review
                            </Typography>

                            <Typography
                                variant="caption"
                            >
                                {
                                    statistics.exceptions
                                } rack exception(s) ·{" "}

                                {
                                    statistics.disabled
                                } disabled location(s)
                            </Typography>
                        </Alert>
                    )}


                    <Divider />


                    {/* =====================================
                        25. SEARCH AND FILTER HEADER
                       ===================================== */}

                    <Stack spacing={1.25}>
                        <Stack
                            direction="row"

                            alignItems="center"

                            justifyContent="space-between"
                        >
                            <Stack
                                direction="row"

                                alignItems="center"

                                spacing={0.75}
                            >
                                <SearchRounded
                                    sx={{
                                        fontSize: 18,

                                        color:
                                            colors.primary,
                                    }}
                                />

                                <Typography
                                    variant="subtitle2"

                                    fontWeight={800}
                                >
                                    Find locations
                                </Typography>
                            </Stack>

                            {hasActiveFilters && (
                                <Tooltip
                                    title="Reset all filters"
                                >
                                    <IconButton
                                        size="small"

                                        aria-label="Reset all filters"

                                        onClick={
                                            resetFilters
                                        }
                                    >
                                        <FilterAltOffRounded
                                            fontSize="small"
                                        />
                                    </IconButton>
                                </Tooltip>
                            )}
                        </Stack>


                        {/* =================================
                            26. LOCATION SEARCH
                           ================================= */}

                        <TextField
                            fullWidth

                            size="small"

                            value={
                                filters.locationCode
                            }

                            onChange={
                                (event) =>
                                    handleSearchChange(
                                        event.target.value
                                    )
                            }

                            placeholder="Location, rack or SKU"

                            autoComplete="off"

                            inputProps={{
                                "aria-label":
                                    "Search warehouse locations",
                            }}

                            InputProps={{
                                startAdornment: (
                                    <InputAdornment
                                        position="start"
                                    >
                                        <SearchRounded
                                            sx={{
                                                fontSize: 19,

                                                color:
                                                    "text.secondary",
                                            }}
                                        />
                                    </InputAdornment>
                                ),

                                endAdornment:
                                    filters.locationCode
                                        ? (
                                            <InputAdornment
                                                position="end"
                                            >
                                                <IconButton
                                                    size="small"

                                                    edge="end"

                                                    aria-label="Clear search"

                                                    onClick={() =>
                                                        handleSearchChange("")
                                                    }
                                                >
                                                    <CloseRounded
                                                        fontSize="small"
                                                    />
                                                </IconButton>
                                            </InputAdornment>
                                        )
                                        : undefined,
                            }}

                            sx={{
                                "& .MuiOutlinedInput-root": {
                                    borderRadius: 2,

                                    bgcolor:
                                        "background.paper",

                                    fontSize: 12,
                                },
                            }}
                        />


                        {/* =================================
                            27. WAREHOUSE AREA FILTER
                           ================================= */}

                        <TextField
                            select

                            fullWidth

                            size="small"

                            label="Warehouse area"

                            value={
                                filters.areaCode === "" ||

                                warehouseAreas.some(
                                    ([code]) =>
                                        code === filters.areaCode
                                )
                                    ? filters.areaCode
                                    : ""
                            }

                            onChange={
                                (event) =>
                                    handleAreaChange(
                                        event.target.value
                                    )
                            }

                            sx={{
                                "& .MuiOutlinedInput-root": {
                                    borderRadius: 2,

                                    bgcolor:
                                        "background.paper",

                                    fontSize: 12,
                                },
                            }}
                        >
                            <MenuItem value="">
                                All warehouse areas
                            </MenuItem>

                            {warehouseAreas.map(
                                ([areaCode, count]) => (

                                    <MenuItem
                                        key={areaCode}

                                        value={areaCode}
                                    >
                                        {areaCode} ({count})
                                    </MenuItem>

                                )
                            )}
                        </TextField>


                        {/* =================================
                            28. OPERATIONAL STATUS FILTERS
                           ================================= */}

                        <Stack spacing={0.75}>
                            <Typography
                                variant="caption"

                                color="text.secondary"

                                fontWeight={700}
                            >
                                Location status
                            </Typography>

                            <Stack
                                direction="row"

                                spacing={0.75}

                                useFlexGap

                                flexWrap="wrap"
                            >
                                {STATUS_FILTERS.map(
                                    (item) => {

                                        const selected =
                                            filters.status ===
                                            item.value;

                                        return (
                                            <Chip
                                                key={
                                                    item.value
                                                }

                                                size="small"

                                                clickable

                                                label={
                                                    item.label
                                                }

                                                color={
                                                    selected
                                                        ? "primary"
                                                        : "default"
                                                }

                                                variant={
                                                    selected
                                                        ? "filled"
                                                        : "outlined"
                                                }

                                                aria-pressed={
                                                    selected
                                                }

                                                onClick={() =>
                                                    handleStatusChange(
                                                        item.value
                                                    )
                                                }

                                                sx={{
                                                    fontSize: 10,

                                                    fontWeight:
                                                        selected
                                                            ? 750
                                                            : 550,

                                                    borderRadius: 1.5,
                                                }}
                                            />
                                        );
                                    }
                                )}
                            </Stack>
                        </Stack>


                        {/* =================================
                            29. SORTING OPTIONS
                           ================================= */}

                        <TextField
                            select

                            fullWidth

                            size="small"

                            label="Sort locations"

                            value={
                                filters.sort
                            }

                            onChange={
                                (event) =>
                                    handleSortChange(
                                        event.target.value as SortMode
                                    )
                            }

                            sx={{
                                "& .MuiOutlinedInput-root": {
                                    borderRadius: 2,

                                    bgcolor:
                                        "background.paper",

                                    fontSize: 12,
                                },
                            }}
                        >
                            <MenuItem value="location">
                                Location code
                            </MenuItem>

                            <MenuItem value="area">
                                Warehouse area
                            </MenuItem>

                            <MenuItem value="inventory">
                                Most inventory records
                            </MenuItem>
                        </TextField>
                    </Stack>


                    <Divider />


                    {/* =====================================
                        30. LOCATION LIBRARY HEADER
                       ===================================== */}

                    <Stack spacing={0.75}>
                        <Stack
                            direction="row"

                            alignItems="center"

                            justifyContent="space-between"

                            spacing={0.75}
                        >
                            <Stack
                                direction="row"

                                alignItems="center"

                                spacing={0.75}
                            >
                                <GridViewRounded
                                    sx={{
                                        fontSize: 17,

                                        color:
                                            colors.primary,
                                    }}
                                />

                                <Typography
                                    variant="subtitle2"

                                    fontWeight={800}
                                >
                                    Map elements
                                </Typography>
                            </Stack>

                            <Chip
                                size="small"

                                label={
                                    formatNumber(
                                        filteredLocations.length
                                    )
                                }

                                sx={{
                                    height: 23,

                                    fontSize: 11,

                                    fontWeight: 800,

                                    bgcolor: alpha(
                                        colors.primary,
                                        0.12
                                    ),

                                    color:
                                        colors.primary,
                                }}
                            />
                        </Stack>

                        <Typography
                            variant="caption"

                            color="text.secondary"
                        >
                            Showing{" "}

                            {
                                formatNumber(
                                    filteredLocations.length
                                )
                            }{" "}

                            of{" "}

                            {
                                formatNumber(
                                    statistics.total
                                )
                            }{" "}

                            unplaced locations
                        </Typography>
                    </Stack>


                    {/* =====================================
                        31. DRAG-AND-DROP INSTRUCTIONS
                       ===================================== */}

                    <Box
                        sx={{
                            p: 1.25,

                            borderRadius: 2,

                            bgcolor: alpha(
                                colors.primary,
                                0.07
                            ),

                            border:
                                `1px solid ${alpha(
                                    colors.primary,
                                    0.14
                                )}`,
                        }}
                    >
                        <Stack
                            direction="row"

                            alignItems="flex-start"

                            spacing={1}
                        >
                            <MouseRounded
                                sx={{
                                    fontSize: 18,

                                    color:
                                        colors.primary,

                                    flexShrink: 0,

                                    mt: 0.2,
                                }}
                            />

                            <Typography
                                variant="caption"

                                sx={{
                                    color:
                                        colors.primary,

                                    lineHeight: 1.5,
                                }}
                            >
                                Drag a location onto the
                                warehouse canvas to place
                                it in your layout.
                            </Typography>
                        </Stack>
                    </Box>


                    {/* =====================================
                        32. DRAGGABLE LOCATION LIBRARY

                        LocationItem remains responsible
                        for the actual drag source.
                       ===================================== */}

                    {filteredLocations.length > 0 ? (

                        <Stack spacing={1}>

                            {filteredLocations.map(
                                (record) => {

                                    const {
                                        location,
                                        shelf,
                                        inventories:
                                            shelfInventories,
                                        status,
                                    } = record;

                                    const statusColor =
                                        getStatusColor(
                                            status
                                        );

                                    return (
                                        <Paper
                                            key={
                                                getLocationElementId(
                                                    location
                                                )
                                            }

                                            variant="outlined"

                                            data-location-code={
                                                location.code
                                            }

                                            data-library-status={
                                                status
                                            }

                                            sx={{
                                                p: 1,

                                                minWidth: 0,

                                                borderRadius: 2,

                                                borderColor:
                                                    alpha(
                                                        statusColor,
                                                        0.25
                                                    ),

                                                bgcolor:
                                                    "background.paper",

                                                transition:
                                                    "border-color 120ms ease, box-shadow 120ms ease",

                                                "&:hover": {
                                                    borderColor:
                                                        statusColor,

                                                    boxShadow:
                                                        `0 3px 12px ${alpha(
                                                            statusColor,
                                                            0.12
                                                        )}`,
                                                },

                                                "@media (prefers-reduced-motion: reduce)": {
                                                    transition:
                                                        "none",
                                                },
                                            }}
                                        >
                                            <Stack spacing={1}>


                                                {/* Location metadata */}

                                                <Stack
                                                    direction="row"

                                                    alignItems="center"

                                                    spacing={0.5}
                                                >
                                                    <DragIndicatorRounded
                                                        sx={{
                                                            fontSize: 17,

                                                            color:
                                                                "text.disabled",
                                                        }}
                                                    />

                                                    <Box
                                                        sx={{
                                                            flex: 1,

                                                            minWidth: 0,
                                                        }}
                                                    >
                                                        <Typography
                                                            variant="body2"

                                                            fontWeight={800}

                                                            noWrap

                                                            title={
                                                                location.code
                                                            }
                                                        >
                                                            {location.code}
                                                        </Typography>

                                                        <Typography
                                                            variant="caption"

                                                            color="text.secondary"

                                                            noWrap

                                                            sx={{
                                                                display:
                                                                    "block",

                                                                fontSize: 10,
                                                            }}
                                                        >
                                                            Area:{" "}

                                                            {
                                                                location.areaCode ||
                                                                "Unassigned"
                                                            }
                                                        </Typography>
                                                    </Box>

                                                    <Tooltip
                                                        title={
                                                            getStatusLabel(
                                                                status
                                                            )
                                                        }
                                                    >
                                                        <Box
                                                            sx={{
                                                                width: 9,

                                                                height: 9,

                                                                flexShrink: 0,

                                                                borderRadius:
                                                                    "50%",

                                                                bgcolor:
                                                                    statusColor,
                                                            }}
                                                        />
                                                    </Tooltip>
                                                </Stack>


                                                {/* Existing draggable item */}

                                                <Box
                                                    sx={{
                                                        display:
                                                            "flex",

                                                        alignItems:
                                                            "center",

                                                        justifyContent:
                                                            "center",

                                                        minWidth: 0,

                                                        overflowX:
                                                            "auto",

                                                        p: 0.5,

                                                        borderRadius: 1.5,

                                                        bgcolor:
                                                            alpha(
                                                                statusColor,
                                                                0.045
                                                            ),
                                                    }}
                                                >
                                                    <LocationItem
                                                        location={
                                                            location
                                                        }

                                                        shelf={
                                                            shelf
                                                        }

                                                        inventories={
                                                            shelfInventories
                                                        }

                                                        dropEnd={
                                                            handleDropEnd
                                                        }
                                                    />
                                                </Box>


                                                {/* Operational status */}

                                                <Stack
                                                    direction="row"

                                                    alignItems="center"

                                                    justifyContent="space-between"

                                                    spacing={0.5}

                                                    useFlexGap

                                                    flexWrap="wrap"
                                                >
                                                    <Typography
                                                        variant="caption"

                                                        fontWeight={750}

                                                        sx={{
                                                            fontSize: 10,

                                                            color:
                                                                statusColor,
                                                        }}
                                                    >
                                                        {
                                                            getStatusLabel(
                                                                status
                                                            )
                                                        }
                                                    </Typography>

                                                    {
                                                        shelfInventories.length > 0 && (

                                                        <Stack
                                                            direction="row"

                                                            alignItems="center"

                                                            spacing={0.35}
                                                        >
                                                            <Inventory2Rounded
                                                                sx={{
                                                                    fontSize: 12,

                                                                    color:
                                                                        "text.secondary",
                                                                }}
                                                            />

                                                            <Typography
                                                                variant="caption"

                                                                color="text.secondary"

                                                                sx={{
                                                                    fontSize: 10,
                                                                }}
                                                            >
                                                                {
                                                                    shelfInventories.length
                                                                } records
                                                            </Typography>
                                                        </Stack>
                                                    )}
                                                </Stack>
                                            </Stack>
                                        </Paper>
                                    );
                                }
                            )}

                        </Stack>

                    ) : (

                        /* =================================
                           33. EMPTY LOCATION LIBRARY
                           ================================= */

                        <Paper
                            variant="outlined"

                            sx={{
                                p: 2,

                                borderRadius: 2.5,

                                textAlign: "center",

                                borderStyle: "dashed",

                                bgcolor:
                                    "background.paper",
                            }}
                        >
                            <Stack
                                spacing={1.25}

                                alignItems="center"
                            >
                                {
                                    statistics.total === 0
                                        ? (
                                            <CheckCircleRounded
                                                sx={{
                                                    fontSize: 40,

                                                    color:
                                                        colors.success,
                                                }}
                                            />
                                        )
                                        : (
                                            <SearchRounded
                                                sx={{
                                                    fontSize: 40,

                                                    color:
                                                        "text.disabled",
                                                }}
                                            />
                                        )
                                }

                                <Typography
                                    variant="subtitle2"

                                    fontWeight={800}
                                >
                                    {
                                        statistics.total === 0
                                            ? "No unplaced locations"
                                            : "No matching locations"
                                    }
                                </Typography>

                                <Typography
                                    variant="caption"

                                    color="text.secondary"
                                >
                                    {
                                        statistics.total === 0
                                            ? "The location library is empty. Review your warehouse canvas and save your layout."

                                            : "Try another location code, rack, SKU, warehouse area or status."
                                    }
                                </Typography>

                                {
                                    statistics.total > 0 && (

                                    <Button
                                        size="small"

                                        variant="outlined"

                                        onClick={
                                            resetFilters
                                        }

                                        startIcon={
                                            <FilterAltOffRounded />
                                        }

                                        sx={{
                                            borderRadius: 2,

                                            textTransform:
                                                "none",

                                            fontWeight: 700,
                                        }}
                                    >
                                        Reset filters
                                    </Button>
                                )}

                                {
                                    statistics.total === 0 &&

                                    placedCount > 0 && (

                                    <Button
                                        size="small"

                                        variant="contained"

                                        disabled={
                                            saving
                                        }

                                        onClick={() =>
                                            void handleSave()
                                        }

                                        startIcon={
                                            <SaveRounded />
                                        }

                                        sx={{
                                            borderRadius: 2,

                                            textTransform:
                                                "none",

                                            fontWeight: 700,
                                        }}
                                    >
                                        Save layout
                                    </Button>
                                )}
                            </Stack>
                        </Paper>
                    )}


                    {/* =====================================
                        34. LOCATION STATUS LEGEND
                       ===================================== */}

                    <Paper
                        variant="outlined"

                        sx={{
                            p: 1.25,

                            borderRadius: 2,

                            bgcolor:
                                "background.paper",
                        }}
                    >
                        <Stack spacing={1}>
                            <Stack
                                direction="row"

                                alignItems="center"

                                spacing={0.75}
                            >
                                <LayersRounded
                                    sx={{
                                        fontSize: 16,

                                        color:
                                            colors.primary,
                                    }}
                                />

                                <Typography
                                    variant="caption"

                                    fontWeight={800}
                                >
                                    Location legend
                                </Typography>
                            </Stack>

                            {[
                                {
                                    label: "Occupied",

                                    color:
                                        colors.primary,

                                    count:
                                        statistics.occupied,

                                    icon:
                                        <Inventory2Rounded />,
                                },

                                {
                                    label: "Available",

                                    color:
                                        colors.success,

                                    count:
                                        statistics.available,

                                    icon:
                                        <CheckCircleRounded />,
                                },

                                {
                                    label: "Rack exception",

                                    color:
                                        colors.error,

                                    count:
                                        statistics.exceptions,

                                    icon:
                                        <WarningAmberRounded />,
                                },

                                {
                                    label: "Disabled",

                                    color:
                                        colors.neutral,

                                    count:
                                        statistics.disabled,

                                    icon:
                                        <BlockRounded />,
                                },

                            ].map((item) => (

                                <Stack
                                    key={item.label}

                                    direction="row"

                                    alignItems="center"

                                    spacing={0.75}
                                >
                                    <Box
                                        sx={{
                                            color:
                                                item.color,

                                            display: "flex",

                                            "& svg": {
                                                fontSize: 15,
                                            },
                                        }}
                                    >
                                        {item.icon}
                                    </Box>

                                    <Typography
                                        variant="caption"

                                        color="text.secondary"

                                        sx={{
                                            flex: 1,

                                            fontSize: 11,
                                        }}
                                    >
                                        {item.label}
                                    </Typography>

                                    <Typography
                                        variant="caption"

                                        fontWeight={750}

                                        sx={{
                                            color:
                                                item.color,
                                        }}
                                    >
                                        {
                                            formatNumber(
                                                item.count
                                            )
                                        }
                                    </Typography>
                                </Stack>

                            ))}
                        </Stack>
                    </Paper>


                    {/* =====================================
                        35. WAREHOUSE DATA INFORMATION
                       ===================================== */}

                    <Stack
                        direction="row"

                        alignItems="flex-start"

                        spacing={0.75}

                        sx={{
                            px: 0.25,
                        }}
                    >
                        <InfoOutlined
                            sx={{
                                fontSize: 15,

                                color:
                                    "text.secondary",

                                flexShrink: 0,
                            }}
                        />

                        <Typography
                            variant="caption"

                            color="text.secondary"

                            sx={{
                                fontSize: 10,

                                lineHeight: 1.5,
                            }}
                        >
                            Library statistics represent
                            unplaced warehouse locations,
                            not the entire warehouse.
                        </Typography>
                    </Stack>

                </Stack>
            </Box>


            {/* =============================================
                36. FIXED SIDEBAR FOOTER
               ============================================= */}

            <Box
                sx={{
                    flexShrink: 0,

                    px: 1.5,

                    py: 1.25,

                    bgcolor:
                        "background.paper",

                    borderTop:
                        `1px solid ${theme.palette.divider}`,
                }}
            >
                <Stack spacing={0.75}>
                    <Stack
                        direction="row"

                        alignItems="center"

                        spacing={0.75}
                    >
                        <LocationOnRounded
                            sx={{
                                fontSize: 16,

                                color:
                                    colors.primary,
                            }}
                        />

                        <Typography
                            variant="caption"

                            fontWeight={750}

                            sx={{
                                flex: 1,
                            }}
                        >
                            {
                                formatNumber(
                                    statistics.total
                                )
                            }{" "}

                            locations remaining
                        </Typography>
                    </Stack>

                    <Stack
                        direction="row"

                        alignItems="center"

                        spacing={0.75}
                    >
                        <Inventory2Rounded
                            sx={{
                                fontSize: 14,

                                color:
                                    "text.secondary",
                            }}
                        />

                        <Typography
                            variant="caption"

                            color="text.secondary"

                            sx={{
                                fontSize: 10,
                            }}
                        >
                            {
                                formatNumber(
                                    statistics.inventoryRecords
                                )
                            }{" "}

                            associated inventory records
                        </Typography>
                    </Stack>
                </Stack>
            </Box>

        </Box>
    );
}