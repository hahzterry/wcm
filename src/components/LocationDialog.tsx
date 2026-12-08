import {
    useMemo,
    useRef,
    useState,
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
    Divider,
    Paper,
    Stack,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import {
    WarehouseRounded,
    LocationOnRounded,
    Inventory2Rounded,
    LocalShippingRounded,
    CheckCircleRounded,
    WarningAmberRounded,
    LockRounded,
    LockOpenRounded,
    EditRounded,
    DeleteOutlineRounded,
    AddBoxRounded,
    VisibilityRounded,
    ArrowDownwardRounded,
    ArrowUpwardRounded,
    CategoryRounded,
    QrCode2Rounded,
    BlockRounded,
    LayersRounded,
    InfoOutlined,
} from "@mui/icons-material";

import {
    useAtom,
    useAtomValue,
} from "jotai";

import { enqueueSnackbar } from "notistack";

import type {
    DialogProps,
    OpenDialogOptions,
} from "../types/dialog";

import {
    mapLocationsAtom,
    shelvesAtom,
    inventoriesAtom,
    transportTasksAtom,
} from "../store";

import {
    getShelfModels,
    type LocationMapElementModel,
} from "../types/location";

import {
    getInventoryStatusName,
    transportTaskStatuses,
} from "../types/enums";

import {
    groupByMaterial,
    type InventoryMapModel,
} from "../types/inventory";

import type {
    ShelfMapElementModel,
} from "../types/shelf";

import {
    DraggableDialogPaperComponent,
} from "./DraggableDialogPaperComponent";

import { useDialog } from "../hooks/useDialog";

import {
    TransportTaskCreationDialog,
} from "./TransportTaskCreationDialog";

import {
    TransportTaskDetailDialog,
} from "./TransportTaskDetailDialog";

import {
    TransportTasksDialog,
} from "./TransportTasksDialog";

import {
    InventoryDialog,
} from "./InventoryDialog";

import {
    InventoryEditDialog,
} from "./InventoryEditDialog";

import {
    ShelfEditionDialog,
} from "./ShelfEditionDialog";

import {
    LocationEditionDialog,
} from "./LocationEditionDialog";

import {
    DialogCloseButton,
} from "./DialogCloseButton";

import { dialogSlotProps } from "./props";

import { getDisplayName } from "../utils";


/* =========================================================
   WCM INTELLIGENCE
   Warehouse Location Intelligence Panel

   Provides:
   - Storage location intelligence
   - Rack assignment visibility
   - Inventory management
   - Transport task monitoring
   - Operational exception visibility
   - Warehouse location configuration
   ========================================================= */


/* =========================================================
   1. TYPES
   ========================================================= */

interface Payload extends OpenDialogOptions<void> {
    code: string;
}

type Props = DialogProps<Payload, void>;

type OperationalStatus =
    | "available"
    | "occupied"
    | "in-transit"
    | "exception"
    | "disabled"
    | "unknown";

type ActionName =
    | "transfer"
    | "receive"
    | "tasks"
    | "add-inventory"
    | "edit-inventory"
    | "delete-inventory"
    | "view-inventory"
    | "edit-shelf"
    | "edit-location";

interface StatusConfiguration {
    label: string;
    description: string;
    color: string;
    icon: ReactNode;
}

interface MetricCardProps {
    title: string;
    value: string | number;
    description?: string;
    icon: ReactNode;
    color: string;
}

interface DetailRowProps {
    label: string;
    value: ReactNode;
}

interface SectionProps {
    title: string;
    description?: string;
    icon: ReactNode;
    children: ReactNode;
    action?: ReactNode;
}


/* =========================================================
   2. FORMAT UTILITIES
   ========================================================= */

const numberFormatter =
    new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 3,
    });

function formatNumber(
    value: number
): string {
    return Number.isFinite(value)
        ? numberFormatter.format(value)
        : "—";
}

function displayValue(
    value: unknown
): string {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return "Not assigned";
    }

    if (Array.isArray(value)) {
        return value.length > 0
            ? value.join(", ")
            : "Not assigned";
    }

    return String(value);
}

function getQuantity(
    value: unknown
): number | null {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return null;
    }

    const quantity = Number(value);

    return Number.isFinite(quantity)
        ? quantity
        : null;
}


/* =========================================================
   3. INVENTORY STATUS TRANSLATION

   Retains the existing inventory status utility while
   translating commonly used Chinese status labels.
   ========================================================= */

const INVENTORY_STATUS_TRANSLATIONS:
    Record<string, string> = {
        "正常": "Normal",
        "可用": "Available",
        "不可用": "Unavailable",
        "合格": "Qualified",
        "不合格": "Rejected",
        "待检": "Pending inspection",
        "待检验": "Pending inspection",
        "质检": "Quality inspection",
        "质检中": "Under inspection",
        "冻结": "Frozen",
        "已冻结": "Frozen",
        "锁定": "Locked",
        "已锁定": "Locked",
        "未锁定": "Unlocked",
        "异常": "Exception",
        "启用": "Enabled",
        "禁用": "Disabled",
        "预留": "Reserved",
        "已预留": "Reserved",
        "在库": "In stock",
        "出库": "Outbound",
        "入库": "Inbound",
        "在途": "In transit",
        "报废": "Scrapped",
        "损坏": "Damaged",
        "未知": "Unknown",
    };

function getEnglishInventoryStatus(
    status: InventoryMapModel["status"]
): string {
    const original =
        getInventoryStatusName(status);

    if (
        original === null ||
        original === undefined ||
        original === ""
    ) {
        return "Unknown";
    }

    const label =
        String(original).trim();

    const translated =
        INVENTORY_STATUS_TRANSLATIONS[label];

    if (translated) {
        return translated;
    }

    if (/\p{Script=Han}/u.test(label)) {
        return `Status ${String(status)}`;
    }

    return label;
}


/* =========================================================
   4. OPERATIONAL STATUS CONFIGURATION
   ========================================================= */

function getStatusConfiguration(
    status: OperationalStatus,
    darkMode: boolean
): StatusConfiguration {
    switch (status) {
        case "available":
            return {
                label: "Unassigned",

                description:
                    "No rack is currently assigned to this enabled location.",

                color: darkMode
                    ? "#34D399"
                    : "#059669",

                icon: <CheckCircleRounded />,
            };

        case "occupied":
            return {
                label: "Occupied",

                description:
                    "A storage rack is currently assigned to this location.",

                color: darkMode
                    ? "#60A5FA"
                    : "#2563EB",

                icon: <Inventory2Rounded />,
            };

        case "in-transit":
            return {
                label: "Transport activity",

                description:
                    "Transport tasks are associated with this location or rack.",

                color: darkMode
                    ? "#C4B5FD"
                    : "#7C3AED",

                icon: <LocalShippingRounded />,
            };

        case "exception":
            return {
                label: "Rack exception",

                description:
                    "The assigned rack is disabled and requires review.",

                color: darkMode
                    ? "#F87171"
                    : "#DC2626",

                icon: <WarningAmberRounded />,
            };

        case "disabled":
            return {
                label: "Disabled",

                description:
                    "This storage location is disabled.",

                color: darkMode
                    ? "#94A3B8"
                    : "#64748B",

                icon: <BlockRounded />,
            };

        default:
            return {
                label: "Unavailable",

                description:
                    "The requested warehouse location could not be found.",

                color: darkMode
                    ? "#FBBF24"
                    : "#D97706",

                icon: <WarningAmberRounded />,
            };
    }
}


/* =========================================================
   5. REUSABLE METRIC CARD
   ========================================================= */

function MetricCard({
    title,
    value,
    description,
    icon,
    color,
}: MetricCardProps) {
    const theme = useTheme();

    return (
        <Paper
            variant="outlined"
            sx={{
                p: 1.75,

                minWidth: 0,

                borderRadius: 3,

                bgcolor: alpha(
                    color,
                    theme.palette.mode === "dark"
                        ? 0.07
                        : 0.035
                ),

                borderColor: alpha(
                    color,
                    0.22
                ),
            }}
        >
            <Stack spacing={1.25}>
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                >
                    <Box
                        sx={{
                            width: 34,

                            height: 34,

                            flexShrink: 0,

                            display: "grid",

                            placeItems: "center",

                            borderRadius: 2,

                            bgcolor: alpha(
                                color,
                                0.12
                            ),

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
                        color="text.secondary"
                        fontWeight={700}
                    >
                        {title}
                    </Typography>
                </Stack>

                <Typography
                    variant="h5"
                    fontWeight={800}
                    sx={{
                        color,

                        lineHeight: 1.2,

                        fontVariantNumeric:
                            "tabular-nums",

                        overflowWrap: "anywhere",
                    }}
                >
                    {typeof value === "number"
                        ? formatNumber(value)
                        : value}
                </Typography>

                {description && (
                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        {description}
                    </Typography>
                )}
            </Stack>
        </Paper>
    );
}


/* =========================================================
   6. REUSABLE DETAIL ROW
   ========================================================= */

function DetailRow({
    label,
    value,
}: DetailRowProps) {
    return (
        <Box
            sx={{
                display: "grid",

                gridTemplateColumns: {
                    xs: "1fr",

                    sm: "minmax(120px, 0.8fr) minmax(0, 1.2fr)",
                },

                alignItems: "center",

                gap: 0.75,

                py: 1,
            }}
        >
            <Typography
                variant="body2"
                color="text.secondary"
                fontWeight={500}
            >
                {label}
            </Typography>

            <Box
                sx={{
                    minWidth: 0,

                    overflowWrap: "anywhere",

                    typography: "body2",

                    fontWeight: 650,
                }}
            >
                {value}
            </Box>
        </Box>
    );
}


/* =========================================================
   7. REUSABLE SECTION
   ========================================================= */

function IntelligenceSection({
    title,
    description,
    icon,
    children,
    action,
}: SectionProps) {
    const theme = useTheme();

    return (
        <Paper
            variant="outlined"
            sx={{
                borderRadius: 3,

                overflow: "hidden",

                bgcolor: "background.paper",
            }}
        >
            <Stack
                direction="row"
                spacing={1.25}
                alignItems="center"
                sx={{
                    p: 1.75,

                    bgcolor: alpha(
                        theme.palette.primary.main,
                        0.035
                    ),
                }}
            >
                <Box
                    sx={{
                        color: "primary.main",

                        display: "flex",

                        alignItems: "center",

                        flexShrink: 0,
                    }}
                >
                    {icon}
                </Box>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                        variant="subtitle2"
                        fontWeight={800}
                    >
                        {title}
                    </Typography>

                    {description && (
                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            {description}
                        </Typography>
                    )}
                </Box>

                {action}
            </Stack>

            <Divider />

            <Box sx={{ p: 1.75 }}>
                {children}
            </Box>
        </Paper>
    );
}


/* =========================================================
   8. ENABLED AND LOCK STATUS CHIPS
   ========================================================= */

function EnabledChip({
    enabled,
}: {
    enabled: boolean;
}) {
    return (
        <Chip
            size="small"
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
            color={
                enabled
                    ? "success"
                    : "default"
            }
            variant="outlined"
            sx={{
                fontWeight: 650,
            }}
        />
    );
}

function LockedChip({
    locked,
}: {
    locked: boolean;
}) {
    return (
        <Chip
            size="small"
            icon={
                locked
                    ? <LockRounded />
                    : <LockOpenRounded />
            }
            label={
                locked
                    ? "Task locked"
                    : "No task lock"
            }
            color={
                locked
                    ? "warning"
                    : "default"
            }
            variant="outlined"
            sx={{
                fontWeight: 650,
            }}
        />
    );
}


/* =========================================================
   9. MAIN LOCATION INTELLIGENCE DIALOG
   ========================================================= */

export function LocationDialog(
    props: Props
) {
    const {
        open,
        payload,
        onClose,
    } = props;

    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const dialog = useDialog();


    /* =====================================================
       10. WAREHOUSE STORE
       ===================================================== */

    const locations =
        useAtomValue(mapLocationsAtom);

    const shelves =
        useAtomValue(shelvesAtom);

    const [
        inventories,
        setInventories,
    ] = useAtom(inventoriesAtom);

    const tasks =
        useAtomValue(transportTasksAtom);


    /* =====================================================
       11. ACTION STATE
       ===================================================== */

    const actionLockRef =
        useRef(false);

    const [
        activeAction,
        setActiveAction,
    ] = useState<ActionName | null>(
        null
    );

    const busy =
        activeAction !== null;

    const locationCode =
        payload.code;


    /* =====================================================
       12. WAREHOUSE LOCATION DATA
       ===================================================== */

    const location =
        useMemo(
            () =>
                locations.find(
                    (item) =>
                        item.code ===
                        locationCode
                ),
            [
                locations,
                locationCode,
            ]
        );

    const shelf =
        useMemo(
            () =>
                shelves.find(
                    (item) =>
                        item.locationCode ===
                        locationCode
                ),
            [
                shelves,
                locationCode,
            ]
        );

    const shelfInventories =
        useMemo(() => {
            if (!shelf) {
                return [];
            }

            return inventories.filter(
                (item) =>
                    item.shelfCode ===
                    shelf.code
            );
        }, [
            inventories,
            shelf,
        ]);


    /* =====================================================
       13. TRANSPORT TASK INTELLIGENCE
       ===================================================== */

    const locationTasks =
        useMemo(
            () =>
                tasks.filter(
                    (task) =>
                        task.startLocationCode ===
                            locationCode ||

                        task.endLocationCode ===
                            locationCode
                ),
            [
                tasks,
                locationCode,
            ]
        );

    const incomingTasks =
        useMemo(
            () =>
                locationTasks.filter(
                    (task) =>
                        task.endLocationCode ===
                        locationCode
                ),
            [
                locationTasks,
                locationCode,
            ]
        );

    const outgoingTasks =
        useMemo(
            () =>
                locationTasks.filter(
                    (task) =>
                        task.startLocationCode ===
                        locationCode
                ),
            [
                locationTasks,
                locationCode,
            ]
        );

    const shelfTasks =
        useMemo(() => {
            if (!shelf) {
                return [];
            }

            return tasks.filter(
                (task) =>
                    task.shelfCode ===
                    shelf.code
            );
        }, [
            tasks,
            shelf,
        ]);

    const locationLocked =
        incomingTasks.length > 0;

    const shelfLocked =
        shelfTasks.length > 0;

    const hasTransportActivity =
        locationTasks.length > 0 ||
        shelfLocked;


    /* =====================================================
       14. INVENTORY INTELLIGENCE
       ===================================================== */

    const inventoryStats =
        useMemo(() => {
            let totalQuantity = 0;

            let invalidQuantityCount = 0;

            const materials =
                new Set<string>();

            const suppliers =
                new Set<string>();

            const batches =
                new Set<string>();

            for (
                const inventory
                of shelfInventories
            ) {
                const quantity =
                    getQuantity(
                        inventory.qty
                    );

                if (quantity === null) {
                    invalidQuantityCount++;
                } else {
                    totalQuantity += quantity;
                }

                if (inventory.materialCode) {
                    materials.add(
                        inventory.materialCode
                    );
                }

                if (inventory.supplierCode) {
                    suppliers.add(
                        inventory.supplierCode
                    );
                }

                if (inventory.batchNo) {
                    batches.add(
                        String(
                            inventory.batchNo
                        )
                    );
                }
            }

            return {
                containers:
                    shelfInventories.length,

                totalQuantity,

                uniqueMaterials:
                    materials.size,

                uniqueSuppliers:
                    suppliers.size,

                uniqueBatches:
                    batches.size,

                invalidQuantityCount,
            };
        }, [shelfInventories]);


    /* =====================================================
       15. DETERMINE OPERATIONAL STATUS

       Derived from existing warehouse records.
       Does not invent WMS reservation or capacity data.
       ===================================================== */

    const operationalStatus:
        OperationalStatus =
            !location
                ? "unknown"

                : !location.enabled
                    ? "disabled"

                    : shelf && !shelf.enabled
                        ? "exception"

                        : hasTransportActivity
                            ? "in-transit"

                            : shelf
                                ? "occupied"

                                : "available";

    const status =
        getStatusConfiguration(
            operationalStatus,
            darkMode
        );


    /* =====================================================
       16. OPERATION PERMISSIONS

       Preserve existing action conditions while adding
       conservative guards for disabled and task-locked
       warehouse resources.
       ===================================================== */

    const canReceiveShelf =
        Boolean(
            location?.enabled &&

            !shelf &&

            !locationLocked
        );

    const canTransferShelf =
        Boolean(
            location?.enabled &&

            shelf?.enabled &&

            !hasTransportActivity
        );

    const canEditLocation =
        Boolean(
            location &&

            locationTasks.length === 0
        );

    const canEditShelf =
        Boolean(
            shelf &&

            !hasTransportActivity
        );

    const canModifyInventory =
        Boolean(
            location?.enabled &&

            shelf?.enabled &&

            !hasTransportActivity
        );

    const canViewTasks =
        locationTasks.length > 0 ||
        shelfTasks.length > 0;


    /* =====================================================
       17. CENTRALIZED ACTION EXECUTION

       Prevents duplicate dialogs and isolates errors.
       ===================================================== */

    const runAction = async (
        action: ActionName,
        operation: () => Promise<void>
    ): Promise<void> => {
        if (actionLockRef.current) {
            return;
        }

        actionLockRef.current = true;

        setActiveAction(action);

        try {
            await operation();
        } catch (error) {
            console.error(
                `[WCM Intelligence] Location action failed: ${action}`,
                error
            );

            enqueueSnackbar(
                "Unable to complete the requested warehouse action.",

                {
                    variant: "error",
                }
            );
        } finally {
            actionLockRef.current = false;

            setActiveAction(null);
        }
    };


    /* =====================================================
       18. CREATE OUTBOUND TRANSPORT TASK
       ===================================================== */

    const transferShelf = async (
        shelfCode: string
    ) => {
        if (!canTransferShelf) {
            return;
        }

        await runAction(
            "transfer",

            async () => {
                await dialog.open(
                    TransportTaskCreationDialog,

                    {
                        shelfCode,
                    }
                );
            }
        );
    };


    /* =====================================================
       19. CREATE INBOUND TRANSPORT TASK
       ===================================================== */

    const transferShelfToHere =
        async () => {
            if (!canReceiveShelf) {
                return;
            }

            await runAction(
                "receive",

                async () => {
                    await dialog.open(
                        TransportTaskCreationDialog,

                        {
                            toLocationCode:
                                locationCode,
                        }
                    );
                }
            );
        };


    /* =====================================================
       20. VIEW TRANSPORT TASKS
       ===================================================== */

    const viewTask = async () => {
        const taskMap =
            new Map<
                string,
                typeof tasks[number]
            >();

        for (
            const task
            of [
                ...locationTasks,
                ...shelfTasks,
            ]
        ) {
            taskMap.set(
                task.code,
                task
            );
        }

        const relatedTasks =
            [...taskMap.values()];

        if (relatedTasks.length === 0) {
            return;
        }

        await runAction(
            "tasks",

            async () => {
                if (
                    relatedTasks.length === 1
                ) {
                    await dialog.open(
                        TransportTaskDetailDialog,

                        {
                            code:
                                relatedTasks[0].code,
                        }
                    );
                } else {
                    await dialog.open(
                        TransportTasksDialog,

                        {
                            status:
                                transportTaskStatuses.executing,

                            title:
                                `Transport tasks for location ${locationCode}`,

                            tasks:
                                relatedTasks,
                        }
                    );
                }
            }
        );
    };


    /* =====================================================
       21. ASSIGN INVENTORY
       ===================================================== */

    const bindInventory = async (
        shelfCode: string
    ) => {
        if (!canModifyInventory) {
            return;
        }

        await runAction(
            "add-inventory",

            async () => {
                await dialog.open(
                    InventoryEditDialog,

                    {
                        shelfCode,
                    }
                );
            }
        );
    };


    /* =====================================================
       22. EDIT INVENTORY
       ===================================================== */

    const editInventory = async (
        shelfCode: string,

        inventory: InventoryMapModel
    ) => {
        if (!canModifyInventory) {
            return;
        }

        await runAction(
            "edit-inventory",

            async () => {
                await dialog.open(
                    InventoryEditDialog,

                    {
                        shelfCode,

                        inventory,
                    }
                );
            }
        );
    };


    /* =====================================================
       23. REMOVE INVENTORY

       Uses an immutable functional state update.
       ===================================================== */

    const deleteInventory = async (
        inventory: InventoryMapModel
    ) => {
        if (!canModifyInventory) {
            return;
        }

        await runAction(
            "delete-inventory",

            async () => {
                const confirmed =
                    await dialog.confirm(
                        `Remove inventory record ${inventory.code} from rack ${inventory.shelfCode}?`,

                        {
                            severity:
                                "warning",
                        }
                    );

                if (!confirmed) {
                    return;
                }

                setInventories(
                    (previous) =>
                        previous.filter(
                            (item) =>
                                !(
                                    item.code ===
                                        inventory.code &&

                                    item.shelfCode ===
                                        inventory.shelfCode
                                )
                        )
                );

                enqueueSnackbar(
                    `Inventory record ${inventory.code} removed from the local warehouse state.`,

                    {
                        variant: "success",
                    }
                );
            }
        );
    };


    /* =====================================================
       24. VIEW ALL INVENTORY
       ===================================================== */

    const viewInventories = async (
        shelfCode: string
    ) => {
        await runAction(
            "view-inventory",

            async () => {
                await dialog.open(
                    InventoryDialog,

                    {
                        shelfCode,
                    }
                );
            }
        );
    };


    /* =====================================================
       25. EDIT STORAGE RACK
       ===================================================== */

    const editShelf = async (
        selectedShelf: ShelfMapElementModel
    ) => {
        if (!canEditShelf) {
            return;
        }

        await runAction(
            "edit-shelf",

            async () => {
                await dialog.open(
                    ShelfEditionDialog,

                    {
                        shelf:
                            selectedShelf,
                    }
                );
            }
        );
    };


    /* =====================================================
       26. EDIT STORAGE LOCATION
       ===================================================== */

    const editLocation = async (
        selectedLocation: LocationMapElementModel
    ) => {
        if (!canEditLocation) {
            return;
        }

        await runAction(
            "edit-location",

            async () => {
                await dialog.open(
                    LocationEditionDialog,

                    {
                        location:
                            selectedLocation,
                    }
                );
            }
        );
    };


    /* =====================================================
       27. ACTION BUTTON STYLES
       ===================================================== */

    const actionButtonStyle = {
        borderRadius: 2,

        textTransform: "none",

        fontWeight: 700,

        boxShadow: "none",

        minHeight: 38,
    };


    /* =====================================================
       28. LOCATION INTELLIGENCE INTERFACE
       ===================================================== */

    return (
        <Dialog
            maxWidth="md"

            fullWidth

            open={open}

            PaperComponent={
                DraggableDialogPaperComponent
            }

            hideBackdrop

            disableEscapeKeyDown

            disableEnforceFocus

            slotProps={
                dialogSlotProps
            }

            sx={{
                "& .MuiDialog-paper": {
                    borderRadius: 4,

                    border:
                        `1px solid ${theme.palette.divider}`,

                    boxShadow:
                        darkMode
                            ? "0 24px 80px rgba(0,0,0,0.5)"
                            : "0 24px 80px rgba(15,23,42,0.18)",
                },
            }}
        >

            {/* =============================================
                29. LOCATION HEADER
               ============================================= */}

            <DialogTitle
                sx={{
                    cursor: "move",

                    px: 2.5,

                    py: 2,

                    pr: 6,

                    background:
                        darkMode
                            ? "linear-gradient(135deg, #111C30, #172554)"
                            : "linear-gradient(135deg, #EFF6FF, #FFFFFF)",

                    borderBottom:
                        `1px solid ${theme.palette.divider}`,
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

                            borderRadius: 3,

                            bgcolor: alpha(
                                theme.palette.primary.main,
                                0.12
                            ),

                            color: "primary.main",
                        }}
                    >
                        <LocationOnRounded
                            sx={{
                                fontSize: 30,
                            }}
                        />
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                        <Typography
                            variant="caption"

                            color="text.secondary"

                            fontWeight={750}

                            sx={{
                                letterSpacing: 1,

                                textTransform:
                                    "uppercase",
                            }}
                        >
                            WCM Intelligence
                        </Typography>

                        <Typography
                            variant="h5"

                            fontWeight={850}

                            sx={{
                                overflowWrap:
                                    "anywhere",
                            }}
                        >
                            Location {locationCode}
                        </Typography>

                        <Typography
                            variant="body2"

                            color="text.secondary"
                        >
                            Warehouse Location Intelligence
                        </Typography>
                    </Box>
                </Stack>
            </DialogTitle>

            <DialogCloseButton
                close={onClose}
            />


            {/* =============================================
                30. MAIN DIALOG CONTENT
               ============================================= */}

            <DialogContent
                sx={{
                    p: {
                        xs: 1.5,

                        sm: 2.5,
                    },

                    bgcolor:
                        darkMode
                            ? "#0B1220"
                            : "#F8FAFC",
                }}
            >
                {!location ? (
                    <Alert severity="warning">
                        Location {locationCode} could
                        not be found in the current
                        warehouse layout.
                    </Alert>
                ) : (
                    <Stack spacing={2}>


                        {/* =================================
                            31. OPERATIONAL STATUS
                           ================================= */}

                        <Paper
                            variant="outlined"

                            sx={{
                                p: 2,

                                borderRadius: 3,

                                borderColor: alpha(
                                    status.color,
                                    0.3
                                ),

                                bgcolor: alpha(
                                    status.color,
                                    0.055
                                ),
                            }}
                        >
                            <Stack
                                direction={{
                                    xs: "column",

                                    sm: "row",
                                }}

                                alignItems={{
                                    xs: "flex-start",

                                    sm: "center",
                                }}

                                spacing={1.5}
                            >
                                <Box
                                    sx={{
                                        width: 44,

                                        height: 44,

                                        display: "grid",

                                        placeItems: "center",

                                        borderRadius: 2.5,

                                        bgcolor: alpha(
                                            status.color,
                                            0.13
                                        ),

                                        color:
                                            status.color,
                                    }}
                                >
                                    {status.icon}
                                </Box>

                                <Box sx={{ flex: 1 }}>
                                    <Typography
                                        variant="caption"

                                        color="text.secondary"

                                        fontWeight={700}
                                    >
                                        Operational status
                                    </Typography>

                                    <Typography
                                        variant="h6"

                                        fontWeight={800}

                                        sx={{
                                            color:
                                                status.color,
                                        }}
                                    >
                                        {status.label}
                                    </Typography>

                                    <Typography
                                        variant="body2"

                                        color="text.secondary"
                                    >
                                        {status.description}
                                    </Typography>
                                </Box>

                                <Stack
                                    direction="row"

                                    spacing={0.75}

                                    useFlexGap

                                    flexWrap="wrap"
                                >
                                    <EnabledChip
                                        enabled={
                                            location.enabled
                                        }
                                    />

                                    <LockedChip
                                        locked={
                                            locationLocked
                                        }
                                    />
                                </Stack>
                            </Stack>
                        </Paper>


                        {/* =================================
                            32. INVENTORY KPI CARDS
                           ================================= */}

                        <Box
                            sx={{
                                display: "grid",

                                gridTemplateColumns: {
                                    xs: "repeat(2, minmax(0, 1fr))",

                                    md: "repeat(4, minmax(0, 1fr))",
                                },

                                gap: 1.25,
                            }}
                        >
                            <MetricCard
                                title="Total quantity"

                                value={
                                    inventoryStats.invalidQuantityCount > 0
                                        ? "Partial"
                                        : inventoryStats.totalQuantity
                                }

                                description={
                                    inventoryStats.invalidQuantityCount > 0
                                        ? `${formatNumber(
                                            inventoryStats.totalQuantity
                                        )} recorded quantity`
                                        : "Recorded inventory"
                                }

                                icon={
                                    <Inventory2Rounded />
                                }

                                color={
                                    darkMode
                                        ? "#60A5FA"
                                        : "#2563EB"
                                }
                            />

                            <MetricCard
                                title="Unique SKUs"

                                value={
                                    inventoryStats.uniqueMaterials
                                }

                                description="Distinct material codes"

                                icon={
                                    <CategoryRounded />
                                }

                                color={
                                    darkMode
                                        ? "#C4B5FD"
                                        : "#7C3AED"
                                }
                            />

                            <MetricCard
                                title="Containers"

                                value={
                                    inventoryStats.containers
                                }

                                description="Inventory records"

                                icon={
                                    <QrCode2Rounded />
                                }

                                color={
                                    darkMode
                                        ? "#34D399"
                                        : "#059669"
                                }
                            />

                            <MetricCard
                                title="Location tasks"

                                value={
                                    locationTasks.length
                                }

                                description="Associated transport tasks"

                                icon={
                                    <LocalShippingRounded />
                                }

                                color={
                                    darkMode
                                        ? "#FBBF24"
                                        : "#D97706"
                                }
                            />
                        </Box>


                        {/* =================================
                            33. WAREHOUSE EXCEPTION ALERTS
                           ================================= */}

                        {!location.enabled && (
                            <Alert
                                severity="warning"

                                icon={
                                    <BlockRounded />
                                }

                                sx={{
                                    borderRadius: 2,
                                }}
                            >
                                This storage location is
                                disabled. Review its
                                configuration before
                                assigning inventory or
                                creating transport tasks.
                            </Alert>
                        )}

                        {shelf && !shelf.enabled && (
                            <Alert
                                severity="error"

                                sx={{
                                    borderRadius: 2,
                                }}
                            >
                                Rack {shelf.code} is
                                disabled. Review the rack
                                configuration before
                                performing warehouse
                                movements.
                            </Alert>
                        )}

                        {hasTransportActivity && (
                            <Alert
                                severity="info"

                                icon={
                                    <LocalShippingRounded />
                                }

                                sx={{
                                    borderRadius: 2,
                                }}
                            >
                                Transport tasks are associated
                                with this location or rack.
                                Inventory modification and
                                conflicting rack movements
                                are temporarily restricted
                                in this panel.
                            </Alert>
                        )}

                        {
                            inventoryStats.invalidQuantityCount > 0 && (
                                <Alert
                                    severity="warning"

                                    sx={{
                                        borderRadius: 2,
                                    }}
                                >
                                    {
                                        inventoryStats.invalidQuantityCount
                                    }{" "}

                                    inventory record(s)
                                    contain missing or
                                    invalid quantities.
                                    Review the inventory
                                    records before relying
                                    on the quantity total.
                                </Alert>
                            )
                        }


                        {/* =================================
                            34. STORAGE LOCATION DETAILS
                           ================================= */}

                        <IntelligenceSection
                            title="Storage location"

                            description="Location configuration and warehouse identifiers"

                            icon={
                                <LocationOnRounded />
                            }

                            action={
                                <Button
                                    size="small"

                                    variant="outlined"

                                    disabled={
                                        busy ||
                                        !canEditLocation
                                    }

                                    startIcon={
                                        <EditRounded />
                                    }

                                    onClick={() =>
                                        void editLocation(
                                            location
                                        )
                                    }

                                    sx={
                                        actionButtonStyle
                                    }
                                >
                                    Edit
                                </Button>
                            }
                        >
                            <Stack
                                divider={
                                    <Divider flexItem />
                                }
                            >
                                <DetailRow
                                    label="Location code"

                                    value={
                                        location.code
                                    }
                                />

                                <DetailRow
                                    label="Warehouse area"

                                    value={
                                        displayValue(
                                            location.areaCode
                                        )
                                    }
                                />

                                <DetailRow
                                    label="Location address"

                                    value={
                                        `${displayValue(
                                            location.areaCode
                                        )}/${location.code}`
                                    }
                                />

                                <DetailRow
                                    label="External WMS code"

                                    value={
                                        displayValue(
                                            location.externalCode
                                        )
                                    }
                                />

                                <DetailRow
                                    label="Storage level"

                                    value={
                                        displayValue(
                                            location.level
                                        )
                                    }
                                />

                                <DetailRow
                                    label="Compatible rack models"

                                    value={
                                        displayValue(
                                            getShelfModels(
                                                location
                                            )
                                        )
                                    }
                                />

                                <DetailRow
                                    label="Location dimensions"

                                    value={
                                        `${formatNumber(
                                            location.w
                                        )} × ${formatNumber(
                                            location.h
                                        )} px`
                                    }
                                />

                                <DetailRow
                                    label="Map coordinates"

                                    value={
                                        `X: ${formatNumber(
                                            location.x
                                        )} · Y: ${formatNumber(
                                            location.y
                                        )}`
                                    }
                                />

                                <DetailRow
                                    label="Location status"

                                    value={
                                        <Stack
                                            direction="row"

                                            spacing={0.75}

                                            useFlexGap

                                            flexWrap="wrap"
                                        >
                                            <EnabledChip
                                                enabled={
                                                    location.enabled
                                                }
                                            />

                                            <LockedChip
                                                locked={
                                                    locationLocked
                                                }
                                            />
                                        </Stack>
                                    }
                                />
                            </Stack>
                        </IntelligenceSection>


                        {/* =================================
                            35. STORAGE RACK INTELLIGENCE
                           ================================= */}

                        <IntelligenceSection
                            title="Storage rack"

                            description="Rack assignment and operational availability"

                            icon={
                                <WarehouseRounded />
                            }

                            action={
                                shelf && (
                                    <Button
                                        size="small"

                                        variant="outlined"

                                        disabled={
                                            busy ||
                                            !canEditShelf
                                        }

                                        startIcon={
                                            <EditRounded />
                                        }

                                        onClick={() =>
                                            void editShelf(
                                                shelf
                                            )
                                        }

                                        sx={
                                            actionButtonStyle
                                        }
                                    >
                                        Edit
                                    </Button>
                                )
                            }
                        >
                            {shelf ? (
                                <Stack
                                    divider={
                                        <Divider flexItem />
                                    }
                                >
                                    <DetailRow
                                        label="Rack code"

                                        value={
                                            shelf.code
                                        }
                                    />

                                    <DetailRow
                                        label="Rack model"

                                        value={
                                            displayValue(
                                                shelf.model
                                            )
                                        }
                                    />

                                    <DetailRow
                                        label="Assigned location"

                                        value={
                                            displayValue(
                                                shelf.locationCode
                                            )
                                        }
                                    />

                                    <DetailRow
                                        label="Inventory records"

                                        value={
                                            formatNumber(
                                                inventoryStats.containers
                                            )
                                        }
                                    />

                                    <DetailRow
                                        label="Associated tasks"

                                        value={
                                            formatNumber(
                                                shelfTasks.length
                                            )
                                        }
                                    />

                                    <DetailRow
                                        label="Rack status"

                                        value={
                                            <Stack
                                                direction="row"

                                                spacing={0.75}

                                                useFlexGap

                                                flexWrap="wrap"
                                            >
                                                <EnabledChip
                                                    enabled={
                                                        shelf.enabled
                                                    }
                                                />

                                                <LockedChip
                                                    locked={
                                                        shelfLocked
                                                    }
                                                />
                                            </Stack>
                                        }
                                    />
                                </Stack>
                            ) : (
                                <Stack
                                    alignItems="center"

                                    spacing={1}

                                    sx={{
                                        py: 3,

                                        textAlign: "center",
                                    }}
                                >
                                    <WarehouseRounded
                                        sx={{
                                            fontSize: 42,

                                            color:
                                                "text.disabled",
                                        }}
                                    />

                                    <Typography
                                        variant="subtitle2"

                                        fontWeight={750}
                                    >
                                        No rack assigned
                                    </Typography>

                                    <Typography
                                        variant="body2"

                                        color="text.secondary"
                                    >
                                        This location currently
                                        has no assigned storage
                                        rack.
                                    </Typography>

                                    {canReceiveShelf && (
                                        <Button
                                            variant="contained"

                                            size="small"

                                            disabled={busy}

                                            startIcon={
                                                <ArrowDownwardRounded />
                                            }

                                            onClick={() =>
                                                void transferShelfToHere()
                                            }

                                            sx={{
                                                ...actionButtonStyle,

                                                mt: 1,
                                            }}
                                        >
                                            Move rack here
                                        </Button>
                                    )}
                                </Stack>
                            )}
                        </IntelligenceSection>


                        {/* =================================
                            36. INVENTORY INTELLIGENCE
                           ================================= */}

                        <IntelligenceSection
                            title="Inventory intelligence"

                            description="Material, supplier, batch and container visibility"

                            icon={
                                <Inventory2Rounded />
                            }

                            action={
                                shelf &&
                                shelfInventories.length > 0 && (
                                    <Button
                                        size="small"

                                        variant="outlined"

                                        disabled={busy}

                                        startIcon={
                                            <VisibilityRounded />
                                        }

                                        onClick={() =>
                                            void viewInventories(
                                                shelf.code
                                            )
                                        }

                                        sx={
                                            actionButtonStyle
                                        }
                                    >
                                        View all
                                    </Button>
                                )
                            }
                        >
                            {shelfInventories.length > 0 ? (
                                <Stack spacing={2}>

                                    <Stack
                                        direction="row"

                                        spacing={1}

                                        useFlexGap

                                        flexWrap="wrap"
                                    >
                                        <Chip
                                            size="small"

                                            variant="outlined"

                                            label={
                                                `${inventoryStats.uniqueSuppliers} suppliers`
                                            }
                                        />

                                        <Chip
                                            size="small"

                                            variant="outlined"

                                            label={
                                                `${inventoryStats.uniqueBatches} batches`
                                            }
                                        />

                                        <Chip
                                            size="small"

                                            variant="outlined"

                                            label={
                                                `${inventoryStats.uniqueMaterials} SKUs`
                                            }
                                        />
                                    </Stack>

                                    <Divider />

                                    {
                                        shelfInventories.length === 1
                                            ? (
                                                <LocationInventoryPanel
                                                    inventory={
                                                        shelfInventories[0]
                                                    }
                                                />
                                            )
                                            : (
                                                <LocationInventoriesPanel
                                                    inventories={
                                                        shelfInventories
                                                    }
                                                />
                                            )
                                    }

                                    {
                                        shelf &&
                                        shelfInventories.length === 1 && (
                                            <>
                                                <Divider />

                                                <Stack
                                                    direction="row"

                                                    spacing={1}

                                                    useFlexGap

                                                    flexWrap="wrap"
                                                >
                                                    <Button
                                                        size="small"

                                                        variant="outlined"

                                                        disabled={
                                                            busy ||
                                                            !canModifyInventory
                                                        }

                                                        startIcon={
                                                            <EditRounded />
                                                        }

                                                        onClick={() =>
                                                            void editInventory(
                                                                shelf.code,

                                                                shelfInventories[0]
                                                            )
                                                        }

                                                        sx={
                                                            actionButtonStyle
                                                        }
                                                    >
                                                        Edit inventory
                                                    </Button>

                                                    <Button
                                                        size="small"

                                                        variant="outlined"

                                                        color="error"

                                                        disabled={
                                                            busy ||
                                                            !canModifyInventory
                                                        }

                                                        startIcon={
                                                            <DeleteOutlineRounded />
                                                        }

                                                        onClick={() =>
                                                            void deleteInventory(
                                                                shelfInventories[0]
                                                            )
                                                        }

                                                        sx={
                                                            actionButtonStyle
                                                        }
                                                    >
                                                        Remove inventory
                                                    </Button>
                                                </Stack>
                                            </>
                                        )
                                    }
                                </Stack>
                            ) : (
                                <Stack
                                    spacing={1}

                                    alignItems="center"

                                    sx={{
                                        py: 3,

                                        textAlign: "center",
                                    }}
                                >
                                    <Inventory2Rounded
                                        sx={{
                                            fontSize: 42,

                                            color:
                                                "text.disabled",
                                        }}
                                    />

                                    <Typography
                                        variant="subtitle2"

                                        fontWeight={750}
                                    >
                                        No inventory records
                                    </Typography>

                                    <Typography
                                        variant="body2"

                                        color="text.secondary"
                                    >
                                        {
                                            shelf
                                                ? "No inventory is currently assigned to this rack."

                                                : "Assign a rack to this location to manage its inventory."
                                        }
                                    </Typography>

                                    {shelf && (
                                        <Button
                                            size="small"

                                            variant="contained"

                                            disabled={
                                                busy ||
                                                !canModifyInventory
                                            }

                                            startIcon={
                                                <AddBoxRounded />
                                            }

                                            onClick={() =>
                                                void bindInventory(
                                                    shelf.code
                                                )
                                            }

                                            sx={{
                                                ...actionButtonStyle,

                                                mt: 1,
                                            }}
                                        >
                                            Assign inventory
                                        </Button>
                                    )}
                                </Stack>
                            )}
                        </IntelligenceSection>


                        {/* =================================
                            37. TRANSPORT TASK INTELLIGENCE
                           ================================= */}

                        <IntelligenceSection
                            title="Transport operations"

                            description="Incoming and outgoing warehouse movements"

                            icon={
                                <LocalShippingRounded />
                            }

                            action={
                                canViewTasks && (
                                    <Button
                                        size="small"

                                        variant="outlined"

                                        disabled={busy}

                                        startIcon={
                                            <VisibilityRounded />
                                        }

                                        onClick={() =>
                                            void viewTask()
                                        }

                                        sx={
                                            actionButtonStyle
                                        }
                                    >
                                        View tasks
                                    </Button>
                                )
                            }
                        >
                            <Stack spacing={1.5}>
                                <Box
                                    sx={{
                                        display: "grid",

                                        gridTemplateColumns:
                                            "repeat(2, minmax(0, 1fr))",

                                        gap: 1.25,
                                    }}
                                >
                                    <MetricCard
                                        title="Incoming"

                                        value={
                                            incomingTasks.length
                                        }

                                        description="Destination tasks"

                                        icon={
                                            <ArrowDownwardRounded />
                                        }

                                        color={
                                            darkMode
                                                ? "#34D399"
                                                : "#059669"
                                        }
                                    />

                                    <MetricCard
                                        title="Outgoing"

                                        value={
                                            outgoingTasks.length
                                        }

                                        description="Origin tasks"

                                        icon={
                                            <ArrowUpwardRounded />
                                        }

                                        color={
                                            darkMode
                                                ? "#60A5FA"
                                                : "#2563EB"
                                        }
                                    />
                                </Box>

                                {!canViewTasks && (
                                    <Alert
                                        severity="success"

                                        variant="outlined"

                                        sx={{
                                            borderRadius: 2,
                                        }}
                                    >
                                        No transport tasks
                                        are currently associated
                                        with this location or
                                        its assigned rack.
                                    </Alert>
                                )}

                                {
                                    shelf &&
                                    canTransferShelf && (
                                        <Button
                                            fullWidth

                                            variant="contained"

                                            disabled={busy}

                                            startIcon={
                                                <LocalShippingRounded />
                                            }

                                            onClick={() =>
                                                void transferShelf(
                                                    shelf.code
                                                )
                                            }

                                            sx={
                                                actionButtonStyle
                                            }
                                        >
                                            Create rack transfer
                                        </Button>
                                    )
                                }
                            </Stack>
                        </IntelligenceSection>


                        {/* =================================
                            38. DATA SOURCE INFORMATION
                           ================================= */}

                        <Stack
                            direction="row"

                            spacing={0.75}

                            alignItems="flex-start"

                            sx={{
                                px: 0.5,
                            }}
                        >
                            <InfoOutlined
                                sx={{
                                    fontSize: 17,

                                    color:
                                        "text.secondary",

                                    mt: 0.2,
                                }}
                            />

                            <Typography
                                variant="caption"

                                color="text.secondary"
                            >
                                Information is derived from
                                the current warehouse application
                                state. Inventory availability,
                                task authorization and permanent
                                changes should be validated by
                                the connected WMS.
                            </Typography>
                        </Stack>

                    </Stack>
                )}
            </DialogContent>


            {/* =============================================
                39. DIALOG ACTION FOOTER
               ============================================= */}

            <DialogActions
                sx={{
                    px: 2.5,

                    py: 1.5,

                    borderTop:
                        `1px solid ${theme.palette.divider}`,

                    bgcolor:
                        "background.paper",

                    gap: 1,

                    flexWrap: "wrap",
                }}
            >
                <Stack
                    direction="row"

                    spacing={1}

                    alignItems="center"

                    sx={{
                        flex: 1,
                    }}
                >
                    {busy ? (
                        <>
                            <CircularProgress
                                size={16}
                            />

                            <Typography
                                variant="caption"

                                color="text.secondary"
                            >
                                Processing request...
                            </Typography>
                        </>
                    ) : (
                        <>
                            <WarehouseRounded
                                sx={{
                                    fontSize: 17,

                                    color:
                                        "text.secondary",
                                }}
                            />

                            <Typography
                                variant="caption"

                                color="text.secondary"
                            >
                                WCM Intelligence
                            </Typography>
                        </>
                    )}
                </Stack>

                <Button
                    variant="outlined"

                    color="inherit"

                    onClick={() => onClose()}

                    sx={
                        actionButtonStyle
                    }
                >
                    Close
                </Button>
            </DialogActions>

        </Dialog>
    );
}


/* =========================================================
   40. SINGLE INVENTORY RECORD PANEL
   ========================================================= */

function LocationInventoryPanel({
    inventory,
}: {
    inventory: InventoryMapModel;
}) {
    const quantity =
        getQuantity(inventory.qty);

    const status =
        getEnglishInventoryStatus(
            inventory.status
        );

    return (
        <Stack spacing={1.5}>

            <Stack
                direction="row"

                spacing={1.25}

                alignItems="center"
            >
                <Box
                    sx={{
                        width: 44,

                        height: 44,

                        flexShrink: 0,

                        display: "grid",

                        placeItems: "center",

                        borderRadius: 2.5,

                        bgcolor: "action.hover",

                        color: "primary.main",
                    }}
                >
                    <QrCode2Rounded />
                </Box>

                <Box sx={{ minWidth: 0 }}>
                    <Typography
                        variant="caption"

                        color="text.secondary"
                    >
                        Container identifier
                    </Typography>

                    <Typography
                        variant="subtitle1"

                        fontWeight={800}

                        sx={{
                            overflowWrap:
                                "anywhere",
                        }}
                    >
                        {inventory.code}
                    </Typography>
                </Box>
            </Stack>

            <Divider />

            <Stack
                divider={
                    <Divider flexItem />
                }
            >
                <DetailRow
                    label="Container code"

                    value={
                        inventory.code
                    }
                />

                <DetailRow
                    label="Material / SKU"

                    value={
                        getDisplayName(
                            inventory.materialCode,

                            inventory.materialName
                        )
                    }
                />

                <DetailRow
                    label="Supplier"

                    value={
                        getDisplayName(
                            inventory.supplierCode,

                            inventory.supplierName
                        )
                    }
                />

                <DetailRow
                    label="Batch number"

                    value={
                        displayValue(
                            inventory.batchNo
                        )
                    }
                />

                <DetailRow
                    label="Quantity"

                    value={
                        <Typography
                            variant="h6"

                            fontWeight={800}

                            color="primary.main"
                        >
                            {
                                quantity === null
                                    ? "Unavailable"

                                    : formatNumber(
                                        quantity
                                    )
                            }
                        </Typography>
                    }
                />

                <DetailRow
                    label="Inventory status"

                    value={
                        <Chip
                            size="small"

                            variant="outlined"

                            label={status}

                            sx={{
                                fontWeight: 650,
                            }}
                        />
                    }
                />
            </Stack>
        </Stack>
    );
}


/* =========================================================
   41. MULTIPLE INVENTORY RECORDS PANEL

   Groups inventory by material and displays actual
   quantities, container counts and batch counts.
   ========================================================= */

function LocationInventoriesPanel({
    inventories,
}: {
    inventories: InventoryMapModel[];
}) {
    const theme = useTheme();

    const groups =
        useMemo(
            () =>
                Array.from(
                    groupByMaterial(
                        inventories
                    )
                ),
            [inventories]
        );

    return (
        <Stack spacing={1.25}>
            <Stack
                direction="row"

                spacing={1}

                alignItems="center"
            >
                <LayersRounded
                    sx={{
                        fontSize: 19,

                        color: "primary.main",
                    }}
                />

                <Typography
                    variant="subtitle2"

                    fontWeight={800}
                >
                    Inventory by material
                </Typography>
            </Stack>

            {
                groups.map(
                    ([materialCode, records]) => {
                        if (records.length === 0) {
                            return null;
                        }

                        let quantity = 0;

                        let invalidQuantity = false;

                        const batches =
                            new Set<string>();

                        for (
                            const inventory
                            of records
                        ) {
                            const value =
                                getQuantity(
                                    inventory.qty
                                );

                            if (value === null) {
                                invalidQuantity = true;
                            } else {
                                quantity += value;
                            }

                            if (inventory.batchNo) {
                                batches.add(
                                    String(
                                        inventory.batchNo
                                    )
                                );
                            }
                        }

                        const materialName =
                            records[0].materialName;

                        return (
                            <Paper
                                key={materialCode}

                                variant="outlined"

                                sx={{
                                    p: 1.5,

                                    borderRadius: 2.5,

                                    bgcolor: alpha(
                                        theme.palette.primary.main,
                                        0.025
                                    ),
                                }}
                            >
                                <Stack spacing={1.25}>
                                    <Stack
                                        direction="row"

                                        spacing={1}

                                        alignItems="center"
                                    >
                                        <Box
                                            sx={{
                                                width: 38,

                                                height: 38,

                                                flexShrink: 0,

                                                display: "grid",

                                                placeItems: "center",

                                                borderRadius: 2,

                                                bgcolor: alpha(
                                                    theme.palette.primary.main,
                                                    0.1
                                                ),

                                                color:
                                                    "primary.main",
                                            }}
                                        >
                                            <CategoryRounded />
                                        </Box>

                                        <Box
                                            sx={{
                                                flex: 1,

                                                minWidth: 0,
                                            }}
                                        >
                                            <Typography
                                                variant="body2"

                                                fontWeight={750}

                                                sx={{
                                                    overflowWrap:
                                                        "anywhere",
                                                }}
                                            >
                                                {
                                                    getDisplayName(
                                                        materialCode,

                                                        materialName
                                                    )
                                                }
                                            </Typography>

                                            <Typography
                                                variant="caption"

                                                color="text.secondary"
                                            >
                                                SKU: {materialCode}
                                            </Typography>
                                        </Box>
                                    </Stack>

                                    <Divider />

                                    <Box
                                        sx={{
                                            display: "grid",

                                            gridTemplateColumns:
                                                "repeat(3, minmax(0, 1fr))",

                                            gap: 1,
                                        }}
                                    >
                                        <Box>
                                            <Typography
                                                variant="caption"

                                                color="text.secondary"
                                            >
                                                Quantity
                                            </Typography>

                                            <Typography
                                                variant="h6"

                                                fontWeight={800}

                                                color="primary.main"
                                            >
                                                {
                                                    invalidQuantity
                                                        ? "Partial"

                                                        : formatNumber(
                                                            quantity
                                                        )
                                                }
                                            </Typography>

                                            {invalidQuantity && (
                                                <Typography
                                                    variant="caption"

                                                    color="text.secondary"
                                                >
                                                    {
                                                        formatNumber(
                                                            quantity
                                                        )
                                                    } recorded
                                                </Typography>
                                            )}
                                        </Box>

                                        <Box>
                                            <Typography
                                                variant="caption"

                                                color="text.secondary"
                                            >
                                                Containers
                                            </Typography>

                                            <Typography
                                                variant="h6"

                                                fontWeight={800}
                                            >
                                                {
                                                    formatNumber(
                                                        records.length
                                                    )
                                                }
                                            </Typography>
                                        </Box>

                                        <Box>
                                            <Typography
                                                variant="caption"

                                                color="text.secondary"
                                            >
                                                Batches
                                            </Typography>

                                            <Typography
                                                variant="h6"

                                                fontWeight={800}
                                            >
                                                {
                                                    formatNumber(
                                                        batches.size
                                                    )
                                                }
                                            </Typography>
                                        </Box>
                                    </Box>
                                </Stack>
                            </Paper>
                        );
                    }
                )
            }
        </Stack>
    );
}