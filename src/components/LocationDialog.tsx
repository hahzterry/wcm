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
    InfoOutlined,
    VideocamRounded,
} from "@mui/icons-material";

import {
    useAtomValue,
    useStore,
} from "jotai";

import { enqueueSnackbar } from "notistack";

import { LocationVideoReel } from "./LocationVideoReel";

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

import { getShelfModels } from "../types/location";

import {
    getInventoryStatusName,
    transportTaskStatuses,
} from "../types/enums";

import {
    type InventoryMapModel,
} from "../types/inventory";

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
   LOCATION INTELLIGENCE CENTER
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
    | "reserved"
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

const numberFormatter = new Intl.NumberFormat(
    "en-US",
    {
        maximumFractionDigits: 3,
    }
);

function formatNumber(value: number): string {
    return Number.isFinite(value)
        ? numberFormatter.format(value)
        : "—";
}

function displayValue(value: unknown): string {

    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return "Not assigned";
    }

    if (Array.isArray(value)) {
        return value.length
            ? value.join(", ")
            : "Not assigned";
    }

    return String(value);
}

function getQuantity(value: unknown): number | null {

    if (
        typeof value !== "number" &&
        typeof value !== "string"
    ) {
        return null;
    }

    if (
        typeof value === "string" &&
        value.trim() === ""
    ) {
        return null;
    }

    const quantity = Number(value);

    return Number.isFinite(quantity) &&
        quantity >= 0
        ? quantity
        : null;
}


/* =========================================================
   3. INVENTORY STATUS TRANSLATIONS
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

    const original = getInventoryStatusName(status);

    if (
        original === null ||
        original === undefined ||
        original === ""
    ) {
        return "Unknown";
    }

    const label = String(original).trim();

    if (
        Object.prototype.hasOwnProperty.call(
            INVENTORY_STATUS_TRANSLATIONS,
            label
        )
    ) {
        return INVENTORY_STATUS_TRANSLATIONS[label];
    }

    if (/\p{Script=Han}/u.test(label)) {
        return `Status ${String(status)}`;
    }

    return label;
}


/* =========================================================
   4. ACTIVE TRANSPORT STATUS
   ========================================================= */

function isActiveTask(status: number): boolean {

    return (
        status === transportTaskStatuses.pending ||
        status === transportTaskStatuses.executing ||
        status === transportTaskStatuses.renewable ||
        status === transportTaskStatuses.exceptional
    );

}


/* =========================================================
   5. LOCATION STATUS CONFIGURATION
   ========================================================= */

function getStatusConfiguration(
    status: OperationalStatus,
    darkMode: boolean
): StatusConfiguration {

    switch (status) {

        case "available":
            return {
                label: "Available",
                description:
                    "No rack or active transport task is currently assigned to this location.",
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

        case "reserved":
            return {
                label: "Reserved",
                description:
                    "An incoming transport task is associated with this location.",
                color: darkMode
                    ? "#FBBF24"
                    : "#D97706",
                icon: <LockRounded />,
            };

        case "in-transit":
            return {
                label: "Transport activity",
                description:
                    "An active warehouse movement is associated with this location or rack.",
                color: darkMode
                    ? "#C4B5FD"
                    : "#7C3AED",
                icon: <LocalShippingRounded />,
            };

        case "exception":
            return {
                label: "Exception",
                description:
                    "A disabled rack, conflicting assignment or transport exception requires attention.",
                color: darkMode
                    ? "#F87171"
                    : "#DC2626",
                icon: <WarningAmberRounded />,
            };

        case "disabled":
            return {
                label: "Disabled",
                description:
                    "This storage location is disabled for normal warehouse operations.",
                color: darkMode
                    ? "#94A3B8"
                    : "#64748B",
                icon: <BlockRounded />,
            };

        default:
            return {
                label: "Unavailable",
                description:
                    "The requested storage location could not be found.",
                color: darkMode
                    ? "#FBBF24"
                    : "#D97706",
                icon: <WarningAmberRounded />,
            };
    }
}


/* =========================================================
   6. METRIC CARD
   ========================================================= */

function MetricCard({
    title,
    value,
    description,
    icon,
    color,
}: MetricCardProps) {

    return (

        <Paper
            variant="outlined"
            sx={{
                p: 1.75,
                minWidth: 0,
                borderRadius: 3,
                bgcolor: alpha(color, 0.045),
                borderColor: alpha(color, 0.22),
            }}
        >

            <Stack spacing={1}>

                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                >

                    <Box
                        sx={{
                            width: 34,
                            height: 34,
                            display: "grid",
                            placeItems: "center",
                            flexShrink: 0,
                            borderRadius: 2,
                            bgcolor: alpha(color, 0.12),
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
                        overflowWrap: "anywhere",
                        fontVariantNumeric: "tabular-nums",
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
   7. DETAIL ROW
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
                gap: 1,
                py: 1,
            }}
        >

            <Typography
                variant="body2"
                color="text.secondary"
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
   8. INTELLIGENCE SECTION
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
                flexWrap="wrap"
                useFlexGap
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
                        flexShrink: 0,
                    }}
                >
                    {icon}
                </Box>

                <Box sx={{ flex: 1, minWidth: 0 }}>

                    <Typography
                        variant="subtitle1"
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
   9. STATUS CHIPS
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
        />

    );

}


/* =========================================================
   10. BUTTON STYLES
   ========================================================= */

const actionButtonStyle = {
    borderRadius: 2,
    textTransform: "none",
    fontWeight: 700,
    boxShadow: "none",
    minHeight: 38,
};


/* =========================================================
   11. READ CURRENT LOCATION DATA

   Used to recheck warehouse conditions immediately
   before performing an action.
   ========================================================= */

function readLocationContext(
    store: ReturnType<typeof useStore>,
    locationCode: string
) {

    const locations = store.get(mapLocationsAtom);

    const shelves = store.get(shelvesAtom);

    const tasks = store.get(transportTasksAtom);

    const location = locations.find(
        (item) => item.code === locationCode
    );

    const assignedShelves = shelves.filter(
        (item) => item.locationCode === locationCode
    );

    const shelf = assignedShelves[0];

    const activeTasks = tasks.filter(
        (task) => isActiveTask(task.status)
    );

    const locationTasks = activeTasks.filter(
        (task) =>
            task.startLocationCode === locationCode ||
            task.endLocationCode === locationCode
    );

    const assignedShelfCodes = new Set(
        assignedShelves.map((item) => item.code)
    );

    const shelfTasks = activeTasks.filter(
        (task) => assignedShelfCodes.has(task.shelfCode)
    );

    const hasTransportActivity =
        locationTasks.length > 0 ||
        shelfTasks.length > 0;

    const conflictingAssignment =
        assignedShelves.length > 1;

    const canModifyInventory = Boolean(
        location?.enabled &&
        shelf?.enabled &&
        !hasTransportActivity &&
        !conflictingAssignment
    );

    return {
        location,
        shelf,
        locationTasks,
        shelfTasks,
        hasTransportActivity,
        conflictingAssignment,
        canModifyInventory,
    };

}


/* =========================================================
   12. DIALOG WRAPPER

   Mounts the location panel only when open.
   Prevents previous location state from leaking
   into another location dialog.
   ========================================================= */

export function LocationDialog(props: Props) {

    if (!props.open) {
        return null;
    }

    return (

        <LocationDialogContent
            key={props.payload.code}
            {...props}
        />

    );

}


/* =========================================================
   13. MAIN LOCATION INTELLIGENCE DIALOG
   ========================================================= */

function LocationDialogContent({
    open,
    payload,
    onClose,
}: Props) {

    const theme = useTheme();

    const darkMode = theme.palette.mode === "dark";

    const dialog = useDialog();

    const store = useStore();

    const locationCode = payload.code;


    /* =====================================================
       14. WAREHOUSE STORE
       ===================================================== */

    const locations = useAtomValue(mapLocationsAtom);

    const shelves = useAtomValue(shelvesAtom);

    const inventories = useAtomValue(inventoriesAtom);

    const tasks = useAtomValue(transportTasksAtom);


    /* =====================================================
       15. ACTION STATE
       ===================================================== */

    const actionLockRef = useRef(false);

    const [activeAction, setActiveAction] =
        useState<ActionName | null>(null);

    const busy = activeAction !== null;


    /* =====================================================
       16. LOCATION DATA
       ===================================================== */

    const location = useMemo(
        () =>
            locations.find(
                (item) => item.code === locationCode
            ),
        [locations, locationCode]
    );

    const assignedShelves = useMemo(
        () =>
            shelves.filter(
                (item) =>
                    item.locationCode === locationCode
            ),
        [shelves, locationCode]
    );

    const shelf = assignedShelves[0];

    const conflictingAssignment =
        assignedShelves.length > 1;

    const shelfInventories = useMemo(
        () =>
            shelf
                ? inventories.filter(
                    (item) =>
                        item.shelfCode === shelf.code
                )
                : [],
        [inventories, shelf]
    );


    /* =====================================================
       17. TRANSPORT INTELLIGENCE
       ===================================================== */

    const activeTasks = useMemo(
        () =>
            tasks.filter(
                (task) => isActiveTask(task.status)
            ),
        [tasks]
    );

    const locationTasks = useMemo(
        () =>
            activeTasks.filter(
                (task) =>
                    task.startLocationCode ===
                        locationCode ||
                    task.endLocationCode ===
                        locationCode
            ),
        [activeTasks, locationCode]
    );

    const incomingTasks = useMemo(
        () =>
            locationTasks.filter(
                (task) =>
                    task.endLocationCode ===
                    locationCode
            ),
        [locationTasks, locationCode]
    );

    const outgoingTasks = useMemo(
        () =>
            locationTasks.filter(
                (task) =>
                    task.startLocationCode ===
                    locationCode
            ),
        [locationTasks, locationCode]
    );

    const shelfTasks = useMemo(
        () => {

            const codes = new Set(
                assignedShelves.map(
                    (item) => item.code
                )
            );

            return activeTasks.filter(
                (task) => codes.has(task.shelfCode)
            );

        },
        [activeTasks, assignedShelves]
    );

    const relatedTasks = useMemo(
        () =>
            Array.from(
                new Map(
                    [
                        ...locationTasks,
                        ...shelfTasks,
                    ].map(
                        (task) =>
                            [task.code, task] as const
                    )
                ).values()
            ),
        [locationTasks, shelfTasks]
    );

    const locationLocked =
        locationTasks.length > 0;

    const shelfLocked =
        shelfTasks.length > 0;

    const hasTransportActivity =
        relatedTasks.length > 0;

    const hasTransportException =
        relatedTasks.some(
            (task) =>
                task.status ===
                transportTaskStatuses.exceptional
        );


    /* =====================================================
       18. INVENTORY STATISTICS
       ===================================================== */

    const inventoryStats = useMemo(() => {

        let totalQuantity = 0;

        let invalidQuantityCount = 0;

        const materials = new Set<string>();

        const suppliers = new Set<string>();

        const batches = new Set<string>();

        for (const inventory of shelfInventories) {

            const quantity = getQuantity(
                inventory.qty
            );

            if (quantity === null) {

                invalidQuantityCount++;

            } else {

                totalQuantity += quantity;

            }

            if (inventory.materialCode) {
                materials.add(inventory.materialCode);
            }

            if (inventory.supplierCode) {
                suppliers.add(inventory.supplierCode);
            }

            if (inventory.batchNo) {
                batches.add(
                    String(inventory.batchNo)
                );
            }

        }

        return {
            totalQuantity,
            invalidQuantityCount,
            containers: shelfInventories.length,
            uniqueMaterials: materials.size,
            uniqueSuppliers: suppliers.size,
            uniqueBatches: batches.size,
        };

    }, [shelfInventories]);


    /* =====================================================
       19. OPERATIONAL STATUS
       ===================================================== */

    const operationalStatus: OperationalStatus =
        !location
            ? "unknown"
            : !location.enabled
                ? "disabled"
                : conflictingAssignment ||
                  hasTransportException ||
                  (shelf && !shelf.enabled)
                    ? "exception"
                    : outgoingTasks.length > 0
                        ? "in-transit"
                        : incomingTasks.length > 0
                            ? "reserved"
                            : hasTransportActivity
                                ? "in-transit"
                                : shelf
                                    ? "occupied"
                                    : "available";

    const status = getStatusConfiguration(
        operationalStatus,
        darkMode
    );


    /* =====================================================
       20. OPERATIONAL GUARDS

       These protect the local interface.
       Server-side authorization is still required.
       ===================================================== */

    const canReceiveShelf = Boolean(
        location?.enabled &&
        !shelf &&
        !hasTransportActivity
    );

    const canTransferShelf = Boolean(
        location?.enabled &&
        shelf?.enabled &&
        !hasTransportActivity &&
        !conflictingAssignment
    );

    const canEditLocation = Boolean(
        location &&
        !hasTransportActivity &&
        !conflictingAssignment
    );

    const canEditShelf = Boolean(
        shelf &&
        !hasTransportActivity &&
        !conflictingAssignment
    );

    const canModifyInventory = Boolean(
        location?.enabled &&
        shelf?.enabled &&
        !hasTransportActivity &&
        !conflictingAssignment
    );

    const canViewTasks =
        relatedTasks.length > 0;


    /* =====================================================
       21. CLOSE DIALOG
       ===================================================== */

    const handleClose = async (): Promise<void> => {

        if (actionLockRef.current) {
            return;
        }

        try {

            await onClose();

        } catch (error) {

            console.error(
                "Unable to close location dialog:",
                error
            );

            enqueueSnackbar(
                "Unable to close the location panel.",
                {
                    variant: "error",
                }
            );

        }

    };


    /* =====================================================
       22. CENTRAL ACTION EXECUTION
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
                `[WCM Intelligence] ${action} failed:`,
                error
            );

            enqueueSnackbar(
                error instanceof Error
                    ? error.message
                    : "Unable to complete the warehouse action.",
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
       23. CREATE OUTBOUND TRANSPORT TASK
       ===================================================== */

    const transferShelf = async () => {

        await runAction(
            "transfer",
            async () => {

                const current = readLocationContext(
                    store,
                    locationCode
                );

                if (
                    !current.location?.enabled ||
                    !current.shelf?.enabled ||
                    current.hasTransportActivity ||
                    current.conflictingAssignment
                ) {
                    throw new Error(
                        "This rack is no longer available for transfer."
                    );
                }

                await dialog.open(
                    TransportTaskCreationDialog,
                    {
                        shelfCode: current.shelf.code,
                    }
                );

            }
        );

    };


    /* =====================================================
       24. CREATE INBOUND TRANSPORT TASK
       ===================================================== */

    const transferShelfToHere = async () => {

        await runAction(
            "receive",
            async () => {

                const current = readLocationContext(
                    store,
                    locationCode
                );

                if (
                    !current.location?.enabled ||
                    current.shelf ||
                    current.hasTransportActivity
                ) {
                    throw new Error(
                        "This location is no longer available."
                    );
                }

                await dialog.open(
                    TransportTaskCreationDialog,
                    {
                        toLocationCode: locationCode,
                    }
                );

            }
        );

    };


    /* =====================================================
       25. VIEW TRANSPORT TASKS
       ===================================================== */

    const viewTasks = async () => {

        await runAction(
            "tasks",
            async () => {

                const current = readLocationContext(
                    store,
                    locationCode
                );

                const currentTasks = Array.from(
                    new Map(
                        [
                            ...current.locationTasks,
                            ...current.shelfTasks,
                        ].map(
                            (task) =>
                                [task.code, task] as const
                        )
                    ).values()
                );

                if (!currentTasks.length) {

                    enqueueSnackbar(
                        "No active transport tasks found.",
                        {
                            variant: "info",
                        }
                    );

                    return;

                }

                if (currentTasks.length === 1) {

                    await dialog.open(
                        TransportTaskDetailDialog,
                        {
                            code: currentTasks[0].code,
                        }
                    );

                } else {

                    await dialog.open(
                        TransportTasksDialog,
                        {
                            status:
                                transportTaskStatuses.executing,

                            title:
                                `Transport tasks for ${locationCode}`,

                            tasks: currentTasks,
                        }
                    );

                }

            }
        );

    };


    /* =====================================================
       26. ADD INVENTORY
       ===================================================== */

    const bindInventory = async () => {

        await runAction(
            "add-inventory",
            async () => {

                const current = readLocationContext(
                    store,
                    locationCode
                );

                if (
                    !current.canModifyInventory ||
                    !current.shelf
                ) {
                    throw new Error(
                        "Inventory changes are currently restricted."
                    );
                }

                await dialog.open(
                    InventoryEditDialog,
                    {
                        shelfCode: current.shelf.code,
                    }
                );

            }
        );

    };


    /* =====================================================
       27. EDIT INVENTORY
       ===================================================== */

    const editInventory = async (
        inventory: InventoryMapModel
    ) => {

        await runAction(
            "edit-inventory",
            async () => {

                const current = readLocationContext(
                    store,
                    locationCode
                );

                if (
                    !current.canModifyInventory ||
                    !current.shelf
                ) {
                    throw new Error(
                        "Inventory changes are currently restricted."
                    );
                }

                const currentInventory =
                    store.get(inventoriesAtom).find(
                        (item) =>
                            item.code === inventory.code &&
                            item.shelfCode ===
                                current.shelf?.code
                    );

                if (!currentInventory) {
                    throw new Error(
                        "The inventory record is no longer assigned to this rack."
                    );
                }

                await dialog.open(
                    InventoryEditDialog,
                    {
                        shelfCode: current.shelf.code,
                        inventory: currentInventory,
                    }
                );

            }
        );

    };


    /* =====================================================
       28. REMOVE INVENTORY
       ===================================================== */

    const deleteInventory = async (
        inventory: InventoryMapModel
    ) => {

        await runAction(
            "delete-inventory",
            async () => {

                const confirmed = await dialog.confirm(
                    `Remove inventory record ${inventory.code} from rack ${inventory.shelfCode}?`,
                    {
                        severity: "warning",
                    }
                );

                if (!confirmed) {
                    return;
                }

                const current = readLocationContext(
                    store,
                    locationCode
                );

                if (
                    !current.canModifyInventory ||
                    current.shelf?.code !==
                        inventory.shelfCode
                ) {
                    throw new Error(
                        "Warehouse conditions changed. Inventory removal is no longer available."
                    );
                }

                const matches = store
                    .get(inventoriesAtom)
                    .filter(
                        (item) =>
                            item.code === inventory.code &&
                            item.shelfCode ===
                                inventory.shelfCode
                    );

                if (matches.length !== 1) {
                    throw new Error(
                        "The inventory record is missing or has a conflicting identifier."
                    );
                }

                store.set(
                    inventoriesAtom,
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
                    "Inventory record removed from the current warehouse state.",
                    {
                        variant: "success",
                    }
                );

            }
        );

    };


    /* =====================================================
       29. VIEW INVENTORY
       ===================================================== */

    const viewInventories = async () => {

        await runAction(
            "view-inventory",
            async () => {

                const current = readLocationContext(
                    store,
                    locationCode
                );

                if (!current.shelf) {
                    throw new Error(
                        "No rack is assigned to this location."
                    );
                }

                await dialog.open(
                    InventoryDialog,
                    {
                        shelfCode: current.shelf.code,
                    }
                );

            }
        );

    };


    /* =====================================================
       30. EDIT RACK
       ===================================================== */

    const editShelf = async () => {

        await runAction(
            "edit-shelf",
            async () => {

                const current = readLocationContext(
                    store,
                    locationCode
                );

                if (
                    !current.shelf ||
                    current.hasTransportActivity ||
                    current.conflictingAssignment
                ) {
                    throw new Error(
                        "This rack cannot currently be edited."
                    );
                }

                await dialog.open(
                    ShelfEditionDialog,
                    {
                        shelf: current.shelf,
                    }
                );

            }
        );

    };


    /* =====================================================
       31. EDIT LOCATION
       ===================================================== */

    const editLocation = async () => {

        await runAction(
            "edit-location",
            async () => {

                const current = readLocationContext(
                    store,
                    locationCode
                );

                if (
                    !current.location ||
                    current.hasTransportActivity ||
                    current.conflictingAssignment
                ) {
                    throw new Error(
                        "This location cannot currently be edited."
                    );
                }

                await dialog.open(
                    LocationEditionDialog,
                    {
                        location: current.location,
                    }
                );

            }
        );

    };


    /* =====================================================
       32. LOCATION INTELLIGENCE INTERFACE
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
            slotProps={dialogSlotProps}
            sx={{
                "& .MuiDialog-paper": {
                    borderRadius: 4,
                    border: `1px solid ${theme.palette.divider}`,
                    boxShadow: darkMode
                        ? "0 24px 80px rgba(0,0,0,0.5)"
                        : "0 24px 80px rgba(15,23,42,0.18)",
                },
            }}
        >

            {/* LOCATION HEADER */}

            <DialogTitle
                sx={{
                    cursor: "move",
                    px: 2.5,
                    py: 2,
                    pr: 6,
                    background: darkMode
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
                            sx={{ fontSize: 30 }}
                        />

                    </Box>

                    <Box sx={{ minWidth: 0 }}>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                            fontWeight={800}
                            sx={{
                                letterSpacing: 1,
                                textTransform: "uppercase",
                            }}
                        >
                            WCM Intelligence
                        </Typography>

                        <Typography
                            variant="h5"
                            fontWeight={850}
                            sx={{
                                overflowWrap: "anywhere",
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
                close={handleClose}
            />


            {/* MAIN CONTENT */}

            <DialogContent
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

                {!location ? (

                    <Alert severity="warning">
                        Location {locationCode} could
                        not be found in the current
                        warehouse layout.
                    </Alert>

                ) : (

                    <Stack spacing={2}>


                        {/* OPERATIONAL STATUS */}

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
                                        color: status.color,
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
                                            color: status.color,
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


                        {/* INVENTORY METRICS */}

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
                                title="Recorded quantity"
                                value={
                                    conflictingAssignment
                                        ? "Review"
                                        : inventoryStats.invalidQuantityCount > 0
                                            ? "Partial"
                                            : inventoryStats.totalQuantity
                                }
                                description={
                                    conflictingAssignment
                                        ? "Multiple assigned racks"
                                        : inventoryStats.invalidQuantityCount > 0
                                            ? `${formatNumber(
                                                inventoryStats.totalQuantity
                                            )} valid quantity`
                                            : "Recorded inventory total"
                                }
                                icon={<Inventory2Rounded />}
                                color={
                                    darkMode
                                        ? "#60A5FA"
                                        : "#2563EB"
                                }
                            />

                            <MetricCard
                                title="Unique SKUs"
                                value={
                                    conflictingAssignment
                                        ? "Review"
                                        : inventoryStats.uniqueMaterials
                                }
                                description="Distinct material codes"
                                icon={<CategoryRounded />}
                                color={
                                    darkMode
                                        ? "#C4B5FD"
                                        : "#7C3AED"
                                }
                            />

                            <MetricCard
                                title="Inventory records"
                                value={
                                    conflictingAssignment
                                        ? "Review"
                                        : inventoryStats.containers
                                }
                                description="Assigned inventory labels"
                                icon={<QrCode2Rounded />}
                                color={
                                    darkMode
                                        ? "#34D399"
                                        : "#059669"
                                }
                            />

                            <MetricCard
                                title="Active tasks"
                                value={relatedTasks.length}
                                description="Related transport tasks"
                                icon={<LocalShippingRounded />}
                                color={
                                    darkMode
                                        ? "#FBBF24"
                                        : "#D97706"
                                }
                            />

                        </Box>


                        {/* OPERATIONAL WARNINGS */}

                        {!location.enabled && (

                            <Alert severity="warning">
                                This storage location is
                                disabled. Review its
                                configuration before
                                assigning inventory or
                                creating transport tasks.
                            </Alert>

                        )}

                        {shelf && !shelf.enabled && (

                            <Alert severity="error">
                                Rack {shelf.code} is
                                disabled and requires
                                operational review.
                            </Alert>

                        )}

                        {conflictingAssignment && (

                            <Alert severity="error">
                                Multiple racks are assigned
                                to this location:{" "}
                                {assignedShelves
                                    .map((item) => item.code)
                                    .join(", ")}.
                                Resolve the conflicting
                                assignments before making
                                inventory changes.
                            </Alert>

                        )}

                        {hasTransportException && (

                            <Alert severity="error">
                                An associated transport
                                task has an exception.
                                Review the task details.
                            </Alert>

                        )}

                        {hasTransportActivity && (

                            <Alert severity="info">
                                Active transport tasks are
                                associated with this location
                                or rack. Conflicting movements
                                and inventory changes are
                                temporarily restricted.
                            </Alert>

                        )}

                        {inventoryStats.invalidQuantityCount > 0 && (

                            <Alert severity="warning">
                                {inventoryStats.invalidQuantityCount}{" "}
                                inventory record(s) contain
                                missing or invalid quantities.
                                Review these records before
                                relying on the quantity total.
                            </Alert>

                        )}


                        {/* =================================
                            LOCATION VIDEO INTELLIGENCE

                            FIXED: The component is now
                            inside the returned JSX and
                            linked to the selected location.
                           ================================= */}

                        <IntelligenceSection
                            title="Location Video Intelligence"
                            description={
                                `Visual history for storage location ${locationCode}`
                            }
                            icon={<VideocamRounded />}
                            action={

                                <Chip
                                    size="small"
                                    label="Location Reels"
                                    color="primary"
                                    variant="outlined"
                                />

                            }
                        >

                            <Stack spacing={2}>

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    View or upload recordings
                                    associated with this
                                    specific storage location.
                                    Use location videos for
                                    inspections, inventory
                                    verification, damage
                                    reports and shift handoffs.
                                </Typography>

                                <LocationVideoReel
                                    key={locationCode}
                                    locationCode={locationCode}
                                />

                            </Stack>

                        </IntelligenceSection>


                        {/* STORAGE LOCATION DETAILS */}

                        <IntelligenceSection
                            title="Storage location"
                            description="Warehouse identifiers and location configuration"
                            icon={<LocationOnRounded />}
                            action={

                                <Button
                                    size="small"
                                    variant="outlined"
                                    disabled={
                                        busy ||
                                        !canEditLocation
                                    }
                                    startIcon={<EditRounded />}
                                    onClick={() =>
                                        void editLocation()
                                    }
                                    sx={actionButtonStyle}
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
                                    value={location.code}
                                />

                                <DetailRow
                                    label="Warehouse area"
                                    value={displayValue(
                                        location.areaCode
                                    )}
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
                                    value={displayValue(
                                        location.externalCode
                                    )}
                                />

                                <DetailRow
                                    label="Storage level"
                                    value={displayValue(
                                        location.level
                                    )}
                                />

                                <DetailRow
                                    label="Compatible rack models"
                                    value={displayValue(
                                        getShelfModels(location)
                                    )}
                                />

                                <DetailRow
                                    label="Map dimensions"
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


                        {/* STORAGE RACK */}

                        <IntelligenceSection
                            title="Storage rack"
                            description="Rack assignment and operational availability"
                            icon={<WarehouseRounded />}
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
                                            void editShelf()
                                        }
                                        sx={actionButtonStyle}
                                    >
                                        Edit
                                    </Button>

                                )

                            }
                        >

                            {conflictingAssignment ? (

                                <Alert severity="warning">
                                    Rack details are
                                    restricted until the
                                    conflicting assignments
                                    are resolved.
                                </Alert>

                            ) : shelf ? (

                                <Stack
                                    divider={
                                        <Divider flexItem />
                                    }
                                >

                                    <DetailRow
                                        label="Rack code"
                                        value={shelf.code}
                                    />

                                    <DetailRow
                                        label="Rack model"
                                        value={displayValue(
                                            shelf.model
                                        )}
                                    />

                                    <DetailRow
                                        label="Assigned location"
                                        value={displayValue(
                                            shelf.locationCode
                                        )}
                                    />

                                    <DetailRow
                                        label="Inventory records"
                                        value={
                                            inventoryStats.containers
                                        }
                                    />

                                    <DetailRow
                                        label="Active tasks"
                                        value={
                                            shelfTasks.length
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
                                            color: "text.disabled",
                                        }}
                                    />

                                    <Typography
                                        fontWeight={800}
                                    >
                                        No rack assigned
                                    </Typography>

                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                    >
                                        This location currently
                                        has no assigned rack.
                                    </Typography>

                                    <Button
                                        variant="contained"
                                        size="small"
                                        disabled={
                                            busy ||
                                            !canReceiveShelf
                                        }
                                        startIcon={
                                            <ArrowDownwardRounded />
                                        }
                                        onClick={() =>
                                            void transferShelfToHere()
                                        }
                                        sx={actionButtonStyle}
                                    >
                                        Move rack here
                                    </Button>

                                </Stack>

                            )}

                        </IntelligenceSection>


                        {/* INVENTORY INTELLIGENCE */}

                        <IntelligenceSection
                            title="Inventory intelligence"
                            description="Material, supplier, batch and inventory visibility"
                            icon={<Inventory2Rounded />}
                            action={

                                shelf &&
                                !conflictingAssignment && (

                                    <Button
                                        size="small"
                                        variant="outlined"
                                        disabled={busy}
                                        startIcon={
                                            <VisibilityRounded />
                                        }
                                        onClick={() =>
                                            void viewInventories()
                                        }
                                        sx={actionButtonStyle}
                                    >
                                        View all
                                    </Button>

                                )

                            }
                        >

                            {conflictingAssignment ? (

                                <Alert severity="warning">
                                    Resolve the conflicting
                                    rack assignments before
                                    managing inventory.
                                </Alert>

                            ) : (

                                <Stack spacing={2}>

                                    {shelfInventories.length > 0 ? (

                                        <>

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

                                            {shelfInventories.length === 1 ? (

                                                <>

                                                    <LocationInventoryPanel
                                                        inventory={
                                                            shelfInventories[0]
                                                        }
                                                    />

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
                                                                    shelfInventories[0]
                                                                )
                                                            }
                                                            sx={actionButtonStyle}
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
                                                            sx={actionButtonStyle}
                                                        >
                                                            Remove inventory
                                                        </Button>

                                                    </Stack>

                                                </>

                                            ) : (

                                                <LocationInventoriesPanel
                                                    inventories={
                                                        shelfInventories
                                                    }
                                                />

                                            )}

                                        </>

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
                                                    color: "text.disabled",
                                                }}
                                            />

                                            <Typography
                                                fontWeight={800}
                                            >
                                                No inventory records
                                            </Typography>

                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                            >
                                                {shelf
                                                    ? "No inventory is assigned to this rack."
                                                    : "Assign a rack to this location to manage inventory."}
                                            </Typography>

                                        </Stack>

                                    )}

                                    {shelf && (

                                        <Button
                                            variant="contained"
                                            size="small"
                                            disabled={
                                                busy ||
                                                !canModifyInventory
                                            }
                                            startIcon={
                                                <AddBoxRounded />
                                            }
                                            onClick={() =>
                                                void bindInventory()
                                            }
                                            sx={actionButtonStyle}
                                        >
                                            Assign inventory
                                        </Button>

                                    )}

                                </Stack>

                            )}

                        </IntelligenceSection>


                        {/* TRANSPORT OPERATIONS */}

                        <IntelligenceSection
                            title="Transport operations"
                            description="Incoming and outgoing warehouse movements"
                            icon={<LocalShippingRounded />}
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
                                            void viewTasks()
                                        }
                                        sx={actionButtonStyle}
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
                                    >
                                        No active transport
                                        tasks are associated
                                        with this location
                                        or its assigned rack.
                                    </Alert>

                                )}

                                {shelf && (

                                    <Button
                                        fullWidth
                                        variant="contained"
                                        disabled={
                                            busy ||
                                            !canTransferShelf
                                        }
                                        startIcon={
                                            <LocalShippingRounded />
                                        }
                                        onClick={() =>
                                            void transferShelf()
                                        }
                                        sx={actionButtonStyle}
                                    >
                                        Create rack transfer
                                    </Button>

                                )}

                            </Stack>

                        </IntelligenceSection>


                        {/* DATA SOURCE INFORMATION */}

                        <Stack
                            direction="row"
                            spacing={0.75}
                            alignItems="flex-start"
                            sx={{ px: 0.5 }}
                        >

                            <InfoOutlined
                                sx={{
                                    fontSize: 17,
                                    color: "text.secondary",
                                    mt: 0.2,
                                }}
                            />

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Information is derived from
                                the current warehouse
                                application state. Verify
                                physical inventory, units of
                                measure, warehouse permissions
                                and permanent changes through
                                the connected WMS.
                            </Typography>

                        </Stack>

                    </Stack>

                )}

            </DialogContent>


            {/* DIALOG FOOTER */}

            <DialogActions
                sx={{
                    px: 2.5,
                    py: 1.5,
                    borderTop:
                        `1px solid ${theme.palette.divider}`,
                    bgcolor: "background.paper",
                    gap: 1,
                    flexWrap: "wrap",
                }}
            >

                <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    sx={{ flex: 1 }}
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
                                    color: "text.secondary",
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
                    disabled={busy}
                    onClick={() =>
                        void handleClose()
                    }
                    sx={actionButtonStyle}
                >
                    Close
                </Button>

            </DialogActions>

        </Dialog>

    );

}


/* =========================================================
   33. SINGLE INVENTORY RECORD
   ========================================================= */

function LocationInventoryPanel({
    inventory,
}: {
    inventory: InventoryMapModel;
}) {

    const quantity = getQuantity(inventory.qty);

    const status = getEnglishInventoryStatus(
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
                    <Inventory2Rounded />
                </Box>

                <Box sx={{ minWidth: 0, flex: 1 }}>

                    <Typography
                        variant="subtitle1"
                        fontWeight={800}
                        sx={{
                            overflowWrap: "anywhere",
                        }}
                    >
                        {getDisplayName(
                            inventory.materialCode,
                            inventory.materialName
                        )}
                    </Typography>

                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        Inventory {inventory.code}
                    </Typography>

                </Box>

                <Chip
                    size="small"
                    label={status}
                    variant="outlined"
                />

            </Stack>

            <Divider />

            <Stack
                divider={
                    <Divider flexItem />
                }
            >

                <DetailRow
                    label="Inventory code"
                    value={inventory.code}
                />

                <DetailRow
                    label="Material code"
                    value={displayValue(
                        inventory.materialCode
                    )}
                />

                <DetailRow
                    label="Material name"
                    value={displayValue(
                        inventory.materialName
                    )}
                />

                <DetailRow
                    label="Supplier code"
                    value={displayValue(
                        inventory.supplierCode
                    )}
                />

                <DetailRow
                    label="Batch number"
                    value={displayValue(
                        inventory.batchNo
                    )}
                />

                <DetailRow
                    label="Assigned rack"
                    value={displayValue(
                        inventory.shelfCode
                    )}
                />

                <DetailRow
                    label="Quantity"
                    value={
                        quantity === null
                            ? "Invalid or unavailable"
                            : formatNumber(quantity)
                    }
                />

                <DetailRow
                    label="Inventory status"
                    value={status}
                />

            </Stack>

        </Stack>

    );

}


/* =========================================================
   34. GROUPED INVENTORY RECORDS
   ========================================================= */

function LocationInventoriesPanel({
    inventories,
}: {
    inventories: InventoryMapModel[];
}) {

    const theme = useTheme();

    const groups = useMemo(() => {

        const result = new Map<
            string,
            InventoryMapModel[]
        >();

        for (const inventory of inventories) {

            const materialCode =
                inventory.materialCode ||
                "Unassigned material";

            const existing =
                result.get(materialCode);

            if (existing) {

                existing.push(inventory);

            } else {

                result.set(
                    materialCode,
                    [inventory]
                );

            }

        }

        return Array.from(
            result.entries()
        ).sort(
            ([first], [second]) =>
                first.localeCompare(
                    second,
                    "en",
                    {
                        numeric: true,
                    }
                )
        );

    }, [inventories]);

    return (

        <Stack spacing={1.5}>

            {groups.map(
                ([materialCode, records]) => {

                    let quantity = 0;

                    let invalidQuantity = false;

                    const batches =
                        new Set<string>();

                    for (const inventory of records) {

                        const value = getQuantity(
                            inventory.qty
                        );

                        if (value === null) {

                            invalidQuantity = true;

                        } else {

                            quantity += value;

                        }

                        if (inventory.batchNo) {

                            batches.add(
                                String(inventory.batchNo)
                            );

                        }

                    }

                    const materialName =
                        records[0]?.materialName;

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
                                            color: "primary.main",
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
                                                overflowWrap: "anywhere",
                                            }}
                                        >
                                            {getDisplayName(
                                                materialCode,
                                                materialName ?? ""
                                            )}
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
                                            {invalidQuantity
                                                ? "Partial"
                                                : formatNumber(quantity)}
                                        </Typography>

                                        {invalidQuantity && (

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                {formatNumber(quantity)}{" "}
                                                valid quantity
                                            </Typography>

                                        )}

                                    </Box>

                                    <Box>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            Records
                                        </Typography>

                                        <Typography
                                            variant="h6"
                                            fontWeight={800}
                                        >
                                            {records.length}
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
                                            {batches.size}
                                        </Typography>

                                    </Box>

                                </Box>

                            </Stack>

                        </Paper>

                    );

                }
            )}

        </Stack>

    );

}

export default LocationDialog;