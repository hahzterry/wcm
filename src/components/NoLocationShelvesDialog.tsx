import {
    useMemo,
    useRef,
    useState,
    useCallback,
    type ReactNode,
} from "react";

import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    InputAdornment,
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
    Inventory2Rounded,
    WarningAmberRounded,
    CheckCircleRounded,
    BlockRounded,
    SearchRounded,
    EditRounded,
    DownloadRounded,
    RefreshRounded,
    LocationOffRounded,
    InfoOutlined,
    FilterListRounded,
    CategoryRounded,
    AssignmentRounded,
} from "@mui/icons-material";

import {
    DataGrid,
    GridActionsCellItem,
    type GridColDef,
} from "@mui/x-data-grid";

import {
    useAtomValue,
    useStore,
} from "jotai";

import { enqueueSnackbar } from "notistack";

import type {
    DialogProps,
    OpenDialogOptions,
} from "../types/dialog";

import {
    DraggableDialogPaperComponent,
} from "./DraggableDialogPaperComponent";

import {
    inventoriesAtom,
    shelvesAtom,
    transportTasksAtom,
} from "../store";

import type {
    NoLocationShelfMapElementModel,
    ShelfMapElementModel,
} from "../types/shelf";

import { dialogSlotProps } from "./props";

import { DialogCloseButton } from "./DialogCloseButton";

import { useDialog } from "../hooks/useDialog";

import { ShelfEditionDialog } from "./ShelfEditionDialog";


/* =========================================================
   WCM INTELLIGENCE
   Rack Exception Control Center

   Unassigned rack monitoring
   Inventory exception visibility
   Rack assignment management
   Operational reporting
   ========================================================= */


/* =========================================================
   1. COMPONENT TYPES
   ========================================================= */

type Props = DialogProps<
    OpenDialogOptions<void>,
    void
>;

type RackFilter =
    | "all"
    | "inventory"
    | "empty"
    | "enabled"
    | "disabled";

type ExceptionPriority =
    | "high"
    | "review"
    | "normal";

interface RackExceptionRow
    extends NoLocationShelfMapElementModel {

    inventoryCount: number;

    totalQuantity: number;

    invalidQuantityCount: number;

    materialCount: number;

    priority: ExceptionPriority;
}

interface InventorySummary {
    inventoryCount: number;

    totalQuantity: number;

    invalidQuantityCount: number;

    materials: Set<string>;
}

interface RackStatistics {
    total: number;

    withInventory: number;

    empty: number;

    enabled: number;

    disabled: number;

    inventoryRecords: number;

    totalQuantity: number;

    invalidQuantityCount: number;

    highPriority: number;
}

interface PriorityConfig {
    label: string;

    color: string;

    description: string;
}

interface MetricCardProps {
    label: string;

    value: number;

    color: string;

    icon: ReactNode;

    selected?: boolean;

    disabled?: boolean;

    onClick: () => void;
}


/* =========================================================
   2. CONFIGURATION
   ========================================================= */

const numberFormatter = new Intl.NumberFormat(
    "en-US",
    {
        maximumFractionDigits: 3,
    }
);

const RACK_FILTERS: {
    value: RackFilter;
    label: string;
}[] = [
    {
        value: "all",
        label: "All racks",
    },
    {
        value: "inventory",
        label: "With inventory",
    },
    {
        value: "empty",
        label: "Empty racks",
    },
    {
        value: "enabled",
        label: "Enabled",
    },
    {
        value: "disabled",
        label: "Disabled",
    },
];


/* =========================================================
   3. DISPLAY UTILITIES
   ========================================================= */

function formatNumber(value: number): string {
    return numberFormatter.format(value);
}

function displayValue(
    value: unknown,
    fallback = "Not assigned"
): string {
    if (
        value === null ||
        value === undefined ||
        String(value).trim() === ""
    ) {
        return fallback;
    }

    return String(value);
}

function normalizeQuantity(
    value: unknown
): number | null {
    if (
        value === null ||
        value === undefined ||
        (
            typeof value === "string" &&
            value.trim() === ""
        )
    ) {
        return null;
    }

    if (
        typeof value !== "number" &&
        typeof value !== "string"
    ) {
        return null;
    }

    const quantity = Number(value);

    return Number.isFinite(quantity)
        ? quantity
        : null;
}


/* =========================================================
   4. EXCEPTION PRIORITY

   These are display priorities derived from existing
   warehouse data, not official WMS severity codes.
   ========================================================= */

function getPriority(
    enabled: boolean,
    hasInventory: boolean
): ExceptionPriority {
    if (hasInventory) {
        return "high";
    }

    if (!enabled) {
        return "review";
    }

    return "normal";
}

function getPriorityConfig(
    priority: ExceptionPriority,
    darkMode: boolean
): PriorityConfig {
    switch (priority) {
        case "high":
            return {
                label: "High",
                color: darkMode
                    ? "#F87171"
                    : "#DC2626",
                description:
                    "This unassigned rack contains inventory.",
            };

        case "review":
            return {
                label: "Review",
                color: darkMode
                    ? "#FBBF24"
                    : "#B45309",
                description:
                    "This unassigned rack is disabled.",
            };

        default:
            return {
                label: "Normal",
                color: darkMode
                    ? "#34D399"
                    : "#059669",
                description:
                    "This enabled rack has no inventory or assigned location.",
            };
    }
}


/* =========================================================
   5. RACK FILTERING
   ========================================================= */

function matchesFilter(
    rack: RackExceptionRow,
    filter: RackFilter
): boolean {
    switch (filter) {
        case "inventory":
            return rack.hasInventory;

        case "empty":
            return !rack.hasInventory;

        case "enabled":
            return rack.enabled;

        case "disabled":
            return !rack.enabled;

        default:
            return true;
    }
}

function matchesSearch(
    rack: RackExceptionRow,
    query: string
): boolean {
    const terms = query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean);

    if (terms.length === 0) {
        return true;
    }

    const searchableText = [
        rack.code,
        rack.model,
        rack.enabled
            ? "enabled"
            : "disabled",
        rack.hasInventory
            ? "with inventory"
            : "empty",
        rack.priority,
    ]
        .filter(
            (value) =>
                value !== null &&
                value !== undefined
        )
        .map(String)
        .join(" ")
        .toLowerCase();

    return terms.every(
        (term) => searchableText.includes(term)
    );
}


/* =========================================================
   6. OPERATIONAL STATISTICS
   ========================================================= */

function calculateStatistics(
    racks: RackExceptionRow[]
): RackStatistics {
    const result: RackStatistics = {
        total: racks.length,
        withInventory: 0,
        empty: 0,
        enabled: 0,
        disabled: 0,
        inventoryRecords: 0,
        totalQuantity: 0,
        invalidQuantityCount: 0,
        highPriority: 0,
    };

    for (const rack of racks) {
        if (rack.hasInventory) {
            result.withInventory++;
        } else {
            result.empty++;
        }

        if (rack.enabled) {
            result.enabled++;
        } else {
            result.disabled++;
        }

        if (rack.priority === "high") {
            result.highPriority++;
        }

        result.inventoryRecords +=
            rack.inventoryCount;

        result.totalQuantity +=
            rack.totalQuantity;

        result.invalidQuantityCount +=
            rack.invalidQuantityCount;
    }

    return result;
}


/* =========================================================
   7. CSV EXPORT
   ========================================================= */

function escapeCSV(value: unknown): string {
    let text = displayValue(value, "");

    // Reduce spreadsheet formula injection risk.

    if (
        /^[\t\r\n]/.test(text) ||
        /^\s*[=+\-@]/.test(text)
    ) {
        text = `'${text}`;
    }

    return `"${text.replace(/"/g, '""')}"`;
}

function exportRackExceptions(
    racks: RackExceptionRow[]
): void {
    const headers = [
        "Rack Code",
        "Rack Model",
        "Location",
        "Enabled",
        "Has Inventory",
        "Inventory Records",
        "Total Recorded Quantity",
        "Invalid Quantity Records",
        "Unique Materials",
        "Review Priority",
    ];

    const rows = racks.map((rack) =>
        [
            rack.code,
            rack.model,
            "Unassigned",
            rack.enabled ? "Yes" : "No",
            rack.hasInventory ? "Yes" : "No",
            rack.inventoryCount,
            rack.totalQuantity,
            rack.invalidQuantityCount,
            rack.materialCount,
            getPriorityConfig(
                rack.priority,
                false
            ).label,
        ]
            .map(escapeCSV)
            .join(",")
    );

    const csv = [
        headers.map(escapeCSV).join(","),
        ...rows,
    ].join("\r\n");

    const blob = new Blob(
        ["\uFEFF", csv],
        {
            type: "text/csv;charset=utf-8;",
        }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    const date = new Date()
        .toISOString()
        .slice(0, 10);

    link.href = url;

    link.download =
        `wcm-rack-exceptions-${date}.csv`;

    try {
        document.body.appendChild(link);

        link.click();
    } finally {
        link.remove();

        window.setTimeout(
            () => URL.revokeObjectURL(url),
            1000
        );
    }
}


/* =========================================================
   8. REUSABLE KPI CARD
   ========================================================= */

function MetricCard({
    label,
    value,
    color,
    icon,
    selected = false,
    disabled = false,
    onClick,
}: MetricCardProps) {
    const theme = useTheme();

    return (
        <Paper
            component="button"
            type="button"
            elevation={0}
            variant="outlined"
            disabled={disabled}
            aria-pressed={selected}
            onClick={onClick}
            sx={{
                p: 1.75,
                width: "100%",
                minWidth: 0,
                textAlign: "left",
                fontFamily: "inherit",
                borderRadius: 2.5,

                cursor: disabled
                    ? "default"
                    : "pointer",

                opacity: disabled ? 0.65 : 1,

                bgcolor: alpha(
                    color,
                    selected ? 0.13 : 0.05
                ),

                borderColor: selected
                    ? color
                    : alpha(color, 0.25),

                transition:
                    "background-color 150ms ease, border-color 150ms ease",

                "&:hover:not(:disabled)": {
                    bgcolor: alpha(color, 0.12),
                    borderColor: color,
                },

                "&:focus-visible": {
                    outline:
                        `2px solid ${theme.palette.primary.main}`,
                    outlineOffset: 2,
                },

                "@media (prefers-reduced-motion: reduce)": {
                    transition: "none",
                },
            }}
        >
            <Stack spacing={1}>
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.75}
                >
                    <Box
                        sx={{
                            display: "flex",
                            color,

                            "& svg": {
                                fontSize: 20,
                            },
                        }}
                    >
                        {icon}
                    </Box>

                    <Typography
                        variant="caption"
                        fontWeight={750}
                        sx={{
                            color,
                            lineHeight: 1.3,
                        }}
                    >
                        {label}
                    </Typography>
                </Stack>

                <Typography
                    variant="h4"
                    fontWeight={850}
                    sx={{
                        color,
                        lineHeight: 1.15,
                        fontVariantNumeric:
                            "tabular-nums",
                    }}
                >
                    {formatNumber(value)}
                </Typography>
            </Stack>
        </Paper>
    );
}


/* =========================================================
   9. ENABLED STATUS CHIP
   ========================================================= */

function EnabledStatusChip({
    enabled,
}: {
    enabled: boolean;
}) {
    return (
        <Chip
            size="small"
            variant="outlined"
            color={enabled ? "success" : "warning"}
            icon={
                enabled
                    ? <CheckCircleRounded />
                    : <BlockRounded />
            }
            label={
                enabled
                    ? "Enabled"
                    : "Disabled"
            }
            sx={{
                fontWeight: 700,

                "& .MuiChip-icon": {
                    fontSize: 15,
                },
            }}
        />
    );
}


/* =========================================================
   10. INVENTORY STATUS CHIP
   ========================================================= */

function InventoryStatusChip({
    hasInventory,
}: {
    hasInventory: boolean;
}) {
    return (
        <Chip
            size="small"
            variant="outlined"
            color={
                hasInventory
                    ? "error"
                    : "success"
            }
            icon={
                hasInventory
                    ? <Inventory2Rounded />
                    : <CheckCircleRounded />
            }
            label={
                hasInventory
                    ? "Assigned"
                    : "Empty"
            }
            sx={{
                fontWeight: 700,

                "& .MuiChip-icon": {
                    fontSize: 15,
                },
            }}
        />
    );
}


/* =========================================================
   11. PRIORITY CHIP
   ========================================================= */

function PriorityChip({
    priority,
}: {
    priority: ExceptionPriority;
}) {
    const theme = useTheme();

    const config = getPriorityConfig(
        priority,
        theme.palette.mode === "dark"
    );

    return (
        <Tooltip title={config.description}>
            <Chip
                size="small"
                label={config.label}
                sx={{
                    fontWeight: 750,
                    color: config.color,
                    bgcolor: alpha(
                        config.color,
                        0.1
                    ),
                    border:
                        `1px solid ${alpha(
                            config.color,
                            0.25
                        )}`,
                }}
            />
        </Tooltip>
    );
}


/* =========================================================
   12. SUMMARY ITEM
   ========================================================= */

function SummaryItem({
    label,
    value,
    icon,
}: {
    label: string;
    value: number;
    icon: ReactNode;
}) {
    return (
        <Stack
            direction="row"
            alignItems="center"
            spacing={1.25}
            sx={{
                minWidth: 0,
            }}
        >
            <Box
                sx={{
                    width: 36,
                    height: 36,
                    flexShrink: 0,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: 2,
                    bgcolor: "action.hover",
                    color: "primary.main",

                    "& svg": {
                        fontSize: 19,
                    },
                }}
            >
                {icon}
            </Box>

            <Box sx={{ minWidth: 0 }}>
                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    {label}
                </Typography>

                <Typography
                    variant="h6"
                    fontWeight={800}
                    sx={{
                        lineHeight: 1.25,
                        fontVariantNumeric:
                            "tabular-nums",
                        overflowWrap: "anywhere",
                    }}
                >
                    {formatNumber(value)}
                </Typography>
            </Box>
        </Stack>
    );
}


/* =========================================================
   13. EMPTY STATE
   ========================================================= */

function EmptyRackState({
    filtered,
}: {
    filtered: boolean;
}) {
    return (
        <Stack
            alignItems="center"
            justifyContent="center"
            spacing={1.25}
            sx={{
                width: "100%",
                height: "100%",
                p: 3,
                textAlign: "center",
            }}
        >
            {filtered ? (
                <SearchRounded
                    color="action"
                    sx={{ fontSize: 44 }}
                />
            ) : (
                <CheckCircleRounded
                    color="success"
                    sx={{ fontSize: 44 }}
                />
            )}

            <Typography
                variant="subtitle1"
                fontWeight={800}
            >
                {filtered
                    ? "No matching racks"
                    : "No unassigned rack exceptions"}
            </Typography>

            <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                    maxWidth: 320,
                }}
            >
                {filtered
                    ? "Try another search term or reset your filters."
                    : "No racks currently meet the unassigned-rack exception criteria."}
            </Typography>
        </Stack>
    );
}


/* =========================================================
   14. DIALOG LIFECYCLE

   Mount the stateful content only when open.

   This automatically resets search and filter state
   without using synchronous setState inside effects.
   ========================================================= */

export function NoLocationShelvesDialog(
    props: Props
) {
    if (!props.open) {
        return null;
    }

    return (
        <NoLocationShelvesDialogContent
            {...props}
        />
    );
}


/* =========================================================
   15. MAIN DIALOG CONTENT
   ========================================================= */

function NoLocationShelvesDialogContent(
    props: Props
) {
    const {
        open,
        onClose,
    } = props;

    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const dialog = useDialog();

    const store = useStore();


    /* =====================================================
       16. EXISTING WAREHOUSE STORE
       ===================================================== */

    const shelves =
        useAtomValue(shelvesAtom);

    const tasks =
        useAtomValue(transportTasksAtom);

    const inventories =
        useAtomValue(inventoriesAtom);


    /* =====================================================
       17. LOCAL INTERFACE STATE
       ===================================================== */

    const [
        searchQuery,
        setSearchQuery,
    ] = useState("");

    const [
        rackFilter,
        setRackFilter,
    ] = useState<RackFilter>("all");

    const [
        editingRackCode,
        setEditingRackCode,
    ] = useState<string | null>(null);

    const [
        paginationModel,
        setPaginationModel,
    ] = useState({
        page: 0,
        pageSize: 25,
    });

    const actionLock = useRef(false);

    const busy = editingRackCode !== null;


    /* =====================================================
       18. TRANSPORT TASK INDEX

       Preserve the original rule:
       racks associated with transport tasks are excluded.
       ===================================================== */

    const taskShelfCodes = useMemo(() => {
        const result = new Set<string>();

        for (const task of tasks) {
            if (
                task.shelfCode !== null &&
                task.shelfCode !== undefined
            ) {
                result.add(
                    String(task.shelfCode)
                );
            }
        }

        return result;
    }, [tasks]);


    /* =====================================================
       19. INVENTORY INDEX

       Build the inventory lookup once instead of
       scanning all inventory for every rack.
       ===================================================== */

    const inventoryByShelf = useMemo(() => {
        const result = new Map<
            string,
            InventorySummary
        >();

        for (const inventory of inventories) {
            if (
                inventory.shelfCode === null ||
                inventory.shelfCode === undefined
            ) {
                continue;
            }

            const shelfCode = String(
                inventory.shelfCode
            );

            let summary = result.get(
                shelfCode
            );

            if (!summary) {
                summary = {
                    inventoryCount: 0,
                    totalQuantity: 0,
                    invalidQuantityCount: 0,
                    materials: new Set<string>(),
                };

                result.set(
                    shelfCode,
                    summary
                );
            }

            summary.inventoryCount++;

            const quantity = normalizeQuantity(
                inventory.qty
            );

            if (quantity === null) {
                summary.invalidQuantityCount++;
            } else {
                summary.totalQuantity += quantity;
            }

            if (
                inventory.materialCode !== null &&
                inventory.materialCode !== undefined &&
                String(
                    inventory.materialCode
                ).trim() !== ""
            ) {
                summary.materials.add(
                    String(inventory.materialCode)
                );
            }
        }

        return result;
    }, [inventories]);


    /* =====================================================
       20. BUILD RACK EXCEPTION RECORDS
       ===================================================== */

    const exceptionRacks = useMemo(() => {
        const result: RackExceptionRow[] = [];

        for (const shelf of shelves) {
            // Exclude racks that already have a location.

            if (shelf.locationCode) {
                continue;
            }

            // Exclude racks associated with transport tasks.

            if (
                taskShelfCodes.has(
                    String(shelf.code)
                )
            ) {
                continue;
            }

            const inventorySummary =
                inventoryByShelf.get(
                    String(shelf.code)
                );

            const inventoryCount =
                inventorySummary?.inventoryCount ?? 0;

            const hasInventory =
                inventoryCount > 0;

            result.push({
                code: shelf.code,

                model: shelf.model,

                enabled: shelf.enabled,

                locationCode: null,

                hasInventory,

                inventoryCount,

                totalQuantity:
                    inventorySummary?.totalQuantity ?? 0,

                invalidQuantityCount:
                    inventorySummary?.invalidQuantityCount ?? 0,

                materialCount:
                    inventorySummary?.materials.size ?? 0,

                priority: getPriority(
                    shelf.enabled,
                    hasInventory
                ),
            });
        }

        const priorityOrder: Record<
            ExceptionPriority,
            number
        > = {
            high: 0,
            review: 1,
            normal: 2,
        };

        return result.sort(
            (first, second) => {
                const difference =
                    priorityOrder[first.priority] -
                    priorityOrder[second.priority];

                if (difference !== 0) {
                    return difference;
                }

                return String(
                    first.code
                ).localeCompare(
                    String(second.code),
                    "en",
                    {
                        numeric: true,
                        sensitivity: "base",
                    }
                );
            }
        );
    }, [
        shelves,
        taskShelfCodes,
        inventoryByShelf,
    ]);


    /* =====================================================
       21. OPERATIONAL STATISTICS
       ===================================================== */

    const statistics = useMemo(
        () => calculateStatistics(exceptionRacks),
        [exceptionRacks]
    );


    /* =====================================================
       22. SEARCH AND FILTER RESULTS
       ===================================================== */

    const filteredRacks = useMemo(() => {
        return exceptionRacks.filter(
            (rack) =>
                matchesFilter(
                    rack,
                    rackFilter
                ) &&
                matchesSearch(
                    rack,
                    searchQuery
                )
        );
    }, [
        exceptionRacks,
        rackFilter,
        searchQuery,
    ]);

    const hasFilters =
        rackFilter !== "all" ||
        searchQuery.trim() !== "";


    /* =====================================================
       23. DERIVED PAGINATION

       Clamp the page when the store changes.
       No state-reset effect is necessary.
       ===================================================== */

    const maximumPage = Math.max(
        0,
        Math.ceil(
            filteredRacks.length /
            paginationModel.pageSize
        ) - 1
    );

    const currentPaginationModel = {
        page: Math.min(
            paginationModel.page,
            maximumPage
        ),

        pageSize:
            paginationModel.pageSize,
    };


    /* =====================================================
       24. SEARCH AND FILTER HANDLERS
       ===================================================== */

    const handleSearchChange = (
        value: string
    ) => {
        setSearchQuery(value);

        setPaginationModel(
            (previous) => ({
                ...previous,
                page: 0,
            })
        );
    };

    const handleFilterChange = (
        value: RackFilter
    ) => {
        setRackFilter(value);

        setPaginationModel(
            (previous) => ({
                ...previous,
                page: 0,
            })
        );
    };

    const handleResetFilters = () => {
        setSearchQuery("");

        setRackFilter("all");

        setPaginationModel(
            (previous) => ({
                ...previous,
                page: 0,
            })
        );
    };


    /* =====================================================
       25. EDIT OR ASSIGN RACK

       Read the latest warehouse store before opening
       the existing rack edition dialog.
       ===================================================== */

    const handleEditRack = useCallback(
        async (
            rack: RackExceptionRow
        ) => {
            if (actionLock.current) {
                return;
            }

            actionLock.current = true;

            setEditingRackCode(
                String(rack.code)
            );

            try {
                const currentShelf:
                    ShelfMapElementModel | undefined =
                    store
                        .get(shelvesAtom)
                        .find(
                            (item) =>
                                item.code === rack.code
                        );

                if (!currentShelf) {
                    enqueueSnackbar(
                        "This rack is no longer available.",
                        {
                            variant: "warning",
                        }
                    );

                    return;
                }

                if (currentShelf.locationCode) {
                    enqueueSnackbar(
                        "This rack already has an assigned location.",
                        {
                            variant: "info",
                        }
                    );

                    return;
                }

                const hasTransportTask = store
                    .get(transportTasksAtom)
                    .some(
                        (task) =>
                            task.shelfCode ===
                            currentShelf.code
                    );

                if (hasTransportTask) {
                    enqueueSnackbar(
                        "This rack is associated with a transport task. Review the task before changing its assignment.",
                        {
                            variant: "warning",
                        }
                    );

                    return;
                }

                // Preserve the existing dialog contract.

                await dialog.open(
                    ShelfEditionDialog,
                    {
                        shelf: currentShelf,
                    }
                );

            } catch (error) {
                console.error(
                    "[WCM Intelligence] Unable to edit rack.",
                    error
                );

                enqueueSnackbar(
                    "Unable to open the rack editor.",
                    {
                        variant: "error",
                    }
                );

            } finally {
                actionLock.current = false;

                setEditingRackCode(null);
            }
        },
        [
            dialog,
            store,
        ]
    );


    /* =====================================================
       26. EXPORT FILTERED RACKS
       ===================================================== */

    const handleExport = () => {
        if (filteredRacks.length === 0) {
            enqueueSnackbar(
                "There are no rack exceptions to export.",
                {
                    variant: "info",
                }
            );

            return;
        }

        try {
            exportRackExceptions(
                filteredRacks
            );

            enqueueSnackbar(
                `CSV export requested for ${formatNumber(
                    filteredRacks.length
                )} racks.`,
                {
                    variant: "success",
                }
            );

        } catch (error) {
            console.error(
                "[WCM Intelligence] Rack export failed.",
                error
            );

            enqueueSnackbar(
                "Unable to export rack exceptions.",
                {
                    variant: "error",
                }
            );
        }
    };


    /* =====================================================
       27. CLOSE DIALOG
       ===================================================== */
    const handleClose = async (): Promise<void> => {
    if (actionLock.current) {
        return;
    }

    await onClose();
    };
    /* =====================================================
       28. DATA GRID COLUMNS
       ===================================================== */

    const columns = useMemo<
        GridColDef<RackExceptionRow>[]
    >(
        () => [
            {
                field: "code",

                headerName: "Rack code",

                minWidth: 135,

                flex: 1,

                renderCell: (params) => (
                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={0.75}
                        sx={{
                            height: "100%",
                            minWidth: 0,
                        }}
                    >
                        <WarehouseRounded
                            sx={{
                                fontSize: 17,
                                color: "primary.main",
                            }}
                        />

                        <Typography
                            variant="body2"
                            fontWeight={800}
                            noWrap
                        >
                            {params.row.code}
                        </Typography>
                    </Stack>
                ),
            },

            {
                field: "model",

                headerName: "Rack model",

                minWidth: 110,

                flex: 0.8,

                renderCell: (params) => (
                    <Typography
                        variant="body2"
                        noWrap
                        sx={{
                            lineHeight: "inherit",
                        }}
                    >
                        {displayValue(
                            params.row.model
                        )}
                    </Typography>
                ),
            },

            {
                field: "priority",

                headerName: "Priority",

                width: 105,

                sortable: false,

                renderCell: (params) => (
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            height: "100%",
                        }}
                    >
                        <PriorityChip
                            priority={
                                params.row.priority
                            }
                        />
                    </Box>
                ),
            },

            {
                field: "enabled",

                headerName: "Status",

                width: 120,

                type: "boolean",

                renderCell: (params) => (
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            height: "100%",
                        }}
                    >
                        <EnabledStatusChip
                            enabled={
                                params.row.enabled
                            }
                        />
                    </Box>
                ),
            },

            {
                field: "hasInventory",

                headerName: "Inventory",

                width: 120,

                type: "boolean",

                renderCell: (params) => (
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            height: "100%",
                        }}
                    >
                        <InventoryStatusChip
                            hasInventory={
                                params.row.hasInventory
                            }
                        />
                    </Box>
                ),
            },

            {
                field: "inventoryCount",

                headerName: "Records",

                type: "number",

                width: 90,

                align: "center",

                headerAlign: "center",

                renderCell: (params) => (
                    <Typography
                        variant="body2"
                        fontWeight={700}
                        sx={{
                            lineHeight: "inherit",
                            fontVariantNumeric:
                                "tabular-nums",
                        }}
                    >
                        {formatNumber(
                            params.row.inventoryCount
                        )}
                    </Typography>
                ),
            },

            {
                field: "totalQuantity",

                headerName: "Quantity",

                description:
                    "Sum of recorded inventory quantities without unit conversion.",

                type: "number",

                width: 110,

                align: "right",

                headerAlign: "right",

                renderCell: (params) => (
                    <Tooltip
                        title={
                            params.row.invalidQuantityCount > 0
                                ? `${params.row.invalidQuantityCount} inventory record(s) have invalid quantities.`
                                : "Total recorded quantity"
                        }
                    >
                        <Typography
                            variant="body2"
                            fontWeight={800}
                            color={
                                params.row.invalidQuantityCount > 0
                                    ? "warning.main"
                                    : "text.primary"
                            }
                            sx={{
                                lineHeight: "inherit",
                                fontVariantNumeric:
                                    "tabular-nums",
                            }}
                        >
                            {formatNumber(
                                params.row.totalQuantity
                            )}
                        </Typography>
                    </Tooltip>
                ),
            },

            {
                field: "materialCount",

                headerName: "Materials",

                type: "number",

                width: 95,

                align: "center",

                headerAlign: "center",
            },

            {
                field: "actions",

                headerName: "Actions",

                type: "actions",

                width: 85,

                sortable: false,

                filterable: false,

                getActions: (params) => [
                    <GridActionsCellItem
                        key="edit"
                        icon={
                            editingRackCode ===
                            String(params.row.code)
                                ? (
                                    <CircularProgress
                                        size={18}
                                    />
                                )
                                : (
                                    <EditRounded />
                                )
                        }
                        label="Edit or assign rack"
                        disabled={busy}
                        onClick={() => {
                            void handleEditRack(
                                params.row
                            );
                        }}
                    />,
                ],
            },
        ],
        [
            busy,
            editingRackCode,
            handleEditRack,
        ]
    );


    /* =====================================================
       29. THEME COLORS
       ===================================================== */

    const colors = {
        total: darkMode
            ? "#60A5FA"
            : "#2563EB",

        inventory: darkMode
            ? "#F87171"
            : "#DC2626",

        empty: darkMode
            ? "#34D399"
            : "#059669",

        disabled: darkMode
            ? "#FBBF24"
            : "#B45309",
    };


    /* =====================================================
       30. METRIC CONFIGURATION
       ===================================================== */

    const metrics: {
        label: string;
        value: number;
        color: string;
        icon: ReactNode;
        filter: RackFilter;
    }[] = [
        {
            label: "Unassigned racks",

            value: statistics.total,

            color: colors.total,

            icon: <WarehouseRounded />,

            filter: "all",
        },

        {
            label: "With inventory",

            value: statistics.withInventory,

            color: colors.inventory,

            icon: <Inventory2Rounded />,

            filter: "inventory",
        },

        {
            label: "Empty racks",

            value: statistics.empty,

            color: colors.empty,

            icon: <CheckCircleRounded />,

            filter: "empty",
        },

        {
            label: "Disabled racks",

            value: statistics.disabled,

            color: colors.disabled,

            icon: <BlockRounded />,

            filter: "disabled",
        },
    ];


    /* =====================================================
       31. MAIN INTERFACE
       ===================================================== */

    return (
        <Dialog
            maxWidth="lg"
            fullWidth
            open={open}
            PaperComponent={
                DraggableDialogPaperComponent
            }
            hideBackdrop
            disableEscapeKeyDown
            disableEnforceFocus
            slotProps={dialogSlotProps}
        >

            {/* =============================================
                CONTROL CENTER HEADER
               ============================================= */}

            <DialogTitle
                sx={{
                    cursor: "move",
                    pr: 6,
                    pb: 2,
                    borderBottom: "1px solid",
                    borderColor: "divider",

                    background: darkMode
                        ? "linear-gradient(135deg, #111C30, #172554)"
                        : "linear-gradient(135deg, #FFFFFF, #EFF6FF)",
                }}
            >
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1.5}
                >
                    <Box
                        sx={{
                            width: 48,
                            height: 48,
                            flexShrink: 0,
                            display: "grid",
                            placeItems: "center",
                            borderRadius: 2.5,
                            bgcolor: alpha(
                                colors.total,
                                0.12
                            ),
                            color: colors.total,
                        }}
                    >
                        <WarehouseRounded
                            sx={{
                                fontSize: 28,
                            }}
                        />
                    </Box>

                    <Box
                        sx={{
                            flex: 1,
                            minWidth: 0,
                        }}
                    >
                        <Typography
                            variant="caption"
                            color="primary.main"
                            fontWeight={800}
                            sx={{
                                letterSpacing: 1.1,
                            }}
                        >
                            WCM INTELLIGENCE
                        </Typography>

                        <Typography
                            component="div"
                            variant="h6"
                            fontWeight={850}
                            sx={{
                                lineHeight: 1.3,
                            }}
                        >
                            Rack Exception Control Center
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Unassigned racks and inventory visibility
                        </Typography>
                    </Box>
                </Stack>
            </DialogTitle>

            {!busy && (
                <DialogCloseButton
                    close={handleClose}
                />
            )}


            {/* =============================================
                CONTROL CENTER CONTENT
               ============================================= */}

            <DialogContent
                dividers
                sx={{
                    p: {
                        xs: 1.5,
                        sm: 2.5,
                    },

                    bgcolor: darkMode
                        ? "#0B1220"
                        : "#F8FAFC",
                }}
            >
                <Stack spacing={2.25}>

                    {/* Operational overview */}

                    <Box>
                        <Typography
                            variant="subtitle1"
                            fontWeight={800}
                        >
                            Rack exception overview
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Racks without assigned locations,
                            excluding racks associated with
                            transport tasks.
                        </Typography>
                    </Box>


                    {/* KPI cards */}

                    <Box
                        sx={{
                            display: "grid",

                            gridTemplateColumns: {
                                xs:
                                    "repeat(2, minmax(0, 1fr))",

                                md:
                                    "repeat(4, minmax(0, 1fr))",
                            },

                            gap: 1.25,
                        }}
                    >
                        {metrics.map(
                            (metric) => (
                                <MetricCard
                                    key={metric.filter}

                                    label={metric.label}

                                    value={metric.value}

                                    color={metric.color}

                                    icon={metric.icon}

                                    disabled={busy}

                                    selected={
                                        rackFilter ===
                                        metric.filter
                                    }

                                    onClick={() =>
                                        handleFilterChange(
                                            metric.filter
                                        )
                                    }
                                />
                            )
                        )}
                    </Box>


                    {/* Inventory exception alert */}

                    {statistics.withInventory > 0 && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                            sx={{
                                borderRadius: 2,
                            }}
                        >
                            <Typography
                                variant="body2"
                                fontWeight={800}
                            >
                                {formatNumber(
                                    statistics.withInventory
                                )} unassigned rack(s)
                                contain inventory.
                            </Typography>

                            <Typography
                                variant="caption"
                            >
                                Review their physical
                                locations and inventory
                                assignments before
                                initiating warehouse
                                movements.
                            </Typography>
                        </Alert>
                    )}


                    {/* Invalid quantity alert */}

                    {statistics.invalidQuantityCount > 0 && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                            sx={{
                                borderRadius: 2,
                            }}
                        >
                            {formatNumber(
                                statistics.invalidQuantityCount
                            )} inventory record(s) contain
                            missing or invalid quantities.
                            These values are excluded
                            from quantity totals.
                        </Alert>
                    )}


                    {/* No exceptions */}

                    {statistics.total === 0 && (
                        <Alert
                            severity="success"
                            variant="outlined"
                            sx={{
                                borderRadius: 2,
                            }}
                        >
                            No racks currently meet
                            the unassigned-rack
                            exception criteria.
                        </Alert>
                    )}


                    {/* =====================================
                        INVENTORY EXPOSURE SUMMARY
                       ===================================== */}

                    <Paper
                        elevation={0}
                        variant="outlined"
                        sx={{
                            p: 1.75,
                            borderRadius: 2.5,
                        }}
                    >
                        <Stack spacing={1.5}>
                            <Typography
                                variant="subtitle2"
                                fontWeight={800}
                            >
                                Inventory exposure
                            </Typography>

                            <Box
                                sx={{
                                    display: "grid",

                                    gridTemplateColumns: {
                                        xs:
                                            "repeat(2, minmax(0, 1fr))",

                                        md:
                                            "repeat(4, minmax(0, 1fr))",
                                    },

                                    gap: 2,
                                }}
                            >
                                <SummaryItem
                                    label="Inventory records"
                                    value={
                                        statistics.inventoryRecords
                                    }
                                    icon={
                                        <AssignmentRounded />
                                    }
                                />

                                <SummaryItem
                                    label="Recorded quantity"
                                    value={
                                        statistics.totalQuantity
                                    }
                                    icon={
                                        <Inventory2Rounded />
                                    }
                                />

                                <SummaryItem
                                    label="Enabled racks"
                                    value={
                                        statistics.enabled
                                    }
                                    icon={
                                        <CheckCircleRounded />
                                    }
                                />

                                <SummaryItem
                                    label="High-priority racks"
                                    value={
                                        statistics.highPriority
                                    }
                                    icon={
                                        <WarningAmberRounded />
                                    }
                                />
                            </Box>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Quantity totals combine
                                recorded values without
                                converting units of measure.
                            </Typography>
                        </Stack>
                    </Paper>


                    {/* =====================================
                        SEARCH AND FILTER TOOLBAR
                       ===================================== */}

                    <Paper
                        elevation={0}
                        variant="outlined"
                        sx={{
                            p: 1.5,
                            borderRadius: 2.5,
                        }}
                    >
                        <Stack spacing={1.5}>
                            <Stack
                                direction={{
                                    xs: "column",
                                    sm: "row",
                                }}
                                spacing={1}
                            >
                                <TextField
                                    fullWidth
                                    size="small"
                                    disabled={busy}
                                    placeholder="Search rack code or model..."
                                    value={searchQuery}

                                    onChange={(event) =>
                                        handleSearchChange(
                                            event.target.value
                                        )
                                    }

                                    slotProps={{
                                        htmlInput: {
                                            "aria-label":
                                                "Search rack exceptions",
                                        },

                                        input: {
                                            startAdornment: (
                                                <InputAdornment
                                                    position="start"
                                                >
                                                    <SearchRounded />
                                                </InputAdornment>
                                            ),
                                        },
                                    }}
                                />

                                <TextField
                                    select
                                    size="small"
                                    label="Rack filter"
                                    disabled={busy}
                                    value={rackFilter}

                                    onChange={(event) => {
                                        handleFilterChange(event.target.value as RackFilter);
                                    }}

                                    sx={{
                                        minWidth: 165,
                                    }}
                                >
                                    {RACK_FILTERS.map(
                                        (filter) => (
                                            <MenuItem
                                                key={
                                                    filter.value
                                                }
                                                value={
                                                    filter.value
                                                }
                                            >
                                                {filter.label}
                                            </MenuItem>
                                        )
                                    )}
                                </TextField>

                                <Button
                                    variant="outlined"
                                    disabled={
                                        busy ||
                                        filteredRacks.length === 0
                                    }
                                    startIcon={
                                        <DownloadRounded />
                                    }
                                    onClick={handleExport}
                                    sx={{
                                        whiteSpace:
                                            "nowrap",
                                    }}
                                >
                                    Export CSV
                                </Button>
                            </Stack>


                            {/* Quick filters */}

                            <Stack
                                direction="row"
                                alignItems="center"
                                flexWrap="wrap"
                                gap={0.75}
                            >
                                <FilterListRounded
                                    sx={{
                                        fontSize: 18,
                                        color:
                                            "text.secondary",
                                    }}
                                />

                                {RACK_FILTERS.map(
                                    (filter) => (
                                        <Chip
                                            key={
                                                filter.value
                                            }
                                            label={
                                                filter.label
                                            }
                                            size="small"
                                            clickable
                                            disabled={busy}

                                            color={
                                                rackFilter ===
                                                filter.value
                                                    ? "primary"
                                                    : "default"
                                            }

                                            variant={
                                                rackFilter ===
                                                filter.value
                                                    ? "filled"
                                                    : "outlined"
                                            }

                                            onClick={() =>
                                                handleFilterChange(
                                                    filter.value
                                                )
                                            }
                                        />
                                    )
                                )}
                            </Stack>
                        </Stack>
                    </Paper>


                    {/* =====================================
                        RACK LIST HEADER
                       ===================================== */}

                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={1}
                    >
                        <Box>
                            <Typography
                                variant="subtitle1"
                                fontWeight={800}
                            >
                                Unassigned rack inventory
                            </Typography>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Showing {
                                    formatNumber(
                                        filteredRacks.length
                                    )
                                } of {
                                    formatNumber(
                                        exceptionRacks.length
                                    )
                                } racks
                            </Typography>
                        </Box>

                        {hasFilters && (
                            <Button
                                size="small"
                                disabled={busy}
                                startIcon={
                                    <RefreshRounded />
                                }
                                onClick={
                                    handleResetFilters
                                }
                            >
                                Reset filters
                            </Button>
                        )}
                    </Stack>


                    {/* =====================================
                        ENTERPRISE DATA GRID
                       ===================================== */}

                    <Paper
                        elevation={0}
                        variant="outlined"
                        sx={{
                            borderRadius: 2.5,
                            overflow: "hidden",
                        }}
                    >
                        <Box
                            sx={{
                                width: "100%",

                                height: {
                                    xs: 380,
                                    md: 440,
                                },
                            }}
                        >
                            <DataGrid
                                rows={filteredRacks}

                                columns={columns}

                                getRowId={(row) =>
                                    row.code
                                }

                                paginationModel={
                                    currentPaginationModel
                                }

                                onPaginationModelChange={
                                    setPaginationModel
                                }

                                pageSizeOptions={[
                                    25,
                                    50,
                                    100,
                                ]}

                                density="standard"

                                rowHeight={52}

                                columnHeaderHeight={48}

                                disableRowSelectionOnClick

                                disableColumnMenu

                                getRowClassName={
                                    (params) =>
                                        `wcm-rack-${params.row.priority}`
                                }

                                slots={{
                                    noRowsOverlay: () => (
                                        <EmptyRackState
                                            filtered={
                                                hasFilters
                                            }
                                        />
                                    ),
                                }}

                                localeText={{
                                    noRowsLabel:
                                        "No rack exceptions",

                                    noResultsOverlayLabel:
                                        "No matching racks",
                                }}

                                sx={{
                                    border: 0,

                                    fontSize: 13,

                                    bgcolor:
                                        "background.paper",

                                    "& .MuiDataGrid-columnHeaders": {
                                        bgcolor: darkMode
                                            ? "#172033"
                                            : "#F1F5F9",
                                    },

                                    "& .MuiDataGrid-columnHeaderTitle": {
                                        fontWeight: 800,
                                    },

                                    "& .MuiDataGrid-cell": {
                                        borderColor:
                                            "divider",
                                    },

                                    "& .MuiDataGrid-row:hover": {
                                        bgcolor: alpha(
                                            theme.palette.primary.main,
                                            0.05
                                        ),
                                    },

                                    "& .wcm-rack-high": {
                                        bgcolor: alpha(
                                            colors.inventory,
                                            0.035
                                        ),
                                    },

                                    "& .wcm-rack-review": {
                                        bgcolor: alpha(
                                            colors.disabled,
                                            0.035
                                        ),
                                    },

                                    "& .MuiDataGrid-footerContainer": {
                                        borderColor:
                                            "divider",
                                    },

                                    "& .MuiDataGrid-cell:focus-visible": {
                                        outline:
                                            `2px solid ${theme.palette.primary.main}`,

                                        outlineOffset: -2,
                                    },
                                }}
                            />
                        </Box>
                    </Paper>


                    {/* =====================================
                        OPERATIONAL GUIDANCE
                       ===================================== */}

                    <Paper
                        elevation={0}
                        variant="outlined"
                        sx={{
                            p: 1.5,
                            borderRadius: 2.5,
                            bgcolor: alpha(
                                colors.total,
                                0.035
                            ),
                        }}
                    >
                        <Stack
                            direction="row"
                            alignItems="flex-start"
                            spacing={1}
                        >
                            <InfoOutlined
                                color="primary"
                                sx={{
                                    fontSize: 20,
                                    mt: 0.2,
                                }}
                            />

                            <Box>
                                <Typography
                                    variant="body2"
                                    fontWeight={800}
                                >
                                    Resolving rack exceptions
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Select the edit icon
                                    to open the existing
                                    rack editor. Verify
                                    the rack's physical
                                    position and inventory
                                    before changing its
                                    location assignment.
                                </Typography>
                            </Box>
                        </Stack>
                    </Paper>


                    {/* =====================================
                        PRIORITY LEGEND
                       ===================================== */}

                    <Stack
                        direction="row"
                        alignItems="center"
                        flexWrap="wrap"
                        gap={1}
                    >
                        <CategoryRounded
                            sx={{
                                fontSize: 18,
                                color: "text.secondary",
                            }}
                        />

                        <Typography
                            variant="caption"
                            fontWeight={700}
                            color="text.secondary"
                        >
                            Review priority:
                        </Typography>

                        <PriorityChip
                            priority="high"
                        />

                        <PriorityChip
                            priority="review"
                        />

                        <PriorityChip
                            priority="normal"
                        />
                    </Stack>
                </Stack>
            </DialogContent>


            {/* =============================================
                CONTROL CENTER FOOTER
               ============================================= */}

            <DialogActions
                sx={{
                    p: 1.75,
                    gap: 1,
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                }}
            >
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.75}
                    sx={{
                        mr: "auto",
                    }}
                >
                    {busy ? (
                        <CircularProgress
                            size={17}
                        />
                    ) : (
                        <LocationOffRounded
                            sx={{
                                fontSize: 18,
                                color: "text.secondary",
                            }}
                        />
                    )}

                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        {busy
                            ? `Editing rack ${editingRackCode}`
                            : `${formatNumber(
                                statistics.total
                            )} unassigned rack exceptions`}
                    </Typography>
                </Stack>

                <Button
                    variant="outlined"
                    disabled={
                        busy ||
                        filteredRacks.length === 0
                    }
                    startIcon={
                        <DownloadRounded />
                    }
                    onClick={handleExport}
                >
                    Export
                </Button>

                <Button
                    variant="contained"
                    disabled={busy}
                    onClick={handleClose}
                >
                    Close
                </Button>
            </DialogActions>
        </Dialog>
    );
}