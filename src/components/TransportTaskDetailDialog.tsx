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
    Tooltip,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import {
    LocalShippingRounded,
    Inventory2Rounded,
    LocationOnRounded,
    ArrowForwardRounded,
    CheckCircleOutlineRounded,
    AccessTimeRounded,
    WarningAmberRounded,
    PlayArrowRounded,
    FlagRounded,
    SmartToyRounded,
    AssignmentRounded,
    RouteRounded,
    VisibilityRounded,
    BlockRounded,
    CloseRounded,
    InfoOutlined,
    ContentCopyRounded,
    ReplayRounded,
    RadioButtonUncheckedRounded,
    PersonOutlineRounded,
    ScheduleRounded,
} from "@mui/icons-material";

import {
    useRef,
    useState,
    type ReactNode,
} from "react";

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
    abortTask,
    canAbort,
    canContinue,
    canRepeat,
    canTriggerEnd,
    canTriggerStart,
    triggerTaskEnd,
    triggerTaskStart,
    type TransportTaskMapModel,
} from "../types/transportTask";

import {
    getSourceLocation,
    getTargetLocation,
} from "../types/utils";

import {
    selectedTasksAtom,
    shelvesAtom,
    transportTasksAtom,
} from "../store";

import {
    toYYYYMMDDHHmmss,
} from "../utils/datetime";

import {
    transportTaskStatuses,
} from "../types/enums";

import { dialogSlotProps } from "./props";
import { useDialog } from "../hooks/useDialog";
import { DialogCloseButton } from "./DialogCloseButton";


/* =========================================================
   WCM INTELLIGENCE
   TRANSPORT TRACKING CENTER

   Live task state
   Warehouse movement visualization
   AGV assignment
   Task lifecycle timeline
   Manual movement controls
   Exception management
   Operational safeguards
   ========================================================= */


/* =========================================================
   1. COMPONENT TYPES
   ========================================================= */

interface Payload extends OpenDialogOptions<void> {
    code: string;
}

type Props = DialogProps<Payload, void>;

type TaskAction =
    | "start"
    | "end"
    | "abort";

type StatusColor =
    | "default"
    | "primary"
    | "success"
    | "warning"
    | "error"
    | "secondary";

interface TaskStatusConfig {
    label: string;
    description: string;
    color: string;
    chipColor: StatusColor;
    icon: ReactNode;
}

interface DetailFieldProps {
    label: string;
    value: unknown;
    icon?: ReactNode;
}

interface MetricCardProps {
    label: string;
    value: unknown;
    icon: ReactNode;
    color: string;
}

interface TimelineItemProps {
    label: string;
    value: string;
    recorded: boolean;
    last?: boolean;
}

interface SectionHeaderProps {
    title: string;
    description?: string;
    icon: ReactNode;
    color: string;
}


/* =========================================================
   2. DISPLAY UTILITIES
   ========================================================= */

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


function formatTaskDate(
    value: Parameters<typeof toYYYYMMDDHHmmss>[0]
): string {
    if (value === null || value === undefined) {
        return "Not recorded";
    }

    try {
        const formatted = toYYYYMMDDHHmmss(value);

        if (
            !formatted ||
            /invalid|nan/i.test(String(formatted))
        ) {
            return "Not recorded";
        }

        return String(formatted);
    } catch {
        return "Not recorded";
    }
}


function hasRecordedDate(
    value: Parameters<typeof toYYYYMMDDHHmmss>[0]
): boolean {
    return formatTaskDate(value) !== "Not recorded";
}


/* =========================================================
   3. BUSINESS TYPE LOCALIZATION

   Translate known business type labels without changing
   the underlying task data or identifiers.
   ========================================================= */

const BUSINESS_TYPE_TRANSLATIONS: Record<string, string> = {
    "\u642c\u8fd0": "Transport",
    "\u642c\u8fd0\u4efb\u52a1": "Transport task",
    "\u8c03\u5ea6": "Dispatch",
    "\u8c03\u5ea6\u4efb\u52a1": "Dispatch task",
    "\u5165\u5e93": "Inbound",
    "\u51fa\u5e93": "Outbound",
    "\u79fb\u5e93": "Relocation",
    "\u76d8\u70b9": "Cycle count",
    "\u8865\u8d27": "Replenishment",
    "\u9000\u8d27": "Returns",
    "\u8f6c\u8fd0": "Transfer",
    "\u79fb\u4f4d": "Location transfer",
    "\u7a7a\u8f7d": "Empty movement",
    "\u56de\u5e93": "Return to storage",
};


function getBusinessTypeLabel(
    value: unknown
): string {
    const name = displayValue(
        value,
        "Unspecified transport type"
    );

    return BUSINESS_TYPE_TRANSLATIONS[name] ?? name;
}


/* =========================================================
   4. TASK STATUS CONFIGURATION
   ========================================================= */

function getTaskStatusConfig(
    status: number,
    darkMode: boolean
): TaskStatusConfig {

    if (status === transportTaskStatuses.pending) {
        return {
            label: "Pending",
            description: "Awaiting task execution.",
            color: darkMode ? "#CBD5E1" : "#475569",
            chipColor: "default",
            icon: <AccessTimeRounded />,
        };
    }

    if (status === transportTaskStatuses.executing) {
        return {
            label: "Executing",
            description: "The transport task is active.",
            color: darkMode ? "#34D399" : "#059669",
            chipColor: "success",
            icon: <LocalShippingRounded />,
        };
    }

    if (status === transportTaskStatuses.renewable) {
        return {
            label: "Renewable",
            description:
                "The task is in a renewable state. Review the available operational actions.",
            color: darkMode ? "#FBBF24" : "#B45309",
            chipColor: "warning",
            icon: <ReplayRounded />,
        };
    }

    if (status === transportTaskStatuses.exceptional) {
        return {
            label: "Exception",
            description:
                "The transport task requires operational review.",
            color: darkMode ? "#F87171" : "#DC2626",
            chipColor: "error",
            icon: <WarningAmberRounded />,
        };
    }

    return {
        label: `Status ${status}`,
        description:
            "Review the task status using the warehouse system.",
        color: darkMode ? "#94A3B8" : "#64748B",
        chipColor: "default",
        icon: <InfoOutlined />,
    };
}


/* =========================================================
   5. ACTION UTILITIES
   ========================================================= */

function getActionLabel(
    action: TaskAction
): string {
    switch (action) {
        case "start":
            return "Trigger start";

        case "end":
            return "Trigger completion";

        case "abort":
            return "Abort task";
    }
}


function isActionAllowed(
    task: TransportTaskMapModel,
    action: TaskAction
): boolean {
    switch (action) {
        case "start":
            return canTriggerStart(task);

        case "end":
            return canTriggerEnd(task);

        case "abort":
            return canAbort(task);
    }
}


function getConfirmationMessage(
    task: TransportTaskMapModel,
    action: TaskAction
): string {
    switch (action) {
        case "start":
            return (
                `Manually trigger the start of task ${task.code}? ` +
                "This will clear the rack's current location assignment. " +
                "Confirm that the physical movement has started."
            );

        case "end":
            return (
                `Manually complete task ${task.code}? ` +
                "This will assign the rack to the destination " +
                "and remove the task from the active task list. " +
                "Confirm that the rack has physically arrived."
            );

        case "abort":
            return (
                `Abort transport task ${task.code}? ` +
                "The task will be removed from the active task list. " +
                "Verify the physical rack location before continuing."
            );
    }
}


/* =========================================================
   6. REUSABLE SECTION HEADER
   ========================================================= */

function SectionHeader({
    title,
    description,
    icon,
    color,
}: SectionHeaderProps) {
    return (
        <Stack
            direction="row"
            alignItems="center"
            spacing={1.25}
        >
            <Box
                sx={{
                    width: 38,
                    height: 38,
                    flexShrink: 0,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: 2,
                    color,
                    bgcolor: alpha(color, 0.1),
                }}
            >
                {icon}
            </Box>

            <Box sx={{ minWidth: 0 }}>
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
        </Stack>
    );
}


/* =========================================================
   7. REUSABLE DETAIL FIELD
   ========================================================= */

function DetailField({
    label,
    value,
    icon,
}: DetailFieldProps) {
    return (
        <Stack
            direction="row"
            alignItems="flex-start"
            spacing={1}
            sx={{
                py: 0.8,
                minWidth: 0,
            }}
        >
            {icon && (
                <Box
                    sx={{
                        display: "flex",
                        color: "text.secondary",
                        mt: 0.25,
                        flexShrink: 0,

                        "& svg": {
                            fontSize: 18,
                        },
                    }}
                >
                    {icon}
                </Box>
            )}

            <Box sx={{ minWidth: 0 }}>
                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    {label}
                </Typography>

                <Typography
                    variant="body2"
                    fontWeight={700}
                    sx={{
                        overflowWrap: "anywhere",
                    }}
                >
                    {displayValue(value)}
                </Typography>
            </Box>
        </Stack>
    );
}


/* =========================================================
   8. OPERATIONAL METRIC CARD
   ========================================================= */

function MetricCard({
    label,
    value,
    icon,
    color,
}: MetricCardProps) {
    return (
        <Paper
            variant="outlined"
            elevation={0}
            sx={{
                p: 1.75,
                borderRadius: 2.5,
                minWidth: 0,
                borderColor: alpha(color, 0.2),
                bgcolor: alpha(color, 0.035),
            }}
        >
            <Stack spacing={0.75}>
                <Box
                    sx={{
                        color,
                        display: "flex",

                        "& svg": {
                            fontSize: 22,
                        },
                    }}
                >
                    {icon}
                </Box>

                <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={650}
                >
                    {label}
                </Typography>

                <Typography
                    variant="subtitle1"
                    fontWeight={800}
                    color={color}
                    sx={{
                        overflowWrap: "anywhere",
                    }}
                >
                    {displayValue(value)}
                </Typography>
            </Stack>
        </Paper>
    );
}


/* =========================================================
   9. TASK TIMELINE COMPONENT
   ========================================================= */

function TimelineItem({
    label,
    value,
    recorded,
    last = false,
}: TimelineItemProps) {

    const theme = useTheme();

    const color = recorded
        ? theme.palette.success.main
        : theme.palette.text.disabled;

    return (
        <Stack
            direction="row"
            spacing={1.5}
            alignItems="stretch"
        >
            <Stack
                alignItems="center"
                sx={{
                    width: 28,
                    flexShrink: 0,
                }}
            >
                <Box
                    sx={{
                        display: "flex",
                        color,
                    }}
                >
                    {recorded ? (
                        <CheckCircleOutlineRounded />
                    ) : (
                        <RadioButtonUncheckedRounded />
                    )}
                </Box>

                {!last && (
                    <Box
                        sx={{
                            width: 2,
                            flex: 1,
                            minHeight: 24,
                            my: 0.5,
                            bgcolor: recorded
                                ? alpha(color, 0.3)
                                : "divider",
                        }}
                    />
                )}
            </Stack>

            <Box
                sx={{
                    pb: last ? 0 : 2,
                    minWidth: 0,
                    flex: 1,
                }}
            >
                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    flexWrap="wrap"
                    gap={0.5}
                >
                    <Typography
                        variant="body2"
                        fontWeight={750}
                    >
                        {label}
                    </Typography>

                    <Typography
                        variant="caption"
                        color={
                            recorded
                                ? "success.main"
                                : "text.secondary"
                        }
                        fontWeight={650}
                    >
                        {recorded
                            ? "Recorded"
                            : "Not recorded"}
                    </Typography>
                </Stack>

                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    {value}
                </Typography>
            </Box>
        </Stack>
    );
}


/* =========================================================
   10. DIALOG LIFECYCLE

   Reset dialog state when reopened or when a different
   transport task is selected.
   ========================================================= */

export function TransportTaskDetailDialog(
    props: Props
) {
    if (!props.open) {
        return null;
    }

    return (
        <TransportTaskDetailDialogContent
            key={props.payload.code}
            {...props}
        />
    );
}


/* =========================================================
   11. MAIN TRANSPORT TRACKING CENTER
   ========================================================= */

function TransportTaskDetailDialogContent(
    props: Props
) {
    const {
        open,
        payload,
        onClose,
    } = props;

    const theme = useTheme();
    const dialog = useDialog();
    const store = useStore();

    const darkMode = theme.palette.mode === "dark";

    const tasks = useAtomValue(transportTasksAtom);
    const shelves = useAtomValue(shelvesAtom);

    const actionLock = useRef(false);

    const [activeAction, setActiveAction] =
        useState<TaskAction | null>(null);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);

    const [operationMessage, setOperationMessage] =
        useState<string | null>(null);

    const [lastTask, setLastTask] =
        useState<TransportTaskMapModel | null>(null);

    const busy = activeAction !== null;


    /* =====================================================
       12. LIVE TASK STATE

       Derive the current task directly from the atom.

       No stale task state or synchronization effect.
       ===================================================== */

    const task = tasks.find(
        (item) => item.code === payload.code
    ) ?? null;

    const displayTask = task ?? lastTask;

    const shelf = displayTask
        ? shelves.find(
            (item) => item.code === displayTask.shelfCode
        )
        : undefined;


    /* =====================================================
       13. ENTERPRISE COLOR SYSTEM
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
            : "#E2E8F0",

        primary: darkMode
            ? "#60A5FA"
            : "#2563EB",

        transport: darkMode
            ? "#C4B5FD"
            : "#7C3AED",

        success: darkMode
            ? "#34D399"
            : "#059669",

        warning: darkMode
            ? "#FBBF24"
            : "#B45309",

        error: darkMode
            ? "#F87171"
            : "#DC2626",
    };

    const status = displayTask
        ? getTaskStatusConfig(
            displayTask.status,
            darkMode
        )
        : null;


    /* =====================================================
       14. TASK ACTION AVAILABILITY

       Preserve the original business rule helpers.
       ===================================================== */

    const canStartTask = Boolean(
        task && canTriggerStart(task)
    );

    const canEndTask = Boolean(
        task && canTriggerEnd(task)
    );

    const canAbortTask = Boolean(
        task && canAbort(task)
    );

    const canContinueTask = Boolean(
        task && canContinue(task)
    );

    const canRepeatTask = Boolean(
        task && canRepeat(task)
    );


    /* =====================================================
       15. SAFE DIALOG CLOSING

       DialogCloseButton requires Promise<void>.
       ===================================================== */

    const handleClose = async (): Promise<void> => {
        if (actionLock.current) {
            return;
        }

        try {
            await onClose();

        } catch (error) {
            console.error(
                "[WCM] Unable to close transport dialog.",
                error
            );

            setErrorMessage(
                "Unable to close the dialog. Please try again."
            );
        }
    };


    /* =====================================================
       16. MAP SELECTION CLEANUP
       ===================================================== */

    const clearTaskSelection = (
        currentTask: TransportTaskMapModel
    ) => {
        const selected = store.get(selectedTasksAtom);

        if (!selected) {
            return;
        }

        const matchesTask =
            selected.taskCode === currentTask.code;

        const matchesSource = Boolean(
            selected.locationCode &&
            selected.locationCode ===
                currentTask.startLocationCode
        );

        const matchesDestination = Boolean(
            selected.locationCode &&
            selected.locationCode ===
                currentTask.endLocationCode
        );

        if (
            matchesTask ||
            matchesSource ||
            matchesDestination
        ) {
            store.set(selectedTasksAtom, null);
        }
    };


    /* =====================================================
       17. HIGHLIGHT TRANSPORT ROUTE
       ===================================================== */

    const handleHighlightRoute = () => {
        if (actionLock.current) {
            return;
        }

        const currentTask = store
            .get(transportTasksAtom)
            .find(
                (item) => item.code === payload.code
            );

        if (!currentTask) {
            enqueueSnackbar(
                "This task is no longer in the active task list.",
                { variant: "warning" }
            );

            return;
        }

        store.set(selectedTasksAtom, {
            taskCode: currentTask.code,
        });

        enqueueSnackbar(
            `Task ${currentTask.code} selected on the warehouse map.`,
            { variant: "info" }
        );
    };


    /* =====================================================
       18. COPY TASK CODE

       Copy the identifier only.

       This does not create a duplicate transport task.
       ===================================================== */

    const handleCopyTaskCode = async () => {
        try {
            await navigator.clipboard.writeText(
                payload.code
            );

            enqueueSnackbar(
                "Task code copied.",
                { variant: "success" }
            );

        } catch (error) {
            console.error(
                "[WCM] Clipboard operation failed.",
                error
            );

            enqueueSnackbar(
                "Unable to copy the task code.",
                { variant: "error" }
            );
        }
    };


    /* =====================================================
       19. SAFE TRANSPORT ACTION EXECUTION

       Re-read the current task after confirmation.

       Preserve existing task mutation helpers and update
       only the affected task and rack.
       ===================================================== */

    const executeAction = async (
        action: TaskAction
    ): Promise<void> => {

        if (actionLock.current) {
            return;
        }

        actionLock.current = true;

        setActiveAction(action);
        setErrorMessage(null);
        setOperationMessage(null);

        try {
            const initialTask = store
                .get(transportTasksAtom)
                .find(
                    (item) => item.code === payload.code
                );

            if (!initialTask) {
                setErrorMessage(
                    "The task is no longer available."
                );

                return;
            }

            if (!isActionAllowed(initialTask, action)) {
                setErrorMessage(
                    "This action is not permitted for the current task status."
                );

                return;
            }


            /* Confirm the operational action */

            const confirmed = await dialog.confirm(
                getConfirmationMessage(
                    initialTask,
                    action
                ),
                {
                    severity: "warning",
                }
            );

            if (!confirmed) {
                return;
            }


            /* Read the latest task and rack state */

            const currentTasks =
                store.get(transportTasksAtom);

            const currentShelves =
                store.get(shelvesAtom);

            const currentTask = currentTasks.find(
                (item) => item.code === payload.code
            );

            if (!currentTask) {
                setErrorMessage(
                    "The task was removed while awaiting confirmation."
                );

                return;
            }

            if (!isActionAllowed(currentTask, action)) {
                setErrorMessage(
                    "The task status changed. Review the current task before continuing."
                );

                return;
            }

            const currentShelf = currentShelves.find(
                (item) =>
                    item.code === currentTask.shelfCode
            );


            /* Preserve a copy for the detail interface */

            const updatedTask: TransportTaskMapModel = {
                ...currentTask,
            };


            /* =============================================
               START TRANSPORT TASK
               ============================================= */

            if (action === "start") {

                if (!currentShelf) {
                    setErrorMessage(
                        "The assigned rack could not be found. Review the warehouse data before starting this task."
                    );

                    return;
                }

                await triggerTaskStart(updatedTask);

                store.set(
                    transportTasksAtom,
                    (previousTasks) =>
                        previousTasks.map(
                            (item) =>
                                item.code === updatedTask.code
                                    ? updatedTask
                                    : item
                        )
                );

                store.set(
                    shelvesAtom,
                    (previousShelves) =>
                        previousShelves.map(
                            (item) =>
                                item.code === updatedTask.shelfCode
                                    ? {
                                        ...item,
                                        locationCode: null,
                                    }
                                    : item
                        )
                );

                setLastTask(updatedTask);

                const message =
                    `Start triggered for task ${updatedTask.code}.`;

                setOperationMessage(message);

                enqueueSnackbar(message, {
                    variant: "success",
                });

                return;
            }


            /* =============================================
               COMPLETE TRANSPORT TASK
               ============================================= */

            if (action === "end") {

                if (!currentShelf) {
                    setErrorMessage(
                        "The assigned rack could not be found. Task completion was blocked."
                    );

                    return;
                }

                const destinationCode =
                    updatedTask.endLocationCode;

                if (!destinationCode) {
                    setErrorMessage(
                        "The task does not have a valid destination location."
                    );

                    return;
                }

                const occupyingRack = currentShelves.find(
                    (item) =>
                        item.locationCode === destinationCode &&
                        item.code !== updatedTask.shelfCode
                );

                if (occupyingRack) {
                    setErrorMessage(
                        `Destination ${destinationCode} is already assigned to rack ${occupyingRack.code}.`
                    );

                    return;
                }

                await triggerTaskEnd(updatedTask);

                store.set(
                    shelvesAtom,
                    (previousShelves) =>
                        previousShelves.map(
                            (item) =>
                                item.code === updatedTask.shelfCode
                                    ? {
                                        ...item,
                                        locationCode: destinationCode,
                                    }
                                    : item
                        )
                );

                store.set(
                    transportTasksAtom,
                    (previousTasks) =>
                        previousTasks.filter(
                            (item) =>
                                item.code !== updatedTask.code
                        )
                );

                setLastTask(updatedTask);

                clearTaskSelection(updatedTask);

                const message =
                    `Task ${updatedTask.code} completed in the current warehouse store.`;

                setOperationMessage(message);

                enqueueSnackbar(message, {
                    variant: "success",
                });

                return;
            }


            /* =============================================
               ABORT TRANSPORT TASK

               Preserve the original behavior:
               do not automatically restore a rack location.
               ============================================= */

            if (action === "abort") {

                await abortTask(updatedTask);

                store.set(
                    transportTasksAtom,
                    (previousTasks) =>
                        previousTasks.filter(
                            (item) =>
                                item.code !== updatedTask.code
                        )
                );

                setLastTask(updatedTask);

                clearTaskSelection(updatedTask);

                const message =
                    `Task ${updatedTask.code} aborted and removed from the active task list.`;

                setOperationMessage(message);

                enqueueSnackbar(message, {
                    variant: "warning",
                });
            }

        } catch (error) {
            console.error(
                "[WCM] Transport action failed.",
                error
            );

            const message =
                `${getActionLabel(action)} failed. ` +
                "Review the current warehouse task and rack state before retrying.";

            setErrorMessage(message);

            enqueueSnackbar(message, {
                variant: "error",
            });

        } finally {
            actionLock.current = false;
            setActiveAction(null);
        }
    };


    /* =====================================================
       20. DERIVED MOVEMENT INFORMATION
       ===================================================== */

    const sourceLocation = displayTask
        ? displayValue(
            getSourceLocation(displayTask),
            "Unassigned source"
        )
        : "Not available";

    const targetLocation = displayTask
        ? displayValue(
            getTargetLocation(displayTask),
            "Unassigned destination"
        )
        : "Not available";

    const recordedMilestones = displayTask
        ? [
            displayTask.createdAt,
            displayTask.scheduledAt,
            displayTask.leavedAt,
            displayTask.arrivedAt,
        ].filter(
            (value) => hasRecordedDate(value)
        ).length
        : 0;

    const timelineProgress = Math.round(
        (recordedMilestones / 4) * 100
    );


    /* =====================================================
       21. MAIN DIALOG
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
        >

            {/* TRANSPORT TRACKING HEADER */}

            <DialogTitle
                sx={{
                    cursor: "move",
                    pr: 6,
                    pb: 2.5,
                    borderBottom: "1px solid",
                    borderColor: "divider",

                    background: darkMode
                        ? "linear-gradient(135deg, #111C30, #312E81)"
                        : "linear-gradient(135deg, #FFFFFF, #F5F3FF)",
                }}
            >
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1.5}
                >
                    <Box
                        sx={{
                            width: 52,
                            height: 52,
                            flexShrink: 0,
                            display: "grid",
                            placeItems: "center",
                            borderRadius: 2.5,
                            color: colors.transport,
                            bgcolor: alpha(
                                colors.transport,
                                0.12
                            ),
                        }}
                    >
                        <LocalShippingRounded
                            sx={{ fontSize: 30 }}
                        />
                    </Box>

                    <Box
                        sx={{
                            flex: 1,
                            minWidth: 0,
                        }}
                    >
                        <Typography
                            component="div"
                            variant="caption"
                            fontWeight={800}
                            color={colors.transport}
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
                        >
                            Transport Tracking Center
                        </Typography>

                        <Typography
                            component="div"
                            variant="caption"
                            color="text.secondary"
                            sx={{
                                overflowWrap: "anywhere",
                            }}
                        >
                            Task {payload.code}
                        </Typography>
                    </Box>
                </Stack>
            </DialogTitle>

            {!busy && (
                <DialogCloseButton
                    close={handleClose}
                />
            )}


            {/* TRANSPORT TRACKING CONTENT */}

            <DialogContent
                dividers
                aria-busy={busy}
                sx={{
                    p: {
                        xs: 1.5,
                        sm: 2.5,
                    },
                    bgcolor: colors.background,
                }}
            >
                <Stack spacing={2.25}>

                    {/* ACTION ERRORS */}

                    {errorMessage && (
                        <Alert
                            severity="error"
                            variant="outlined"
                            onClose={
                                busy
                                    ? undefined
                                    : () => setErrorMessage(null)
                            }
                            sx={{
                                borderRadius: 2.5,
                            }}
                        >
                            {errorMessage}
                        </Alert>
                    )}


                    {/* ACTION SUCCESS OR COMPLETION */}

                    {operationMessage && (
                        <Alert
                            severity="info"
                            variant="outlined"
                            sx={{
                                borderRadius: 2.5,
                            }}
                        >
                            {operationMessage}
                        </Alert>
                    )}


                    {/* TASK NOT FOUND */}

                    {!displayTask && (
                        <Paper
                            variant="outlined"
                            elevation={0}
                            sx={{
                                p: 4,
                                borderRadius: 3,
                                textAlign: "center",
                            }}
                        >
                            <Stack
                                spacing={1.5}
                                alignItems="center"
                            >
                                <AssignmentRounded
                                    sx={{
                                        fontSize: 48,
                                        color: "text.disabled",
                                    }}
                                />

                                <Typography
                                    variant="h6"
                                    fontWeight={800}
                                >
                                    Transport task unavailable
                                </Typography>

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    Task {payload.code} is not
                                    present in the current
                                    transport task store.
                                </Typography>

                                <Button
                                    variant="outlined"
                                    onClick={() => {
                                        void handleClose();
                                    }}
                                    sx={{
                                        textTransform: "none",
                                    }}
                                >
                                    Close details
                                </Button>
                            </Stack>
                        </Paper>
                    )}


                    {/* ACTIVE OR LAST RECORDED TASK */}

                    {displayTask && status && (
                        <>

                            {/* TASK STATUS BANNER */}

                            <Paper
                                variant="outlined"
                                elevation={0}
                                sx={{
                                    p: 2,
                                    borderRadius: 2.5,
                                    borderColor: alpha(
                                        status.color,
                                        0.25
                                    ),
                                    bgcolor: alpha(
                                        status.color,
                                        0.065
                                    ),
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={1.5}
                                    flexWrap="wrap"
                                    useFlexGap
                                >
                                    <Box
                                        sx={{
                                            color: status.color,
                                            display: "flex",

                                            "& svg": {
                                                fontSize: 30,
                                            },
                                        }}
                                    >
                                        {status.icon}
                                    </Box>

                                    <Box
                                        sx={{
                                            flex: 1,
                                            minWidth: 150,
                                        }}
                                    >
                                        <Typography
                                            variant="subtitle1"
                                            fontWeight={800}
                                            color={status.color}
                                        >
                                            {task
                                                ? status.label
                                                : "Task no longer active"}
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {task
                                                ? status.description
                                                : "Showing the last recorded task details."}
                                        </Typography>
                                    </Box>

                                    <Chip
                                        size="small"
                                        label={
                                            task
                                                ? status.label
                                                : "Inactive"
                                        }
                                        color={
                                            task
                                                ? status.chipColor
                                                : "default"
                                        }
                                        sx={{
                                            fontWeight: 750,
                                        }}
                                    />
                                </Stack>
                            </Paper>


                            {/* EXCEPTION GUIDANCE */}

                            {task?.status ===
                                transportTaskStatuses.exceptional && (
                                <Alert
                                    severity="warning"
                                    variant="outlined"
                                    sx={{
                                        borderRadius: 2.5,
                                    }}
                                >
                                    <Typography
                                        variant="body2"
                                        fontWeight={750}
                                    >
                                        Transport exception detected
                                    </Typography>

                                    <Typography variant="caption">
                                        Review the task message,
                                        assigned rack and physical
                                        warehouse conditions before
                                        performing a manual action.
                                    </Typography>
                                </Alert>
                            )}


                            {/* OPERATIONAL METRICS */}

                            <Box
                                sx={{
                                    display: "grid",

                                    gridTemplateColumns: {
                                        xs: "1fr",
                                        sm: "repeat(3, minmax(0, 1fr))",
                                    },

                                    gap: 1.25,
                                }}
                            >
                                <MetricCard
                                    label="Task priority"
                                    value={displayTask.priority}
                                    icon={<FlagRounded />}
                                    color={colors.warning}
                                />

                                <MetricCard
                                    label="Assigned AGV"
                                    value={displayTask.agvCode}
                                    icon={<SmartToyRounded />}
                                    color={colors.transport}
                                />

                                <MetricCard
                                    label="Assigned rack"
                                    value={displayTask.shelfCode}
                                    icon={<Inventory2Rounded />}
                                    color={colors.primary}
                                />
                            </Box>


                            {/* WAREHOUSE MOVEMENT */}

                            <Paper
                                variant="outlined"
                                elevation={0}
                                sx={{
                                    p: 2,
                                    borderRadius: 2.5,
                                    bgcolor: colors.surface,
                                    borderColor: colors.border,
                                }}
                            >
                                <Stack spacing={2}>
                                    <SectionHeader
                                        title="Warehouse movement"
                                        description="Source and destination information"
                                        icon={<RouteRounded />}
                                        color={colors.transport}
                                    />

                                    <Divider />

                                    <Box
                                        sx={{
                                            display: "grid",

                                            gridTemplateColumns: {
                                                xs: "1fr",
                                                sm: "minmax(0, 1fr) 40px minmax(0, 1fr)",
                                            },

                                            alignItems: "center",
                                            gap: 1.25,
                                        }}
                                    >

                                        {/* SOURCE LOCATION */}

                                        <Paper
                                            variant="outlined"
                                            elevation={0}
                                            sx={{
                                                p: 2,
                                                borderRadius: 2.5,
                                                minWidth: 0,
                                                bgcolor: alpha(
                                                    colors.primary,
                                                    0.055
                                                ),
                                                borderColor: alpha(
                                                    colors.primary,
                                                    0.25
                                                ),
                                            }}
                                        >
                                            <Stack
                                                spacing={1}
                                                alignItems="center"
                                                textAlign="center"
                                            >
                                                <LocationOnRounded
                                                    sx={{
                                                        color: colors.primary,
                                                        fontSize: 30,
                                                    }}
                                                />

                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                    fontWeight={700}
                                                >
                                                    Source location
                                                </Typography>

                                                <Typography
                                                    variant="h6"
                                                    fontWeight={800}
                                                    color={colors.primary}
                                                    sx={{
                                                        maxWidth: "100%",
                                                        overflowWrap: "anywhere",
                                                    }}
                                                >
                                                    {sourceLocation}
                                                </Typography>

                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    Movement origin
                                                </Typography>
                                            </Stack>
                                        </Paper>


                                        {/* MOVEMENT ARROW */}

                                        <Box
                                            sx={{
                                                display: "grid",
                                                placeItems: "center",
                                                color: colors.transport,
                                            }}
                                        >
                                            <ArrowForwardRounded
                                                sx={{
                                                    fontSize: 30,

                                                    transform: {
                                                        xs: "rotate(90deg)",
                                                        sm: "none",
                                                    },
                                                }}
                                            />
                                        </Box>


                                        {/* DESTINATION LOCATION */}

                                        <Paper
                                            variant="outlined"
                                            elevation={0}
                                            sx={{
                                                p: 2,
                                                borderRadius: 2.5,
                                                minWidth: 0,
                                                bgcolor: alpha(
                                                    colors.transport,
                                                    0.055
                                                ),
                                                borderColor: alpha(
                                                    colors.transport,
                                                    0.25
                                                ),
                                            }}
                                        >
                                            <Stack
                                                spacing={1}
                                                alignItems="center"
                                                textAlign="center"
                                            >
                                                <LocationOnRounded
                                                    sx={{
                                                        color: colors.transport,
                                                        fontSize: 30,
                                                    }}
                                                />

                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                    fontWeight={700}
                                                >
                                                    Destination
                                                </Typography>

                                                <Typography
                                                    variant="h6"
                                                    fontWeight={800}
                                                    color={colors.transport}
                                                    sx={{
                                                        maxWidth: "100%",
                                                        overflowWrap: "anywhere",
                                                    }}
                                                >
                                                    {targetLocation}
                                                </Typography>

                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    Intended destination
                                                </Typography>
                                            </Stack>
                                        </Paper>
                                    </Box>


                                    {/* CURRENT RACK LOCATION */}

                                    <Paper
                                        variant="outlined"
                                        elevation={0}
                                        sx={{
                                            p: 1.5,
                                            borderRadius: 2,
                                            bgcolor: alpha(
                                                colors.primary,
                                                0.035
                                            ),
                                        }}
                                    >
                                        <Stack
                                            direction="row"
                                            alignItems="center"
                                            justifyContent="space-between"
                                            flexWrap="wrap"
                                            gap={1}
                                        >
                                            <Box>
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    Current rack assignment
                                                </Typography>

                                                <Typography
                                                    variant="body2"
                                                    fontWeight={750}
                                                >
                                                    {shelf
                                                        ? displayValue(
                                                            shelf.locationCode,
                                                            "Unassigned / in transit"
                                                        )
                                                        : "Rack not found"}
                                                </Typography>
                                            </Box>

                                            {shelf && (
                                                <Chip
                                                    size="small"
                                                    variant="outlined"
                                                    color={
                                                        shelf.enabled
                                                            ? "success"
                                                            : "error"
                                                    }
                                                    label={
                                                        shelf.enabled
                                                            ? "Rack enabled"
                                                            : "Rack disabled"
                                                    }
                                                />
                                            )}
                                        </Stack>
                                    </Paper>

                                    <Button
                                        fullWidth
                                        variant="outlined"
                                        startIcon={
                                            <VisibilityRounded />
                                        }
                                        disabled={!task || busy}
                                        onClick={handleHighlightRoute}
                                        sx={{
                                            textTransform: "none",
                                            borderRadius: 2,
                                            fontWeight: 700,
                                            color: colors.transport,
                                            borderColor: alpha(
                                                colors.transport,
                                                0.35
                                            ),
                                        }}
                                    >
                                        Highlight route on warehouse map
                                    </Button>
                                </Stack>
                            </Paper>


                            {/* TASK INFORMATION */}

                            <Paper
                                variant="outlined"
                                elevation={0}
                                sx={{
                                    p: 2,
                                    borderRadius: 2.5,
                                    bgcolor: colors.surface,
                                    borderColor: colors.border,
                                }}
                            >
                                <Stack spacing={1.5}>
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        flexWrap="wrap"
                                        gap={1}
                                    >
                                        <SectionHeader
                                            title="Task information"
                                            description="Transport identifiers and assignment details"
                                            icon={<AssignmentRounded />}
                                            color={colors.primary}
                                        />

                                        <Button
                                            size="small"
                                            variant="outlined"
                                            startIcon={
                                                <ContentCopyRounded />
                                            }
                                            onClick={() => {
                                                void handleCopyTaskCode();
                                            }}
                                            sx={{
                                                textTransform: "none",
                                                borderRadius: 2,
                                            }}
                                        >
                                            Copy task code
                                        </Button>
                                    </Stack>

                                    <Divider />

                                    <Box
                                        sx={{
                                            display: "grid",

                                            gridTemplateColumns: {
                                                xs: "1fr",
                                                sm: "repeat(2, minmax(0, 1fr))",
                                            },

                                            columnGap: 2,
                                            rowGap: 0.5,
                                        }}
                                    >
                                        <DetailField
                                            label="Task code"
                                            value={displayTask.code}
                                            icon={<AssignmentRounded />}
                                        />

                                        <DetailField
                                            label="Business type"
                                            value={
                                                getBusinessTypeLabel(
                                                    displayTask.businessTypeName
                                                )
                                            }
                                            icon={<LocalShippingRounded />}
                                        />

                                        <DetailField
                                            label="External task code"
                                            value={
                                                displayTask.externalTaskCode
                                            }
                                            icon={<AssignmentRounded />}
                                        />

                                        <DetailField
                                            label="Created by"
                                            value={displayTask.createdBy}
                                            icon={<PersonOutlineRounded />}
                                        />

                                        <DetailField
                                            label="Rack code"
                                            value={displayTask.shelfCode}
                                            icon={<Inventory2Rounded />}
                                        />

                                        <DetailField
                                            label="AGV code"
                                            value={displayTask.agvCode}
                                            icon={<SmartToyRounded />}
                                        />

                                        <DetailField
                                            label="Priority"
                                            value={displayTask.priority}
                                            icon={<FlagRounded />}
                                        />

                                        <DetailField
                                            label="Recorded task status"
                                            value={status.label}
                                            icon={<InfoOutlined />}
                                        />
                                    </Box>
                                </Stack>
                            </Paper>


                            {/* MOVEMENT TIMELINE */}

                            <Paper
                                variant="outlined"
                                elevation={0}
                                sx={{
                                    p: 2,
                                    borderRadius: 2.5,
                                    bgcolor: colors.surface,
                                    borderColor: colors.border,
                                }}
                            >
                                <Stack spacing={2}>
                                    <SectionHeader
                                        title="Movement timeline"
                                        description="Recorded task lifecycle milestones"
                                        icon={<ScheduleRounded />}
                                        color={colors.success}
                                    />

                                    <Box>
                                        <Stack
                                            direction="row"
                                            justifyContent="space-between"
                                            alignItems="center"
                                            sx={{
                                                mb: 0.75,
                                            }}
                                        >
                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                Recorded milestones
                                            </Typography>

                                            <Typography
                                                variant="caption"
                                                fontWeight={800}
                                                color={colors.success}
                                            >
                                                {recordedMilestones}/4
                                            </Typography>
                                        </Stack>

                                        <Box
                                            role="progressbar"
                                            aria-label="Recorded task milestones"
                                            aria-valuemin={0}
                                            aria-valuemax={100}
                                            aria-valuenow={timelineProgress}
                                            sx={{
                                                height: 7,
                                                borderRadius: 10,
                                                overflow: "hidden",
                                                bgcolor: alpha(
                                                    colors.success,
                                                    0.12
                                                ),
                                            }}
                                        >
                                            <Box
                                                sx={{
                                                    height: "100%",
                                                    width: `${timelineProgress}%`,
                                                    bgcolor: colors.success,
                                                    borderRadius: 10,
                                                    transition:
                                                        "width 180ms ease",
                                                }}
                                            />
                                        </Box>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            sx={{
                                                display: "block",
                                                mt: 0.75,
                                            }}
                                        >
                                            Timestamp completeness,
                                            not physical movement percentage.
                                        </Typography>
                                    </Box>

                                    <Divider />

                                    <Box>
                                        <TimelineItem
                                            label="Task created"
                                            value={
                                                formatTaskDate(
                                                    displayTask.createdAt
                                                )
                                            }
                                            recorded={
                                                hasRecordedDate(
                                                    displayTask.createdAt
                                                )
                                            }
                                        />

                                        <TimelineItem
                                            label="Task scheduled"
                                            value={
                                                formatTaskDate(
                                                    displayTask.scheduledAt
                                                )
                                            }
                                            recorded={
                                                hasRecordedDate(
                                                    displayTask.scheduledAt
                                                )
                                            }
                                        />

                                        <TimelineItem
                                            label="Departed source"
                                            value={
                                                formatTaskDate(
                                                    displayTask.leavedAt
                                                )
                                            }
                                            recorded={
                                                hasRecordedDate(
                                                    displayTask.leavedAt
                                                )
                                            }
                                        />

                                        <TimelineItem
                                            label="Arrived at destination"
                                            value={
                                                formatTaskDate(
                                                    displayTask.arrivedAt
                                                )
                                            }
                                            recorded={
                                                hasRecordedDate(
                                                    displayTask.arrivedAt
                                                )
                                            }
                                            last
                                        />
                                    </Box>
                                </Stack>
                            </Paper>


                            {/* TASK MESSAGE */}

                            <Paper
                                variant="outlined"
                                elevation={0}
                                sx={{
                                    p: 2,
                                    borderRadius: 2.5,
                                    bgcolor: colors.surface,
                                    borderColor: colors.border,
                                }}
                            >
                                <Stack spacing={1.5}>
                                    <SectionHeader
                                        title="Operational message"
                                        description="Task messages and exception information"
                                        icon={<InfoOutlined />}
                                        color={colors.warning}
                                    />

                                    <Divider />

                                    {displayTask.message ? (
                                        <Alert
                                            severity={
                                                displayTask.status ===
                                                transportTaskStatuses.exceptional
                                                    ? "warning"
                                                    : "info"
                                            }
                                            variant="outlined"
                                            sx={{
                                                borderRadius: 2,
                                                overflowWrap: "anywhere",
                                            }}
                                        >
                                            {displayTask.message}
                                        </Alert>
                                    ) : (
                                        <Typography
                                            variant="body2"
                                            color="text.secondary"
                                        >
                                            No operational message
                                            has been recorded.
                                        </Typography>
                                    )}
                                </Stack>
                            </Paper>


                            {/* MANUAL OPERATION CONTROLS */}

                            {task && (
                                <Paper
                                    variant="outlined"
                                    elevation={0}
                                    sx={{
                                        p: 2,
                                        borderRadius: 2.5,
                                        bgcolor: colors.surface,
                                        borderColor: colors.border,
                                    }}
                                >
                                    <Stack spacing={2}>
                                        <SectionHeader
                                            title="Manual task controls"
                                            description="Supervisor movement interventions"
                                            icon={<WarningAmberRounded />}
                                            color={colors.warning}
                                        />

                                        <Alert
                                            severity="warning"
                                            variant="outlined"
                                            sx={{
                                                borderRadius: 2,
                                            }}
                                        >
                                            Manual actions change
                                            the current task and
                                            rack assignments.
                                            Verify the physical
                                            warehouse movement
                                            before proceeding.
                                        </Alert>

                                        <Box
                                            sx={{
                                                display: "grid",

                                                gridTemplateColumns: {
                                                    xs: "1fr",
                                                    sm: "repeat(2, minmax(0, 1fr))",
                                                },

                                                gap: 1.25,
                                            }}
                                        >

                                            {/* TRIGGER START */}

                                            <Button
                                                variant="outlined"
                                                color="primary"
                                                disabled={
                                                    busy ||
                                                    !canStartTask
                                                }
                                                startIcon={
                                                    activeAction === "start"
                                                        ? (
                                                            <CircularProgress
                                                                size={18}
                                                                color="inherit"
                                                            />
                                                        )
                                                        : <PlayArrowRounded />
                                                }
                                                onClick={() => {
                                                    void executeAction("start");
                                                }}
                                                sx={{
                                                    textTransform: "none",
                                                    borderRadius: 2,
                                                    py: 1.2,
                                                    fontWeight: 700,
                                                }}
                                            >
                                                {activeAction === "start"
                                                    ? "Processing..."
                                                    : "Trigger start"}
                                            </Button>


                                            {/* TRIGGER COMPLETION */}

                                            <Button
                                                variant="contained"
                                                color="primary"
                                                disabled={
                                                    busy ||
                                                    !canEndTask
                                                }
                                                startIcon={
                                                    activeAction === "end"
                                                        ? (
                                                            <CircularProgress
                                                                size={18}
                                                                color="inherit"
                                                            />
                                                        )
                                                        : <CheckCircleOutlineRounded />
                                                }
                                                onClick={() => {
                                                    void executeAction("end");
                                                }}
                                                sx={{
                                                    textTransform: "none",
                                                    borderRadius: 2,
                                                    py: 1.2,
                                                    fontWeight: 700,
                                                    boxShadow: "none",
                                                }}
                                            >
                                                {activeAction === "end"
                                                    ? "Processing..."
                                                    : "Trigger completion"}
                                            </Button>


                                            {/* CONTINUE TASK

                                                Original component did
                                                not provide an action
                                                implementation.
                                            */}

                                            <Tooltip
                                                title={
                                                    canContinueTask
                                                        ? "Task status permits continuation, but no continuation handler is connected."
                                                        : "Continuation is unavailable for the current task status."
                                                }
                                            >
                                                <span>
                                                    <Button
                                                        fullWidth
                                                        variant="outlined"
                                                        color="inherit"
                                                        disabled
                                                        startIcon={
                                                            <ReplayRounded />
                                                        }
                                                        sx={{
                                                            textTransform: "none",
                                                            borderRadius: 2,
                                                            py: 1.2,
                                                        }}
                                                    >
                                                        Continue task
                                                    </Button>
                                                </span>
                                            </Tooltip>


                                            {/* REPEAT TASK

                                                Original component did
                                                not provide an action
                                                implementation.
                                            */}

                                            <Tooltip
                                                title={
                                                    canRepeatTask
                                                        ? "Task status permits repetition, but no repeat handler is connected."
                                                        : "Repetition is unavailable for the current task status."
                                                }
                                            >
                                                <span>
                                                    <Button
                                                        fullWidth
                                                        variant="outlined"
                                                        color="inherit"
                                                        disabled
                                                        startIcon={
                                                            <ContentCopyRounded />
                                                        }
                                                        sx={{
                                                            textTransform: "none",
                                                            borderRadius: 2,
                                                            py: 1.2,
                                                        }}
                                                    >
                                                        Repeat task
                                                    </Button>
                                                </span>
                                            </Tooltip>
                                        </Box>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            Available manual actions
                                            follow the existing
                                            transport task business
                                            rule helpers.
                                            Continue and repeat require
                                            additional action handlers.
                                        </Typography>

                                        <Divider />


                                        {/* ABORT TASK */}

                                        <Button
                                            variant="outlined"
                                            color="error"
                                            disabled={
                                                busy ||
                                                !canAbortTask
                                            }
                                            startIcon={
                                                activeAction === "abort"
                                                    ? (
                                                        <CircularProgress
                                                            size={18}
                                                            color="inherit"
                                                        />
                                                    )
                                                    : <BlockRounded />
                                            }
                                            onClick={() => {
                                                void executeAction("abort");
                                            }}
                                            sx={{
                                                textTransform: "none",
                                                borderRadius: 2,
                                                py: 1.1,
                                                fontWeight: 700,
                                            }}
                                        >
                                            {activeAction === "abort"
                                                ? "Processing..."
                                                : "Abort transport task"}
                                        </Button>
                                    </Stack>
                                </Paper>
                            )}


                            {/* OPERATION IN PROGRESS */}

                            {busy && (
                                <Paper
                                    variant="outlined"
                                    elevation={0}
                                    role="status"
                                    aria-live="polite"
                                    sx={{
                                        p: 1.75,
                                        borderRadius: 2.5,
                                        borderColor: alpha(
                                            colors.transport,
                                            0.25
                                        ),
                                        bgcolor: alpha(
                                            colors.transport,
                                            0.05
                                        ),
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={1.5}
                                    >
                                        <CircularProgress
                                            size={24}
                                            sx={{
                                                color: colors.transport,
                                            }}
                                        />

                                        <Box>
                                            <Typography
                                                variant="body2"
                                                fontWeight={750}
                                            >
                                                {activeAction
                                                    ? getActionLabel(
                                                        activeAction
                                                    )
                                                    : "Processing task"}
                                            </Typography>

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                Awaiting confirmation
                                                or operation completion.
                                            </Typography>
                                        </Box>
                                    </Stack>
                                </Paper>
                            )}
                        </>
                    )}
                </Stack>
            </DialogContent>


            {/* TRANSPORT TRACKING FOOTER */}

            <DialogActions
                sx={{
                    p: 2,
                    gap: 1,
                    flexWrap: "wrap",
                    bgcolor: colors.surface,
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
                    <Box
                        sx={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            bgcolor: task
                                ? colors.success
                                : "text.disabled",
                        }}
                    />

                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        {task
                            ? "Active task store"
                            : "Inactive task"}
                    </Typography>
                </Stack>

                <Button
                    variant="outlined"
                    color="inherit"
                    disabled={busy}
                    startIcon={<CloseRounded />}
                    onClick={() => {
                        void handleClose();
                    }}
                    sx={{
                        textTransform: "none",
                        borderRadius: 2,
                        fontWeight: 700,
                    }}
                >
                    Close
                </Button>

                <Button
                    variant="contained"
                    disabled={!task || busy}
                    startIcon={<RouteRounded />}
                    onClick={handleHighlightRoute}
                    sx={{
                        textTransform: "none",
                        borderRadius: 2,
                        fontWeight: 750,
                        bgcolor: "#7C3AED",
                        boxShadow: "none",

                        "&:hover": {
                            bgcolor: "#6D28D9",
                            boxShadow: "none",
                        },
                    }}
                >
                    View on map
                </Button>
            </DialogActions>
        </Dialog>
    );
}