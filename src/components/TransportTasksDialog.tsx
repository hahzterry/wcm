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
    InputAdornment,
    List,
    ListItemButton,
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
    LocalShippingRounded,
    SearchRounded,
    AccessTimeRounded,
    WarningAmberRounded,
    CheckCircleRounded,
    ArrowForwardRounded,
    Inventory2Rounded,
    LocationOnRounded,
    VisibilityRounded,
    BlockRounded,
    DownloadRounded,
    RouteRounded,
    RefreshRounded,
    FilterListRounded,
    InfoOutlined,
    ClearRounded,
    AssignmentRounded,
    SyncRounded,
} from "@mui/icons-material";

import {
    useAtom,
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
    selectedTasksAtom,
    transportTasksAtom,
} from "../store";

import {
    transportTaskStatuses,
} from "../types/enums";

import {
    abortTask,
    type TransportTaskMapModel,
} from "../types/transportTask";

import { useDialog } from "../hooks/useDialog";

import {
    TransportTaskDetailDialog,
} from "./TransportTaskDetailDialog";

import {
    toYYYYMMDDHHmmss,
} from "../utils/datetime";

import { dialogSlotProps } from "./props";

import {
    DialogCloseButton,
} from "./DialogCloseButton";


/* =========================================================
   WCM INTELLIGENCE
   Transportation Control Tower

   React-compatible state management
   Warehouse transport monitoring
   Exception management
   Interactive map integration
   Operational reporting
   ========================================================= */


/* =========================================================
   1. COMPONENT TYPES
   ========================================================= */

interface Payload extends OpenDialogOptions<void> {
    title: string;
    status: number;
    tasks?: TransportTaskMapModel[];
}

type Props = DialogProps<Payload, void>;

type TaskFilter =
    | "all"
    | "pending"
    | "executing"
    | "renewable"
    | "exceptional";

type TaskSort =
    | "newest"
    | "oldest"
    | "code";

type TaskAction =
    | "details"
    | "abort"
    | null;

interface TaskStatusConfig {
    label: string;
    description: string;
    color: string;
    icon: ReactNode;
}

interface TaskStatistics {
    total: number;
    pending: number;
    executing: number;
    renewable: number;
    exceptional: number;
    other: number;
}

interface MetricCardProps {
    label: string;
    value: number;
    color: string;
    icon: ReactNode;
    selected?: boolean;
    onClick: () => void;
}

interface TaskCardProps {
    task: TransportTaskMapModel;
    selected: boolean;
    disabled: boolean;
    onSelect: () => void;
}


/* =========================================================
   2. CONFIGURATION
   ========================================================= */

const PAGE_SIZE = 50;

const numberFormatter =
    new Intl.NumberFormat("en-US");

const TASK_FILTERS: {
    value: TaskFilter;
    label: string;
}[] = [
    { value: "all", label: "All tasks" },
    { value: "pending", label: "Pending" },
    { value: "executing", label: "In progress" },
    { value: "renewable", label: "Renewable" },
    { value: "exceptional", label: "Exceptions" },
];


/* =========================================================
   3. BUSINESS TYPE TRANSLATIONS

   Original data values are preserved.
   Only their displayed labels are translated.
   ========================================================= */

const BUSINESS_TYPE_TRANSLATIONS: Record<
    string,
    string
> = {
    "\u5165\u5e93": "Inbound",
    "\u51fa\u5e93": "Outbound",
    "\u79fb\u5e93": "Location transfer",
    "\u642c\u8fd0": "Transport",
    "\u642c\u8fd0\u4efb\u52a1": "Transport task",
    "\u4e0a\u67b6": "Putaway",
    "\u4e0b\u67b6": "Rack removal",
    "\u8865\u8d27": "Replenishment",
    "\u62e3\u8d27": "Picking",
    "\u76d8\u70b9": "Cycle count",
    "\u8c03\u62e8": "Stock transfer",
    "\u7a7a\u8d27\u67b6": "Empty rack",
    "\u7a7a\u8d27\u67b6\u642c\u8fd0": "Empty rack transport",
    "\u8d27\u67b6\u642c\u8fd0": "Rack transport",
    "\u8d27\u67b6\u79fb\u52a8": "Rack movement",
    "\u8d27\u67b6\u79fb\u5e93": "Rack transfer",
    "\u5e93\u5b58\u8f6c\u79fb": "Inventory transfer",
    "\u9000\u5e93": "Return to storage",
    "\u9000\u8d27": "Returns",
    "\u914d\u9001": "Distribution",
    "\u8fd0\u8f93": "Transportation",
    "\u672a\u77e5": "Unknown",
};


/* =========================================================
   4. DISPLAY UTILITIES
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

function containsChinese(value: string): boolean {
    return /[\u3400-\u9FFF\uF900-\uFAFF]/.test(value);
}

function getEnglishBusinessType(
    value: unknown
): string {
    const original = displayValue(
        value,
        "Unknown transport type"
    ).trim();

    if (
        Object.prototype.hasOwnProperty.call(
            BUSINESS_TYPE_TRANSLATIONS,
            original
        )
    ) {
        return BUSINESS_TYPE_TRANSLATIONS[original];
    }

    if (containsChinese(original)) {
        return "Unmapped transport type";
    }

    return original;
}

function getEnglishDialogTitle(
    title: string,
    status: number
): string {
    if (title && !containsChinese(title)) {
        return title;
    }

    switch (status) {
        case transportTaskStatuses.pending:
            return "Pending Transport Tasks";

        case transportTaskStatuses.executing:
            return "Active Transport Tasks";

        case transportTaskStatuses.renewable:
            return "Renewable Transport Tasks";

        case transportTaskStatuses.exceptional:
            return "Transport Exceptions";

        default:
            return "Transportation Control Tower";
    }
}

function formatCreatedAt(
    value: TransportTaskMapModel["createdAt"]
): string {
    if (value === null || value === undefined) {
        return "Unknown";
    }

    try {
        return toYYYYMMDDHHmmss(value) || "Unknown";
    } catch {
        return "Invalid timestamp";
    }
}

function getTimestamp(
    value: unknown
): number | null {
    if (value instanceof Date) {
        const timestamp = value.getTime();

        return Number.isFinite(timestamp)
            ? timestamp
            : null;
    }

    if (typeof value === "number") {
        if (!Number.isFinite(value)) {
            return null;
        }

        return Math.abs(value) < 100000000000
            ? value * 1000
            : value;
    }

    if (typeof value === "string") {
        const timestamp = Date.parse(value);

        return Number.isFinite(timestamp)
            ? timestamp
            : null;
    }

    return null;
}


/* =========================================================
   5. TRANSPORT STATUS CONFIGURATION
   ========================================================= */

function getTaskStatusConfig(
    status: number,
    darkMode: boolean
): TaskStatusConfig {
    switch (status) {
        case transportTaskStatuses.pending:
            return {
                label: "Pending",
                description:
                    "Waiting for scheduling or execution.",
                color: darkMode
                    ? "#FBBF24"
                    : "#B45309",
                icon: <AccessTimeRounded />,
            };

        case transportTaskStatuses.executing:
            return {
                label: "In progress",
                description:
                    "The transport task is executing.",
                color: darkMode
                    ? "#34D399"
                    : "#059669",
                icon: <LocalShippingRounded />,
            };

        case transportTaskStatuses.renewable:
            return {
                label: "Renewable",
                description:
                    "Marked renewable by the transport system.",
                color: darkMode
                    ? "#A78BFA"
                    : "#7C3AED",
                icon: <SyncRounded />,
            };

        case transportTaskStatuses.exceptional:
            return {
                label: "Exception",
                description:
                    "Requires operational review.",
                color: darkMode
                    ? "#F87171"
                    : "#DC2626",
                icon: <WarningAmberRounded />,
            };

        default:
            return {
                label: `Status ${status}`,
                description:
                    "Unmapped transport status.",
                color: darkMode
                    ? "#CBD5E1"
                    : "#64748B",
                icon: <InfoOutlined />,
            };
    }
}


/* =========================================================
   6. TRANSPORT STATISTICS
   ========================================================= */

function calculateStatistics(
    tasks: TransportTaskMapModel[]
): TaskStatistics {
    const statistics: TaskStatistics = {
        total: tasks.length,
        pending: 0,
        executing: 0,
        renewable: 0,
        exceptional: 0,
        other: 0,
    };

    for (const task of tasks) {
        switch (task.status) {
            case transportTaskStatuses.pending:
                statistics.pending++;
                break;

            case transportTaskStatuses.executing:
                statistics.executing++;
                break;

            case transportTaskStatuses.renewable:
                statistics.renewable++;
                break;

            case transportTaskStatuses.exceptional:
                statistics.exceptional++;
                break;

            default:
                statistics.other++;
        }
    }

    return statistics;
}


/* =========================================================
   7. STATUS FILTERING
   ========================================================= */

function matchesStatus(
    task: TransportTaskMapModel,
    filter: TaskFilter
): boolean {
    switch (filter) {
        case "all":
            return true;

        case "pending":
            return (
                task.status ===
                transportTaskStatuses.pending
            );

        case "executing":
            return (
                task.status ===
                transportTaskStatuses.executing
            );

        case "renewable":
            return (
                task.status ===
                transportTaskStatuses.renewable
            );

        case "exceptional":
            return (
                task.status ===
                transportTaskStatuses.exceptional
            );

        default:
            return true;
    }
}


/* =========================================================
   8. WAREHOUSE TASK SEARCH
   ========================================================= */

function matchesSearch(
    task: TransportTaskMapModel,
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
        task.code,
        task.shelfCode,
        task.startLocationCode,
        task.endLocationCode,
        task.businessTypeName,
        getEnglishBusinessType(
            task.businessTypeName
        ),
        getTaskStatusConfig(
            task.status,
            false
        ).label,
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
   9. TASK SORTING
   ========================================================= */

function sortTasks(
    tasks: TransportTaskMapModel[],
    sort: TaskSort
): TransportTaskMapModel[] {
    return [...tasks].sort((first, second) => {
        const compareCodes = () =>
            String(first.code).localeCompare(
                String(second.code),
                "en",
                {
                    numeric: true,
                    sensitivity: "base",
                }
            );

        if (sort === "code") {
            return compareCodes();
        }

        const firstTime =
            getTimestamp(first.createdAt);

        const secondTime =
            getTimestamp(second.createdAt);

        // Unknown timestamps remain at the bottom.

        if (
            firstTime === null &&
            secondTime === null
        ) {
            return compareCodes();
        }

        if (firstTime === null) {
            return 1;
        }

        if (secondTime === null) {
            return -1;
        }

        const difference =
            sort === "oldest"
                ? firstTime - secondTime
                : secondTime - firstTime;

        return difference || compareCodes();
    });
}


/* =========================================================
   10. CSV EXPORT

   Protect exported spreadsheet cells against
   formula injection.
   ========================================================= */

function escapeCSV(value: unknown): string {
    let text = displayValue(value, "");

    if (
        /^[\t\r\n]/.test(text) ||
        /^\s*[=+\-@]/.test(text)
    ) {
        text = `'${text}`;
    }

    return `"${text.replace(/"/g, '""')}"`;
}

function exportTasksCSV(
    tasks: TransportTaskMapModel[]
): void {
    const headers = [
        "Task Code",
        "Business Type",
        "Rack Code",
        "Source Location",
        "Destination Location",
        "Status",
        "Status Code",
        "Created At",
    ];

    const rows = tasks.map((task) =>
        [
            task.code,
            getEnglishBusinessType(
                task.businessTypeName
            ),
            task.shelfCode,
            task.startLocationCode,
            task.endLocationCode,
            getTaskStatusConfig(
                task.status,
                false
            ).label,
            task.status,
            formatCreatedAt(task.createdAt),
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
        `wcm-transport-tasks-${date}.csv`;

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
   11. REUSABLE KPI CARD
   ========================================================= */

function MetricCard({
    label,
    value,
    color,
    icon,
    selected = false,
    onClick,
}: MetricCardProps) {
    const theme = useTheme();

    return (
        <Paper
            component="button"
            type="button"
            elevation={0}
            variant="outlined"
            onClick={onClick}
            aria-pressed={selected}
            sx={{
                p: 1.5,
                width: "100%",
                minWidth: 0,
                textAlign: "left",
                fontFamily: "inherit",
                borderRadius: 2.5,
                cursor: "pointer",
                bgcolor: alpha(
                    color,
                    selected ? 0.13 : 0.06
                ),
                borderColor: selected
                    ? color
                    : alpha(color, 0.25),
                transition:
                    "background-color 150ms ease, border-color 150ms ease",

                "&:hover": {
                    bgcolor: alpha(color, 0.13),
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
            <Stack spacing={0.75}>
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.75}
                >
                    <Box
                        sx={{
                            color,
                            display: "flex",

                            "& svg": {
                                fontSize: 18,
                            },
                        }}
                    >
                        {icon}
                    </Box>

                    <Typography
                        variant="caption"
                        fontWeight={700}
                        sx={{
                            color,
                            lineHeight: 1.2,
                        }}
                    >
                        {label}
                    </Typography>
                </Stack>

                <Typography
                    variant="h4"
                    fontWeight={800}
                    sx={{
                        color,
                        fontVariantNumeric:
                            "tabular-nums",
                        lineHeight: 1.15,
                    }}
                >
                    {formatNumber(value)}
                </Typography>
            </Stack>
        </Paper>
    );
}


/* =========================================================
   12. TASK STATUS CHIP
   ========================================================= */

function TaskStatusChip({
    status,
}: {
    status: number;
}) {
    const theme = useTheme();

    const config = getTaskStatusConfig(
        status,
        theme.palette.mode === "dark"
    );

    return (
        <Tooltip title={config.description}>
            <Chip
                size="small"
                label={config.label}
                icon={
                    <Box
                        sx={{
                            display: "flex",

                            "& svg": {
                                fontSize: 16,
                            },
                        }}
                    >
                        {config.icon}
                    </Box>
                }
                sx={{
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
                    fontWeight: 750,

                    "& .MuiChip-icon": {
                        color: config.color,
                    },
                }}
            />
        </Tooltip>
    );
}


/* =========================================================
   13. SOURCE AND DESTINATION VISUALIZATION
   ========================================================= */

function TaskRoute({
    task,
    selected = false,
}: {
    task: TransportTaskMapModel;
    selected?: boolean;
}) {
    const theme = useTheme();

    const config = getTaskStatusConfig(
        task.status,
        theme.palette.mode === "dark"
    );

    const incomplete =
        !task.startLocationCode ||
        !task.endLocationCode;

    return (
        <Box
            sx={{
                p: 1.25,
                borderRadius: 2,
                bgcolor: selected
                    ? alpha(
                        theme.palette.primary.main,
                        0.06
                    )
                    : "action.hover",
                border: "1px solid",
                borderColor: "divider",
            }}
        >
            <Stack
                direction="row"
                alignItems="center"
                spacing={1}
            >
                <Box
                    sx={{
                        flex: 1,
                        minWidth: 0,
                    }}
                >
                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={0.4}
                    >
                        <LocationOnRounded
                            sx={{
                                fontSize: 14,
                                color: "text.secondary",
                            }}
                        />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Source
                        </Typography>
                    </Stack>

                    <Typography
                        variant="body2"
                        fontWeight={800}
                        sx={{
                            overflowWrap: "anywhere",
                        }}
                    >
                        {displayValue(
                            task.startLocationCode,
                            "Unknown source"
                        )}
                    </Typography>
                </Box>

                <Box
                    sx={{
                        width: 40,
                        flexShrink: 0,
                        display: "flex",
                        justifyContent: "center",
                        color: incomplete
                            ? theme.palette.warning.main
                            : config.color,
                    }}
                >
                    <ArrowForwardRounded />
                </Box>

                <Box
                    sx={{
                        flex: 1,
                        minWidth: 0,
                        textAlign: "right",
                    }}
                >
                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        Destination
                    </Typography>

                    <Typography
                        variant="body2"
                        fontWeight={800}
                        sx={{
                            overflowWrap: "anywhere",
                        }}
                    >
                        {displayValue(
                            task.endLocationCode,
                            "Unknown destination"
                        )}
                    </Typography>
                </Box>
            </Stack>

            {incomplete && (
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.5}
                    sx={{ mt: 1 }}
                >
                    <WarningAmberRounded
                        sx={{
                            fontSize: 15,
                            color: "warning.main",
                        }}
                    />

                    <Typography
                        variant="caption"
                        color="warning.main"
                    >
                        Incomplete route information
                    </Typography>
                </Stack>
            )}
        </Box>
    );
}


/* =========================================================
   14. TRANSPORT TASK CARD
   ========================================================= */

function TaskCard({
    task,
    selected,
    disabled,
    onSelect,
}: TaskCardProps) {
    const theme = useTheme();

    const status = getTaskStatusConfig(
        task.status,
        theme.palette.mode === "dark"
    );

    return (
        <ListItemButton
            component="li"
            selected={selected}
            disabled={disabled}
            onClick={onSelect}
            aria-label={
                `Select transport task ${task.code}`
            }
            aria-pressed={selected}
            data-task-code={task.code}
            data-task-status={task.status}
            sx={{
                display: "block",
                p: 1.5,
                mb: 1.25,
                borderRadius: 2.5,
                border: "1px solid",
                borderColor: selected
                    ? "primary.main"
                    : "divider",
                bgcolor: "background.paper",
                overflow: "hidden",

                "&.Mui-selected": {
                    bgcolor: alpha(
                        theme.palette.primary.main,
                        0.06
                    ),
                    borderColor: "primary.main",
                },

                "&.Mui-selected:hover": {
                    bgcolor: alpha(
                        theme.palette.primary.main,
                        0.1
                    ),
                },

                "&:hover": {
                    borderColor: "primary.main",
                },

                "&:focus-visible": {
                    outline:
                        `2px solid ${theme.palette.primary.main}`,
                    outlineOffset: 2,
                },
            }}
        >
            <Stack spacing={1.25}>

                {/* Task identity */}

                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1.25}
                >
                    <Box
                        sx={{
                            width: 42,
                            height: 42,
                            flexShrink: 0,
                            display: "grid",
                            placeItems: "center",
                            borderRadius: 2,
                            bgcolor: alpha(
                                status.color,
                                0.1
                            ),
                            color: status.color,
                        }}
                    >
                        <LocalShippingRounded />
                    </Box>

                    <Box
                        sx={{
                            flex: 1,
                            minWidth: 0,
                        }}
                    >
                        <Typography
                            variant="subtitle1"
                            fontWeight={800}
                            sx={{
                                overflowWrap: "anywhere",
                                lineHeight: 1.3,
                            }}
                        >
                            {task.code}
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            {getEnglishBusinessType(
                                task.businessTypeName
                            )}
                        </Typography>
                    </Box>

                    <TaskStatusChip
                        status={task.status}
                    />
                </Stack>


                {/* Rack information */}

                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.75}
                >
                    <Inventory2Rounded
                        sx={{
                            fontSize: 17,
                            color: "text.secondary",
                        }}
                    />

                    <Typography
                        variant="body2"
                        color="text.secondary"
                    >
                        Rack:
                    </Typography>

                    <Typography
                        variant="body2"
                        fontWeight={750}
                        sx={{
                            overflowWrap: "anywhere",
                        }}
                    >
                        {displayValue(task.shelfCode)}
                    </Typography>
                </Stack>


                {/* Transport route */}

                <TaskRoute
                    task={task}
                    selected={selected}
                />


                {/* Task metadata */}

                <Stack
                    direction={{
                        xs: "column",
                        sm: "row",
                    }}
                    alignItems={{
                        xs: "flex-start",
                        sm: "center",
                    }}
                    justifyContent="space-between"
                    spacing={0.75}
                >
                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={0.5}
                    >
                        <AccessTimeRounded
                            sx={{
                                fontSize: 15,
                                color: "text.secondary",
                            }}
                        />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Created: {
                                formatCreatedAt(
                                    task.createdAt
                                )
                            }
                        </Typography>
                    </Stack>

                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={0.5}
                    >
                        {selected ? (
                            <CheckCircleRounded
                                sx={{
                                    fontSize: 16,
                                    color: "primary.main",
                                }}
                            />
                        ) : (
                            <RouteRounded
                                sx={{
                                    fontSize: 16,
                                    color: "text.secondary",
                                }}
                            />
                        )}

                        <Typography
                            variant="caption"
                            fontWeight={700}
                            color={
                                selected
                                    ? "primary.main"
                                    : "text.secondary"
                            }
                        >
                            {selected
                                ? "Route selected"
                                : "Select route"}
                        </Typography>
                    </Stack>
                </Stack>
            </Stack>
        </ListItemButton>
    );
}


/* =========================================================
   15. EMPTY STATE
   ========================================================= */

function EmptyTasks({
    filtered,
    onReset,
}: {
    filtered: boolean;
    onReset: () => void;
}) {
    const theme = useTheme();

    return (
        <Stack
            alignItems="center"
            justifyContent="center"
            spacing={1.5}
            sx={{
                minHeight: 240,
                py: 4,
                px: 2,
                textAlign: "center",
            }}
        >
            <Box
                sx={{
                    width: 72,
                    height: 72,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: "50%",
                    bgcolor: alpha(
                        theme.palette.primary.main,
                        0.08
                    ),
                    color: "primary.main",
                }}
            >
                {filtered ? (
                    <SearchRounded
                        sx={{ fontSize: 36 }}
                    />
                ) : (
                    <AssignmentRounded
                        sx={{ fontSize: 36 }}
                    />
                )}
            </Box>

            <Typography
                variant="h6"
                fontWeight={800}
            >
                {filtered
                    ? "No matching tasks"
                    : "No transport tasks"}
            </Typography>

            <Typography
                variant="body2"
                color="text.secondary"
                sx={{ maxWidth: 340 }}
            >
                {filtered
                    ? "Try another search term or reset the filters."
                    : "There are no transport tasks within this view."}
            </Typography>

            {filtered && (
                <Button
                    variant="outlined"
                    startIcon={<RefreshRounded />}
                    onClick={onReset}
                >
                    Reset filters
                </Button>
            )}
        </Stack>
    );
}


/* =========================================================
   16. MAIN DIALOG WRAPPER

   IMPORTANT REACT FIX

   The stateful content is mounted only while the
   dialog is open.

   Changing the task scope changes the component key.

   React resets local state automatically.

   No useEffect state resets are required.
   ========================================================= */

export function TransportTasksDialog(
    props: Props
) {
    if (!props.open) {
        return null;
    }

    const scopeKey = JSON.stringify([
        props.payload.status,
        props.payload.title,
        props.payload.tasks
            ? props.payload.tasks
                .map((task) => task.code)
                .sort()
            : null,
    ]);

    return (
        <TransportTasksDialogContent
            key={scopeKey}
            {...props}
        />
    );
}


/* =========================================================
   17. TRANSPORTATION CONTROL TOWER CONTENT
   ========================================================= */

function TransportTasksDialogContent(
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

    const store = useStore();


    /* =====================================================
       18. WAREHOUSE STORE
       ===================================================== */

    const [allTasks, setAllTasks] =
        useAtom(transportTasksAtom);

    const selectedTasks =
        useAtomValue(selectedTasksAtom);


    /* =====================================================
       19. LOCAL STATE

       No synchronous state updates inside effects.
       ===================================================== */

    const [
        selectedTaskCode,
        setSelectedTaskCode,
    ] = useState<string | null>(null);

    const [
        searchQuery,
        setSearchQuery,
    ] = useState("");

    const [
        statusFilter,
        setStatusFilter,
    ] = useState<TaskFilter>("all");

    const [
        sortOrder,
        setSortOrder,
    ] = useState<TaskSort>("newest");

    const [
        page,
        setPage,
    ] = useState(0);

    const [
        activeAction,
        setActiveAction,
    ] = useState<TaskAction>(null);

    const actionLock = useRef(false);

    const busy = activeAction !== null;


    /* =====================================================
       20. TASK SCOPE

       Preserve the existing task status behavior.
       ===================================================== */

    const scopedTasks = useMemo(() => {
        if (payload.tasks) {
            const codes = new Set(
                payload.tasks.map(
                    (task) => task.code
                )
            );

            return allTasks.filter(
                (task) => codes.has(task.code)
            );
        }

        if (
            payload.status ===
            transportTaskStatuses.executing
        ) {
            return allTasks.filter(
                (task) =>
                    task.status ===
                        transportTaskStatuses.executing ||
                    task.status ===
                        transportTaskStatuses.renewable
            );
        }

        return allTasks.filter(
            (task) =>
                task.status === payload.status
        );
    }, [
        allTasks,
        payload.tasks,
        payload.status,
    ]);


    /* =====================================================
       21. OPERATIONAL STATISTICS
       ===================================================== */

    const statistics = useMemo(
        () => calculateStatistics(scopedTasks),
        [scopedTasks]
    );


    /* =====================================================
       22. SEARCH, FILTER AND SORT
       ===================================================== */

    const filteredTasks = useMemo(() => {
        const matchingTasks = scopedTasks.filter(
            (task) =>
                matchesStatus(
                    task,
                    statusFilter
                ) &&
                matchesSearch(
                    task,
                    searchQuery
                )
        );

        return sortTasks(
            matchingTasks,
            sortOrder
        );
    }, [
        scopedTasks,
        statusFilter,
        searchQuery,
        sortOrder,
    ]);


    /* =====================================================
       23. DERIVED PAGINATION

       Page bounds are calculated directly.

       No pagination-reset effect is required.
       ===================================================== */

    const pageCount = Math.max(
        1,
        Math.ceil(
            filteredTasks.length / PAGE_SIZE
        )
    );

    const currentPage = Math.max(
        0,
        Math.min(page, pageCount - 1)
    );

    const visibleTasks = useMemo(() => {
        const start = currentPage * PAGE_SIZE;

        return filteredTasks.slice(
            start,
            start + PAGE_SIZE
        );
    }, [
        filteredTasks,
        currentPage,
    ]);


    /* =====================================================
       24. DERIVED TASK SELECTION

       Resolve the selected task from current data.

       Invalid or removed tasks automatically become null.

       No state-cleanup effect is required.
       ===================================================== */

    const selectedTask = useMemo(() => {
        if (!selectedTaskCode) {
            return null;
        }

        return (
            filteredTasks.find(
                (task) =>
                    task.code === selectedTaskCode
            ) ?? null
        );
    }, [
        filteredTasks,
        selectedTaskCode,
    ]);


    /* =====================================================
       25. CLEAR MAP SELECTION
       ===================================================== */

    const handleClearSelection = () => {
        const previousCode = selectedTaskCode;

        setSelectedTaskCode(null);

        const currentSelection =
            store.get(selectedTasksAtom);

        if (
            previousCode &&
            currentSelection?.taskCode ===
                previousCode
        ) {
            store.set(
                selectedTasksAtom,
                null
            );
        }
    };


    /* =====================================================
       26. SEARCH AND FILTER EVENT HANDLERS

       State changes occur in user event handlers,
       not inside effects.
       ===================================================== */

    const handleSearchChange = (
        value: string
    ) => {
        setSearchQuery(value);
        setPage(0);
        handleClearSelection();
    };

    const handleStatusChange = (
        value: TaskFilter
    ) => {
        setStatusFilter(value);
        setPage(0);
        handleClearSelection();
    };

    const handleSortChange = (
        value: TaskSort
    ) => {
        setSortOrder(value);
        setPage(0);
    };

    const handleResetFilters = () => {
        setSearchQuery("");
        setStatusFilter("all");
        setSortOrder("newest");
        setPage(0);
        handleClearSelection();
    };


    /* =====================================================
       27. SELECT TRANSPORT TASK

       Activates the existing TaskArrowManager.
       ===================================================== */

    const handleSelectTask = (
        task: TransportTaskMapModel
    ) => {
        if (actionLock.current) {
            return;
        }

        setSelectedTaskCode(task.code);

        store.set(
            selectedTasksAtom,
            {
                taskCode: task.code,
            }
        );
    };


    /* =====================================================
       28. CLOSE DIALOG
       ===================================================== */

    const handleClose = () => {
        if (actionLock.current) {
            return;
        }

        handleClearSelection();

        onClose();
    };


    /* =====================================================
       29. VIEW TASK DETAILS
       ===================================================== */

    const viewDetail = async () => {
        if (
            !selectedTask ||
            actionLock.current
        ) {
            return;
        }

        const taskCode = selectedTask.code;

        actionLock.current = true;

        setActiveAction("details");

        try {
            const currentTask = store
                .get(transportTasksAtom)
                .find(
                    (task) =>
                        task.code === taskCode
                );

            if (!currentTask) {
                enqueueSnackbar(
                    "This transport task is no longer available.",
                    {
                        variant: "warning",
                    }
                );

                handleClearSelection();

                return;
            }

            await dialog.open(
                TransportTaskDetailDialog,
                {
                    code: currentTask.code,
                }
            );
        } catch (error) {
            console.error(
                "[WCM Intelligence] Unable to open task details.",
                error
            );

            enqueueSnackbar(
                "Unable to open transport task details.",
                {
                    variant: "error",
                }
            );
        } finally {
            actionLock.current = false;
            setActiveAction(null);
        }
    };


    /* =====================================================
       30. SAFE TASK INTERRUPTION

       Re-read the current task after confirmation.

       Never replace the global task store with a
       filtered dialog list.
       ===================================================== */

    const abort = async () => {
        if (
            !selectedTask ||
            actionLock.current
        ) {
            return;
        }

        if (
            selectedTask.status !==
            transportTaskStatuses.exceptional
        ) {
            enqueueSnackbar(
                "Only exceptional tasks can be interrupted from this dialog.",
                {
                    variant: "warning",
                }
            );

            return;
        }

        const taskCode = selectedTask.code;

        actionLock.current = true;

        setActiveAction("abort");

        try {
            const confirmed =
                await dialog.confirm(
                    `Interrupt transport task ${taskCode}? ` +
                    "Confirm that the movement can be safely interrupted before continuing.",
                    {
                        severity: "warning",
                    }
                );

            if (!confirmed) {
                return;
            }

            // Read the latest store state after confirmation.

            const currentTask = store
                .get(transportTasksAtom)
                .find(
                    (task) =>
                        task.code === taskCode
                );

            if (!currentTask) {
                enqueueSnackbar(
                    "This task is no longer available.",
                    {
                        variant: "warning",
                    }
                );

                handleClearSelection();

                return;
            }

            if (
                currentTask.status !==
                transportTaskStatuses.exceptional
            ) {
                enqueueSnackbar(
                    "The task is no longer in an exceptional state.",
                    {
                        variant: "warning",
                    }
                );

                return;
            }

            // Preserve the existing interruption function.

            await abortTask(currentTask);

            // Remove only the interrupted task.

            setAllTasks(
                (previousTasks) =>
                    previousTasks.filter(
                        (task) =>
                            task.code !== taskCode
                    )
            );

            setSelectedTaskCode(null);

            // Clear only related map selections.

            const currentSelection =
                store.get(selectedTasksAtom);

            if (currentSelection) {
                const matchesTask =
                    currentSelection.taskCode ===
                    taskCode;

                const matchesLocation =
                    Boolean(
                        currentSelection.locationCode
                    ) &&
                    (
                        currentSelection.locationCode ===
                            currentTask.startLocationCode ||
                        currentSelection.locationCode ===
                            currentTask.endLocationCode
                    );

                if (
                    matchesTask ||
                    matchesLocation
                ) {
                    store.set(
                        selectedTasksAtom,
                        null
                    );
                }
            }

            enqueueSnackbar(
                `Task ${taskCode} removed from the active task view.`,
                {
                    variant: "success",
                }
            );
        } catch (error) {
            console.error(
                "[WCM Intelligence] Task interruption failed.",
                error
            );

            enqueueSnackbar(
                "Unable to interrupt the transport task.",
                {
                    variant: "error",
                }
            );
        } finally {
            actionLock.current = false;
            setActiveAction(null);
        }
    };


    /* =====================================================
       31. EXPORT FILTERED TASKS
       ===================================================== */

    const handleExport = () => {
        if (filteredTasks.length === 0) {
            enqueueSnackbar(
                "There are no transport tasks to export.",
                {
                    variant: "info",
                }
            );

            return;
        }

        try {
            exportTasksCSV(filteredTasks);

            enqueueSnackbar(
                `CSV export requested for ${formatNumber(
                    filteredTasks.length
                )} transport tasks.`,
                {
                    variant: "success",
                }
            );
        } catch (error) {
            console.error(
                "[WCM Intelligence] CSV export failed.",
                error
            );

            enqueueSnackbar(
                "Unable to export transport tasks.",
                {
                    variant: "error",
                }
            );
        }
    };


    /* =====================================================
       32. DERIVED OPERATIONAL PERMISSIONS
       ===================================================== */

    const canAbort =
        selectedTask !== null &&
        selectedTask.status ===
            transportTaskStatuses.exceptional;

    const canViewDetails =
        selectedTask !== null;

    const hasFilters =
        searchQuery.trim() !== "" ||
        statusFilter !== "all";

    const isPendingView =
        payload.status ===
            transportTaskStatuses.pending &&
        !payload.tasks;


    /* =====================================================
       33. THEME CONFIGURATION
       ===================================================== */

    const colors = {
        total: darkMode
            ? "#60A5FA"
            : "#2563EB",

        pending: darkMode
            ? "#FBBF24"
            : "#B45309",

        executing: darkMode
            ? "#34D399"
            : "#059669",

        renewable: darkMode
            ? "#A78BFA"
            : "#7C3AED",

        exceptional: darkMode
            ? "#F87171"
            : "#DC2626",
    };

    const metrics: {
        filter: TaskFilter;
        label: string;
        value: number;
        color: string;
        icon: ReactNode;
    }[] = [
        {
            filter: "all",
            label: "Total tasks",
            value: statistics.total,
            color: colors.total,
            icon: <AssignmentRounded />,
        },
        {
            filter: "pending",
            label: "Pending",
            value: statistics.pending,
            color: colors.pending,
            icon: <AccessTimeRounded />,
        },
        {
            filter: "executing",
            label: "In progress",
            value: statistics.executing,
            color: colors.executing,
            icon: <LocalShippingRounded />,
        },
        {
            filter: "renewable",
            label: "Renewable",
            value: statistics.renewable,
            color: colors.renewable,
            icon: <SyncRounded />,
        },
        {
            filter: "exceptional",
            label: "Exceptions",
            value: statistics.exceptional,
            color: colors.exceptional,
            icon: <WarningAmberRounded />,
        },
    ];


    /* =====================================================
       34. MAIN DIALOG INTERFACE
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

            {/* =============================================
                CONTROL TOWER HEADER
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
                        <LocalShippingRounded
                            sx={{ fontSize: 28 }}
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
                            {getEnglishDialogTitle(
                                payload.title,
                                payload.status
                            )}
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Transportation Control Tower
                        </Typography>
                    </Box>
                </Stack>
            </DialogTitle>

            {!busy && (
                <DialogCloseButton
                    close={async () => {
                    await handleClose();
                    }}
                />
            )}


            {/* =============================================
                CONTROL TOWER CONTENT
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
                            Transport overview
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Statistics for the current task view.
                        </Typography>
                    </Box>


                    {/* KPI cards */}

                    <Box
                        sx={{
                            display: "grid",
                            gridTemplateColumns: {
                                xs:
                                    "repeat(2, minmax(0, 1fr))",
                                sm:
                                    "repeat(3, minmax(0, 1fr))",
                                md:
                                    "repeat(5, minmax(0, 1fr))",
                            },
                            gap: 1.25,
                            pointerEvents: busy
                                ? "none"
                                : "auto",
                            opacity: busy
                                ? 0.75
                                : 1,
                        }}
                    >
                        {metrics.map((metric) => (
                            <MetricCard
                                key={metric.filter}
                                label={metric.label}
                                value={metric.value}
                                color={metric.color}
                                icon={metric.icon}
                                selected={
                                    statusFilter ===
                                    metric.filter
                                }
                                onClick={() => {
                                    if (!busy) {
                                        handleStatusChange(
                                            metric.filter
                                        );
                                    }
                                }}
                            />
                        ))}
                    </Box>


                    {/* Exception notification */}

                    {statistics.exceptional > 0 && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                            sx={{
                                borderRadius: 2,
                            }}
                        >
                            <Typography
                                variant="body2"
                                fontWeight={750}
                            >
                                {formatNumber(
                                    statistics.exceptional
                                )} transport exception(s)
                                require review.
                            </Typography>

                            <Typography
                                variant="caption"
                            >
                                Select an exceptional task
                                to inspect its route and
                                available actions.
                            </Typography>
                        </Alert>
                    )}


                    {/* Unknown status notification */}

                    {statistics.other > 0 && (
                        <Alert
                            severity="info"
                            variant="outlined"
                            sx={{
                                borderRadius: 2,
                            }}
                        >
                            {statistics.other} task(s)
                            have unmapped transport
                            status codes.
                        </Alert>
                    )}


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
                                    placeholder="Search tasks, racks or locations..."
                                    value={searchQuery}
                                    onChange={(event) =>
                                        handleSearchChange(
                                            event.target.value
                                        )
                                    }
                                    slotProps={{
                                        htmlInput: {
                                            "aria-label":
                                                "Search transport tasks",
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
                                    label="Sort by"
                                    disabled={busy}
                                    value={sortOrder}
                                    onChange={(event) => {
                                        handleSortChange(event.target.value as TaskSort);
                                    }}
                                    sx={{
                                        minWidth: 145,
                                    }}
                                >
                                    <MenuItem
                                        value="newest"
                                    >
                                        Newest first
                                    </MenuItem>

                                    <MenuItem
                                        value="oldest"
                                    >
                                        Oldest first
                                    </MenuItem>

                                    <MenuItem
                                        value="code"
                                    >
                                        Task code
                                    </MenuItem>
                                </TextField>

                                <Tooltip
                                    title="Export filtered tasks as CSV"
                                >
                                    <span>
                                        <Button
                                            variant="outlined"
                                            disabled={
                                                busy ||
                                                filteredTasks.length === 0
                                            }
                                            startIcon={
                                                <DownloadRounded />
                                            }
                                            onClick={
                                                handleExport
                                            }
                                            sx={{
                                                height: 40,
                                                whiteSpace:
                                                    "nowrap",
                                            }}
                                        >
                                            Export
                                        </Button>
                                    </span>
                                </Tooltip>
                            </Stack>


                            {/* Status filters */}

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

                                {TASK_FILTERS.map(
                                    (filter) => (
                                        <Chip
                                            key={
                                                filter.value
                                            }
                                            label={
                                                filter.label
                                            }
                                            clickable
                                            disabled={busy}
                                            size="small"
                                            color={
                                                statusFilter ===
                                                    filter.value
                                                    ? "primary"
                                                    : "default"
                                            }
                                            variant={
                                                statusFilter ===
                                                    filter.value
                                                    ? "filled"
                                                    : "outlined"
                                            }
                                            onClick={() =>
                                                handleStatusChange(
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
                        SELECTED TRANSPORT ROUTE
                       ===================================== */}

                    {selectedTask && (
                        <Paper
                            elevation={0}
                            variant="outlined"
                            sx={{
                                p: 1.5,
                                borderRadius: 2.5,
                                borderColor:
                                    "primary.main",
                                bgcolor: alpha(
                                    colors.total,
                                    0.05
                                ),
                            }}
                        >
                            <Stack spacing={1.25}>
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={1}
                                >
                                    <RouteRounded
                                        color="primary"
                                    />

                                    <Box
                                        sx={{ flex: 1 }}
                                    >
                                        <Typography
                                            variant="body2"
                                            fontWeight={800}
                                            color="primary.main"
                                        >
                                            Selected transport route
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {selectedTask.code}
                                        </Typography>
                                    </Box>

                                    <Button
                                        size="small"
                                        disabled={busy}
                                        startIcon={
                                            <ClearRounded />
                                        }
                                        onClick={
                                            handleClearSelection
                                        }
                                    >
                                        Clear
                                    </Button>
                                </Stack>

                                <TaskRoute
                                    task={selectedTask}
                                    selected
                                />

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {selectedTasks?.taskCode ===
                                        selectedTask.code
                                        ? "Route selected on the warehouse map. Visibility depends on mapped locations and map settings."
                                        : "Select the task again to display its route on the warehouse map."}
                                </Typography>
                            </Stack>
                        </Paper>
                    )}


                    {/* =====================================
                        TRANSPORT TASK LIST HEADER
                       ===================================== */}

                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                    >
                        <Box>
                            <Typography
                                variant="subtitle1"
                                fontWeight={800}
                            >
                                Transport tasks
                            </Typography>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                {formatNumber(
                                    filteredTasks.length
                                )} matching tasks out of {
                                    formatNumber(
                                        scopedTasks.length
                                    )
                                }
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
                                Reset
                            </Button>
                        )}
                    </Stack>


                    {/* =====================================
                        TRANSPORT TASK LIST
                       ===================================== */}

                    {filteredTasks.length > 0 ? (
                        <List
                            disablePadding
                            aria-label="Warehouse transport tasks"
                        >
                            {visibleTasks.map(
                                (task) => (
                                    <TaskCard
                                        key={task.code}
                                        task={task}
                                        selected={
                                            selectedTask?.code ===
                                            task.code
                                        }
                                        disabled={busy}
                                        onSelect={() =>
                                            handleSelectTask(
                                                task
                                            )
                                        }
                                    />
                                )
                            )}
                        </List>
                    ) : (
                        <EmptyTasks
                            filtered={hasFilters}
                            onReset={
                                handleResetFilters
                            }
                        />
                    )}


                    {/* =====================================
                        PAGINATION
                       ===================================== */}

                    {pageCount > 1 && (
                        <Paper
                            elevation={0}
                            variant="outlined"
                            sx={{
                                p: 1.25,
                                borderRadius: 2,
                            }}
                        >
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                spacing={1}
                            >
                                <Button
                                    size="small"
                                    disabled={
                                        busy ||
                                        currentPage === 0
                                    }
                                    onClick={() =>
                                        setPage(
                                            Math.max(
                                                0,
                                                currentPage - 1
                                            )
                                        )
                                    }
                                >
                                    Previous
                                </Button>

                                <Box
                                    sx={{
                                        textAlign: "center",
                                    }}
                                >
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Page {
                                            currentPage + 1
                                        } of {pageCount}
                                    </Typography>

                                    <Typography
                                        display="block"
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {currentPage *
                                            PAGE_SIZE + 1}
                                        {" - "}
                                        {Math.min(
                                            (currentPage + 1) *
                                                PAGE_SIZE,
                                            filteredTasks.length
                                        )}
                                        {" of "}
                                        {filteredTasks.length}
                                    </Typography>
                                </Box>

                                <Button
                                    size="small"
                                    disabled={
                                        busy ||
                                        currentPage >=
                                            pageCount - 1
                                    }
                                    onClick={() =>
                                        setPage(
                                            Math.min(
                                                pageCount - 1,
                                                currentPage + 1
                                            )
                                        )
                                    }
                                >
                                    Next
                                </Button>
                            </Stack>
                        </Paper>
                    )}


                    {/* =====================================
                        TRANSPORT SCHEDULING
                       ===================================== */}

                    {isPendingView && (
                        <Alert
                            severity="info"
                            variant="outlined"
                            sx={{
                                borderRadius: 2,
                            }}
                        >
                            <Typography
                                variant="body2"
                                fontWeight={750}
                            >
                                Transport scheduling
                            </Typography>

                            <Typography
                                variant="caption"
                            >
                                Manual dispatch requires a
                                connected scheduling service.
                                No dispatch action is currently
                                configured.
                            </Typography>
                        </Alert>
                    )}
                </Stack>
            </DialogContent>


            {/* =============================================
                CONTROL TOWER FOOTER
               ============================================= */}

            <DialogActions
                sx={{
                    p: 1.75,
                    flexWrap: "wrap",
                    gap: 1,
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
                        <CircularProgress size={16} />
                    ) : (
                        <CheckCircleRounded
                            sx={{
                                fontSize: 17,
                                color: "text.secondary",
                            }}
                        />
                    )}

                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        {activeAction === "abort"
                            ? "Processing interruption..."
                            : activeAction === "details"
                                ? "Task details open"
                                : selectedTask
                                    ? `Selected: ${selectedTask.code}`
                                    : "Select a transport task"}
                    </Typography>
                </Stack>


                {/* Close */}

                <Button
                    variant="outlined"
                    disabled={busy}
                    onClick={handleClose}
                >
                    Close
                </Button>


                {/* View details */}

                <Button
                    variant="contained"
                    disabled={
                        !canViewDetails ||
                        busy
                    }
                    startIcon={
                        activeAction === "details" ? (
                            <CircularProgress
                                size={16}
                                color="inherit"
                            />
                        ) : (
                            <VisibilityRounded />
                        )
                    }
                    onClick={() => void viewDetail()}
                >
                    View details
                </Button>


                {/* Interrupt exceptional task */}

                {canAbort && (
                    <Button
                        variant="contained"
                        color="error"
                        disabled={busy}
                        startIcon={
                            activeAction === "abort" ? (
                                <CircularProgress
                                    size={16}
                                    color="inherit"
                                />
                            ) : (
                                <BlockRounded />
                            )
                        }
                        onClick={() => void abort()}
                    >
                        Interrupt task
                    </Button>
                )}
            </DialogActions>
        </Dialog>
    );
}