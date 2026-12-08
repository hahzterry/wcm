import {
    Box,
    Paper,
    Stack,
    Typography,
    ButtonBase,
    alpha,
    useTheme,
} from "@mui/material";

import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import ArrowOutwardRoundedIcon from "@mui/icons-material/ArrowOutwardRounded";

import { useAtomValue } from "jotai";
import { useState, useRef, type ReactNode } from "react";
import { enqueueSnackbar } from "notistack";

import {
    exceptionalShelfQtyAtom,
    transportTaskStatisticalDataAtom,
} from "../../store";

import { useDialog } from "../../hooks/useDialog";

import { transportTaskStatuses } from "../../types/enums";

import { TransportTasksDialog } from "../../components/TransportTasksDialog";

import { NoLocationShelvesDialog } from "../../components/NoLocationShelvesDialog";


/* =========================================================
   WCM INTELLIGENCE
   Enterprise Transport Operations
   ========================================================= */


/* =========================================================
   1. COMPONENT TYPES
   ========================================================= */

type MetricKey =
    | "pending"
    | "exceptional"
    | "executing"
    | "shelves";

interface TransportMetricProps {
    title: string;
    value: number | null;
    description: string;
    color: string;
    icon: ReactNode;
    disabled?: boolean;
    opening?: boolean;
    onClick: () => void;
}


/* =========================================================
   2. NUMBER FORMATTING
   ========================================================= */

function normalizeQuantity(
    value: unknown
): number | null {
    if (
        value === null ||
        value === undefined ||
        value === ""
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

    if (
        !Number.isFinite(quantity) ||
        quantity < 0 ||
        !Number.isInteger(quantity)
    ) {
        return null;
    }

    return quantity;
}

function formatQuantity(
    value: number | null
): string {
    if (value === null) {
        return "—";
    }

    return new Intl.NumberFormat("en-US").format(
        value
    );
}


/* =========================================================
   3. REUSABLE ENTERPRISE METRIC CARD
   ========================================================= */

function TransportMetric({
    title,
    value,
    description,
    color,
    icon,
    disabled = false,
    opening = false,
    onClick,
}: TransportMetricProps) {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    return (
        <Paper
            elevation={0}
            sx={{
                position: "relative",
                minWidth: 0,
                height: "100%",
                borderRadius: 3,
                overflow: "hidden",

                border: `1px solid ${alpha(
                    color,
                    darkMode ? 0.3 : 0.22
                )}`,

                bgcolor: alpha(
                    color,
                    darkMode ? 0.09 : 0.045
                ),

                transition:
                    "border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease",

                "&:hover": {
                    borderColor: alpha(
                        color,
                        0.65
                    ),

                    boxShadow: `0 5px 18px ${alpha(
                        color,
                        0.12
                    )}`,
                },

                "&:focus-within": {
                    borderColor: color,
                },

                "@media (prefers-reduced-motion: reduce)": {
                    transition: "none",
                },
            }}
        >
            <ButtonBase
                onClick={onClick}
                disabled={disabled}
                aria-label={`View ${title}: ${
                    value === null
                        ? "quantity unavailable"
                        : formatQuantity(value)
                }`}
                aria-busy={opening}
                sx={{
                    display: "flex",
                    alignItems: "stretch",
                    justifyContent: "flex-start",
                    textAlign: "left",
                    width: "100%",
                    height: "100%",
                    borderRadius: 3,

                    p: {
                        xs: 1.75,
                        md: 2.25,
                    },

                    "&.Mui-focusVisible": {
                        outline: `2px solid ${color}`,
                        outlineOffset: "-3px",
                    },

                    "&.Mui-disabled": {
                        opacity: 0.65,
                    },
                }}
            >
                <Stack
                    spacing={1.5}
                    sx={{
                        width: "100%",
                        minWidth: 0,
                    }}
                >
                    {/* Metric header */}

                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={1.25}
                    >
                        <Box
                            sx={{
                                width: 42,
                                height: 42,

                                display: "grid",
                                placeItems: "center",

                                borderRadius: 2.5,

                                bgcolor: alpha(
                                    color,
                                    darkMode ? 0.16 : 0.1
                                ),

                                color,

                                flexShrink: 0,
                            }}
                        >
                            {icon}
                        </Box>

                        <Typography
                            variant="body2"
                            sx={{
                                fontWeight: 750,
                                color: "text.primary",
                                lineHeight: 1.4,
                            }}
                        >
                            {title}
                        </Typography>
                    </Stack>

                    {/* Live warehouse quantity */}

                    <Typography
                        component="div"
                        sx={{
                            color,
                            fontSize: {
                                xs: "1.9rem",
                                md: "2.3rem",
                            },

                            fontWeight: 800,
                            letterSpacing: "-1px",
                            lineHeight: 1.15,

                            fontVariantNumeric:
                                "tabular-nums",

                            overflowWrap: "anywhere",
                        }}
                    >
                        {formatQuantity(value)}
                    </Typography>

                    {/* Metric description */}

                    <Typography
                        variant="caption"
                        sx={{
                            color: "text.secondary",
                            lineHeight: 1.5,
                            flexGrow: 1,
                        }}
                    >
                        {description}
                    </Typography>

                    {/* Interactive detail link */}

                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={1}
                        sx={{
                            pt: 1,

                            borderTop: `1px solid ${alpha(
                                color,
                                0.14
                            )}`,
                        }}
                    >
                        <Typography
                            variant="caption"
                            sx={{
                                color,
                                fontWeight: 750,
                            }}
                        >
                            {opening
                                ? "Opening details..."
                                : "View details"}
                        </Typography>

                        <ArrowOutwardRoundedIcon
                            sx={{
                                fontSize: 17,
                                color,
                            }}
                        />
                    </Stack>
                </Stack>
            </ButtonBase>
        </Paper>
    );
}


/* =========================================================
   4. TRANSPORT OPERATIONS COMPONENT
   ========================================================= */

export function TransportTaskCounter() {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const dialog = useDialog();

    /* Existing warehouse state */

    const statisticalData = useAtomValue(
        transportTaskStatisticalDataAtom
    );

    const qty = useAtomValue(
        exceptionalShelfQtyAtom
    );

    /* Prevent duplicate dialogs */

    const dialogLock = useRef(false);

    const [openingMetric, setOpeningMetric] =
        useState<MetricKey | null>(null);


    /* =====================================================
       5. WAREHOUSE STATUS COLORS
       ===================================================== */

    const colors = {
        pending: darkMode
            ? "#CBD5E1"
            : "#475569",

        exceptional: darkMode
            ? "#F87171"
            : "#DC2626",

        executing: darkMode
            ? "#34D399"
            : "#059669",

        shelves: darkMode
            ? "#FBBF24"
            : "#B45309",
    };


    /* =====================================================
       6. LIVE WAREHOUSE METRICS
       ===================================================== */

    const pendingTasks = normalizeQuantity(
        statisticalData?.pending
    );

    const exceptionalTasks = normalizeQuantity(
        statisticalData?.exceptional
    );

    const executingTasks = normalizeQuantity(
        statisticalData?.executing
    );

    const exceptionalShelves = normalizeQuantity(
        qty
    );


    /* =====================================================
       7. OPEN TRANSPORT TASK DETAILS
       ===================================================== */

    const viewTasks = async (
        status: number,
        title: string,
        metric: MetricKey
    ) => {
        if (dialogLock.current) {
            return;
        }

        dialogLock.current = true;
        setOpeningMetric(metric);

        try {
            await dialog.open(
                TransportTasksDialog,
                {
                    status,
                    title,
                }
            );
        } catch (error) {
            console.error(
                "Unable to open transport tasks:",
                error
            );

            enqueueSnackbar(
                "Unable to load transport task details. Please try again.",
                {
                    variant: "error",
                }
            );
        } finally {
            dialogLock.current = false;
            setOpeningMetric(null);
        }
    };


    /* =====================================================
       8. OPEN RACK EXCEPTION DETAILS
       ===================================================== */

    const viewShelves = async () => {
        if (dialogLock.current) {
            return;
        }

        dialogLock.current = true;
        setOpeningMetric("shelves");

        try {
            await dialog.open(
                NoLocationShelvesDialog,
                {}
            );
        } catch (error) {
            console.error(
                "Unable to open rack exceptions:",
                error
            );

            enqueueSnackbar(
                "Unable to load rack exception details. Please try again.",
                {
                    variant: "error",
                }
            );
        } finally {
            dialogLock.current = false;
            setOpeningMetric(null);
        }
    };


    /* =====================================================
       9. RESPONSIVE ENTERPRISE DASHBOARD
       ===================================================== */

    return (
        <Box
            component="section"
            aria-label="Warehouse transport statistics"
            sx={{
                position: "relative",
                width: "100%",
                minWidth: 0,
                boxSizing: "border-box",
            }}
        >
            <Box
                sx={{
                    display: "grid",

                    gridTemplateColumns: {
                        xs: "minmax(0, 1fr)",
                        sm: "repeat(2, minmax(0, 1fr))",
                        lg: "repeat(4, minmax(0, 1fr))",
                    },

                    gap: {
                        xs: 1.5,
                        md: 2,
                    },

                    alignItems: "stretch",
                }}
            >
                {/* Pending transport tasks */}

                <TransportMetric
                    title="Pending Tasks"
                    value={pendingTasks}
                    description="Awaiting execution"
                    color={colors.pending}
                    icon={
                        <AccessTimeRoundedIcon />
                    }
                    disabled={openingMetric !== null}
                    opening={
                        openingMetric === "pending"
                    }
                    onClick={() => {
                        void viewTasks(
                            transportTaskStatuses.pending,
                            "Pending Tasks",
                            "pending"
                        );
                    }}
                />

                {/* Transport task exceptions */}

                <TransportMetric
                    title="Task Exceptions"
                    value={exceptionalTasks}
                    description="Requires investigation"
                    color={colors.exceptional}
                    icon={
                        <WarningAmberRoundedIcon />
                    }
                    disabled={openingMetric !== null}
                    opening={
                        openingMetric === "exceptional"
                    }
                    onClick={() => {
                        void viewTasks(
                            transportTaskStatuses.exceptional,
                            "Task Exceptions",
                            "exceptional"
                        );
                    }}
                />

                {/* Active transport tasks */}

                <TransportMetric
                    title="In Progress"
                    value={executingTasks}
                    description="Active warehouse movements"
                    color={colors.executing}
                    icon={
                        <LocalShippingRoundedIcon />
                    }
                    disabled={openingMetric !== null}
                    opening={
                        openingMetric === "executing"
                    }
                    onClick={() => {
                        void viewTasks(
                            transportTaskStatuses.executing,
                            "Transport Tasks in Progress",
                            "executing"
                        );
                    }}
                />

                {/* Warehouse rack exceptions */}

                <TransportMetric
                    title="Rack Exceptions"
                    value={exceptionalShelves}
                    description="Racks without assigned locations"
                    color={colors.shelves}
                    icon={
                        <Inventory2RoundedIcon />
                    }
                    disabled={openingMetric !== null}
                    opening={
                        openingMetric === "shelves"
                    }
                    onClick={() => {
                        void viewShelves();
                    }}
                />
            </Box>

            {/* Dashboard helper text */}

            <Typography
                component="p"
                variant="caption"
                sx={{
                    display: "block",
                    mt: 1.5,
                    mb: 0,
                    color: "text.secondary",
                    lineHeight: 1.5,
                }}
            >
                Select any metric to inspect its warehouse
                records and operational details.
            </Typography>
        </Box>
    );
}