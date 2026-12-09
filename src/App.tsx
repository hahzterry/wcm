import {
    Component,
    useEffect,
    useMemo,
    useState,
    type ReactNode
} from "react";

import {
    Alert,
    AppBar,
    Avatar,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    CssBaseline,
    Divider,
    Drawer,
    IconButton,
    InputAdornment,
    LinearProgress,
    List,
    ListItemButton,
    ListItemText,
    Paper,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Toolbar,
    Tooltip,
    Typography,
    useMediaQuery
} from "@mui/material";

import {
    createTheme,
    ThemeProvider
} from "@mui/material/styles";

import {
    createBrowserRouter,
    RouterProvider,
    Navigate,
    Outlet,
    useLocation,
    useNavigate,
    useRouteError,
    isRouteErrorResponse
} from "react-router";

import {
    SnackbarProvider,
    enqueueSnackbar
} from "notistack";

import {
    useAtom,
    useAtomValue
} from "jotai";

import { Home } from "./pages/home/Home";

import { Editor } from "./pages/editor/Editor";

import {
    DialogsProvider
} from "./hooks/DialogsProvider";

import {
    warehouseNameAtom,
    warehouseIdAtom,
    warehouseKpiAtom,
    warehouseSearchAtom,
    warehouseSearchResultsAtom,
    locationSearchResultsAtom,
    shelfSearchResultsAtom,
    taskSearchResultsAtom,
    warehouseExceptionsAtom,
    exceptionSummaryAtom,
    zoneAnalyticsAtom,
    skuAnalyticsAtom,
    dataFreshnessAtom,
    warehouseLoadingAtom,
    warehouseErrorAtom,
    locationIntelligenceAtom,
    warehouseStatusColors
} from "./store";

import MarketingPage from "./pages/marketing/MarketingPage";
import EasyWMS from "./pages/help/EasyWMS";
import { AuthProvider } from "./auth/AuthProvider";
import { ProtectedRoute } from "./auth/ProtectedRoute";
import { WarehouseGuard } from "./auth/WarehouseGuard";
import { canEditLayoutAtom, warehouseDataAtom } from "./store/warehouseSession";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import AuthCallback from "./pages/auth/AuthCallback";
import Onboarding from "./pages/onboarding/Onboarding";
import Warehouses from "./pages/warehouses/Warehouses";

/* =========================================================
   VID WMS — WAREHOUSE INTELLIGENCE COMMAND CENTER
   Enterprise Application Shell
   ========================================================= */

const DRAWER_WIDTH = 260;

const APP_NAME = "VID WMS";

const APP_VERSION = "2.0";

const COLORS = {
    navy: "#0B1220",
    navyLight: "#111C30",
    navyHover: "#1E293B",

    blue: "#2563EB",
    blueLight: "#60A5FA",
    blueDark: "#1D4ED8",

    background: "#F1F5F9",
    white: "#FFFFFF",

    text: "#0F172A",
    muted: "#64748B",
    border: "#E2E8F0",

    success: "#16A34A",
    warning: "#F59E0B",
    error: "#DC2626",
    info: "#0284C7"
};

/* =========================================================
   1. APPLICATION ICON SYSTEM

   Inline SVG icons avoid requiring additional
   icon packages.
   ========================================================= */

type IconName =
    | "dashboard"
    | "warehouse"
    | "inventory"
    | "search"
    | "alert"
    | "analytics"
    | "editor"
    | "menu"
    | "sun"
    | "moon"
    | "refresh"
    | "check"
    | "clock"
    | "arrow"
    | "layers"
    | "settings";

function AppIcon({
    name,
    size = 22
}: {
    name: IconName;
    size?: number;
}) {
    const paths: Record<IconName, ReactNode> = {
        dashboard: (
            <>
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
            </>
        ),

        warehouse: (
            <>
                <path d="M3 21V8l9-5 9 5v13" />
                <path d="M7 21V12h10v9" />
                <path d="M7 16h10" />
            </>
        ),

        inventory: (
            <>
                <path d="M3 7l9-4 9 4v10l-9 4-9-4z" />
                <path d="M3 7l9 4 9-4" />
                <path d="M12 11v10" />
            </>
        ),

        search: (
            <>
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="M16 16l5 5" />
            </>
        ),

        alert: (
            <>
                <path d="M12 3L2 21h20L12 3z" />
                <path d="M12 9v5" />
                <path d="M12 17h.01" />
            </>
        ),

        analytics: (
            <>
                <path d="M3 3v18h18" />
                <path d="M7 17v-5" />
                <path d="M12 17V8" />
                <path d="M17 17V5" />
            </>
        ),

        editor: (
            <>
                <path d="M4 20h4L20 8l-4-4L4 16z" />
                <path d="M14 6l4 4" />
            </>
        ),

        menu: (
            <>
                <path d="M3 6h18" />
                <path d="M3 12h18" />
                <path d="M3 18h18" />
            </>
        ),

        sun: (
            <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
                <path d="M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" />
            </>
        ),

        moon: (
            <path d="M20 15A9 9 0 019 4a9 9 0 1011 11z" />
        ),

        refresh: (
            <>
                <path d="M20 7v5h-5" />
                <path d="M20 12a8 8 0 10-2 5" />
            </>
        ),

        check: (
            <path d="M4 12l5 5L20 6" />
        ),

        clock: (
            <>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
            </>
        ),

        arrow: (
            <>
                <path d="M4 12h16" />
                <path d="M14 6l6 6-6 6" />
            </>
        ),

        layers: (
            <>
                <path d="M12 3L2 8l10 5 10-5z" />
                <path d="M2 12l10 5 10-5" />
                <path d="M2 16l10 5 10-5" />
            </>
        ),

        settings: (
            <>
                <circle cx="12" cy="12" r="3" />
                <circle cx="12" cy="12" r="9" />
                <path d="M12 1v3M12 20v3M1 12h3M20 12h3" />
            </>
        )
    };

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {paths[name]}
        </svg>
    );
}

/* =========================================================
   2. ENTERPRISE MATERIAL UI THEME
   ========================================================= */

function createEnterpriseTheme(
    mode: "light" | "dark"
) {
    const dark = mode === "dark";

    return createTheme({
        palette: {
            mode,

            primary: {
                main: dark
                    ? COLORS.blueLight
                    : COLORS.blue
            },

            secondary: {
                main: "#0EA5E9"
            },

            success: {
                main: COLORS.success
            },

            warning: {
                main: COLORS.warning
            },

            error: {
                main: COLORS.error
            },

            info: {
                main: COLORS.info
            },

            background: {
                default: dark
                    ? "#0B1220"
                    : COLORS.background,

                paper: dark
                    ? "#111C30"
                    : COLORS.white
            },

            text: {
                primary: dark
                    ? "#F8FAFC"
                    : COLORS.text,

                secondary: dark
                    ? "#94A3B8"
                    : COLORS.muted
            },

            divider: dark
                ? "#263449"
                : COLORS.border
        },

        shape: {
            borderRadius: 10
        },

        typography: {
            fontFamily:
                'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif',

            h4: {
                fontWeight: 800,
                letterSpacing: "-0.035em"
            },

            h5: {
                fontWeight: 750,
                letterSpacing: "-0.025em"
            },

            h6: {
                fontWeight: 700
            },

            button: {
                textTransform: "none",
                fontWeight: 650
            },

            body2: {
                lineHeight: 1.65
            }
        },

        components: {
            MuiCssBaseline: {
                styleOverrides: {
                    body: {
                        margin: 0
                    },

                    "*": {
                        boxSizing: "border-box"
                    },

                    "*:focus-visible": {
                        outline: "2px solid #60A5FA",
                        outlineOffset: 3
                    }
                }
            },

            MuiButton: {
                defaultProps: {
                    disableElevation: true
                },

                styleOverrides: {
                    root: {
                        borderRadius: 8,
                        padding: "9px 16px"
                    }
                }
            },

            MuiCard: {
                defaultProps: {
                    elevation: 0
                },

                styleOverrides: {
                    root: {
                        border: `1px solid ${
                            dark
                                ? "#263449"
                                : COLORS.border
                        }`,

                        backgroundImage: "none",

                        boxShadow: dark
                            ? "none"
                            : "0 2px 5px rgba(15,23,42,0.025)"
                    }
                }
            },

            MuiPaper: {
                styleOverrides: {
                    root: {
                        backgroundImage: "none"
                    }
                }
            },

            MuiTableCell: {
                styleOverrides: {
                    head: {
                        fontWeight: 700,
                        fontSize: 12,
                        letterSpacing: "0.035em",

                        backgroundColor: dark
                            ? "#18263B"
                            : "#F8FAFC"
                    },

                    body: {
                        fontSize: 13
                    }
                }
            },

            MuiChip: {
                styleOverrides: {
                    root: {
                        fontWeight: 600
                    }
                }
            },

            MuiTextField: {
                defaultProps: {
                    size: "small"
                }
            },

            MuiDrawer: {
                styleOverrides: {
                    paper: {
                        backgroundColor: COLORS.navy,
                        color: "#E2E8F0",
                        borderRight: "none"
                    }
                }
            }
        }
    });
}

/* =========================================================
   3. SHARED PAGE COMPONENTS
   ========================================================= */

function PageHeading({
    title,
    description,
    action
}: {
    title: string;
    description: string;
    action?: ReactNode;
}) {
    return (
        <Stack
            direction={{
                xs: "column",
                sm: "row"
            }}
            justifyContent="space-between"
            alignItems={{
                xs: "flex-start",
                sm: "center"
            }}
            spacing={2}
            sx={{ mb: 3 }}
        >
            <Box>
                <Typography
                    variant="h4"
                    sx={{
                        fontSize: {
                            xs: 26,
                            md: 32
                        }
                    }}
                >
                    {title}
                </Typography>

                <Typography
                    color="text.secondary"
                    variant="body2"
                    sx={{ mt: 0.5 }}
                >
                    {description}
                </Typography>
            </Box>

            {action}
        </Stack>
    );
}

function MetricCard({
    label,
    value,
    description,
    icon,
    color = COLORS.blue
}: {
    label: string;
    value: string | number;
    description: string;
    icon: IconName;
    color?: string;
}) {
    return (
        <Card>
            <CardContent>
                <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="flex-start"
                    spacing={2}
                >
                    <Box>
                        <Typography
                            variant="body2"
                            color="text.secondary"
                            fontWeight={600}
                        >
                            {label}
                        </Typography>

                        <Typography
                            variant="h4"
                            sx={{
                                mt: 1,
                                mb: 0.75,
                                fontVariantNumeric:
                                    "tabular-nums"
                            }}
                        >
                            {value}
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            {description}
                        </Typography>
                    </Box>

                    <Box
                        sx={{
                            width: 44,
                            height: 44,
                            borderRadius: 2,
                            display: "grid",
                            placeItems: "center",
                            color,
                            bgcolor: `${color}16`,
                            flexShrink: 0
                        }}
                    >
                        <AppIcon name={icon} />
                    </Box>
                </Stack>
            </CardContent>
        </Card>
    );
}

function EmptyState({
    message
}: {
    message: string;
}) {
    return (
        <Box
            sx={{
                py: 5,
                textAlign: "center",
                color: "text.secondary"
            }}
        >
            <AppIcon name="search" size={32} />

            <Typography sx={{ mt: 1 }}>
                {message}
            </Typography>
        </Box>
    );
}

function SeverityChip({
    severity
}: {
    severity: "critical" | "warning" | "info";
}) {
    return (
        <Chip
            size="small"
            label={
                severity.charAt(0).toUpperCase() +
                severity.slice(1)
            }
            color={
                severity === "critical"
                    ? "error"
                    : severity === "warning"
                        ? "warning"
                        : "info"
            }
            variant="outlined"
        />
    );
}

function formatNumber(value: number) {
    return new Intl.NumberFormat("en-US").format(
        value
    );
}

function formatDate(value: string | null) {
    if (!value) {
        return "Not synchronized";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Unknown";
    }

    return date.toLocaleString("en-US");
}

/* =========================================================
   4. WAREHOUSE DASHBOARD
   ========================================================= */

function DashboardPage() {
    const navigate = useNavigate();

    const kpi = useAtomValue(warehouseKpiAtom);

    const exceptions = useAtomValue(
        warehouseExceptionsAtom
    );

    const summary = useAtomValue(
        exceptionSummaryAtom
    );

    const zones = useAtomValue(zoneAnalyticsAtom);

    const freshness = useAtomValue(
        dataFreshnessAtom
    );

    const warehouseName = useAtomValue(
        warehouseNameAtom
    );

    return (
        <Box>
            <PageHeading
                title="Warehouse Command Center"
                description={`Operational intelligence for ${warehouseName}.`}
                action={
                    <Button
                        variant="contained"
                        startIcon={
                            <AppIcon
                                name="warehouse"
                                size={18}
                            />
                        }
                        onClick={() =>
                            navigate("/map")
                        }
                    >
                        Open Warehouse Map
                    </Button>
                }
            />

            {freshness.isDemo && (
                <Alert
                    severity="info"
                    sx={{ mb: 3 }}
                >
                    You are viewing demonstration data.
                    Connect an authorized WMS data source
                    to monitor actual warehouse operations.
                </Alert>
            )}

            <Box
                sx={{
                    display: "grid",

                    gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2, 1fr)",
                        xl: "repeat(4, 1fr)"
                    },

                    gap: 2,
                    mb: 3
                }}
            >
                <MetricCard
                    label="Total Locations"
                    value={formatNumber(
                        kpi.totalLocations
                    )}
                    description={`${kpi.enabledLocations} enabled locations`}
                    icon="warehouse"
                />

                <MetricCard
                    label="Available Locations"
                    value={formatNumber(
                        kpi.availableLocations
                    )}
                    description="Available in current data"
                    icon="check"
                    color={COLORS.success}
                />

                <MetricCard
                    label="Storage Utilization"
                    value={`${kpi.utilizationPercent}%`}
                    description="Occupied enabled locations"
                    icon="analytics"
                    color={COLORS.info}
                />

                <MetricCard
                    label="Inventory Units"
                    value={formatNumber(
                        kpi.inventoryUnits
                    )}
                    description={`${kpi.uniqueSkus} unique SKUs`}
                    icon="inventory"
                />

                <MetricCard
                    label="Active Movements"
                    value={kpi.activeTasks}
                    description="Active transport tasks"
                    icon="refresh"
                />

                <MetricCard
                    label="Reserved Locations"
                    value={kpi.reservedLocations}
                    description="Assigned to transport tasks"
                    icon="clock"
                    color={COLORS.warning}
                />

                <MetricCard
                    label="Critical Exceptions"
                    value={summary.critical}
                    description="Require investigation"
                    icon="alert"
                    color={COLORS.error}
                />

                <MetricCard
                    label="Unlocated Shelves"
                    value={kpi.unlocatedShelves}
                    description="No location or active task"
                    icon="layers"
                    color={COLORS.warning}
                />
            </Box>

            <Box
                sx={{
                    display: "grid",

                    gridTemplateColumns: {
                        xs: "1fr",
                        lg: "1fr 1fr"
                    },

                    gap: 3,
                    mb: 3
                }}
            >
                <Card>
                    <CardContent>
                        <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                            sx={{ mb: 3 }}
                        >
                            <Typography variant="h6">
                                Storage Capacity
                            </Typography>

                            <Chip
                                size="small"
                                label={`${kpi.utilizationPercent}% utilized`}
                                color="primary"
                                variant="outlined"
                            />
                        </Stack>

                        <LinearProgress
                            variant="determinate"
                            value={Math.min(
                                100,
                                Math.max(
                                    0,
                                    kpi.utilizationPercent
                                )
                            )}
                            sx={{
                                height: 14,
                                borderRadius: 10,
                                mb: 3
                            }}
                        />

                        <Stack spacing={2}>
                            {[
                                {
                                    label: "Occupied",
                                    value:
                                        kpi.occupiedLocations,
                                    color: COLORS.blue
                                },
                                {
                                    label: "Available",
                                    value:
                                        kpi.availableLocations,
                                    color: COLORS.success
                                },
                                {
                                    label: "Reserved",
                                    value:
                                        kpi.reservedLocations,
                                    color: COLORS.warning
                                },
                                {
                                    label: "Disabled",
                                    value:
                                        kpi.disabledLocations,
                                    color: COLORS.muted
                                },
                                {
                                    label: "Exceptions",
                                    value:
                                        kpi.exceptionLocations,
                                    color: COLORS.error
                                }
                            ].map((item) => (
                                <Stack
                                    key={item.label}
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={1.5}
                                    >
                                        <Box
                                            sx={{
                                                width: 10,
                                                height: 10,
                                                borderRadius: 1,
                                                bgcolor:
                                                    item.color
                                            }}
                                        />

                                        <Typography variant="body2">
                                            {item.label}
                                        </Typography>
                                    </Stack>

                                    <Typography
                                        fontWeight={700}
                                    >
                                        {item.value}
                                    </Typography>
                                </Stack>
                            ))}
                        </Stack>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                            display="block"
                            sx={{ mt: 2 }}
                        >
                            Some location categories may
                            overlap.
                        </Typography>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent>
                        <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                            sx={{ mb: 2 }}
                        >
                            <Typography variant="h6">
                                Operational Exceptions
                            </Typography>

                            <Button
                                size="small"
                                onClick={() =>
                                    navigate("/exceptions")
                                }
                            >
                                View all
                            </Button>
                        </Stack>

                        {exceptions.length === 0 ? (
                            <Alert severity="success">
                                No exceptions detected in
                                the current warehouse data.
                            </Alert>
                        ) : (
                            <Stack
                                spacing={2}
                                divider={<Divider />}
                            >
                                {exceptions
                                    .slice(0, 5)
                                    .map((exception) => (
                                        <Box
                                            key={exception.id}
                                        >
                                            <Stack
                                                direction="row"
                                                justifyContent="space-between"
                                                alignItems="center"
                                                spacing={1}
                                            >
                                                <Typography
                                                    fontWeight={700}
                                                >
                                                    {
                                                        exception.code
                                                    }
                                                </Typography>

                                                <SeverityChip
                                                    severity={
                                                        exception.severity
                                                    }
                                                />
                                            </Stack>

                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                                sx={{ mt: 0.5 }}
                                            >
                                                {
                                                    exception.message
                                                }
                                            </Typography>
                                        </Box>
                                    ))}
                            </Stack>
                        )}
                    </CardContent>
                </Card>
            </Box>

            <Card>
                <CardContent>
                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        sx={{ mb: 2 }}
                    >
                        <Typography variant="h6">
                            Warehouse Zone Performance
                        </Typography>

                        <Button
                            onClick={() =>
                                navigate("/analytics")
                            }
                        >
                            View analytics
                        </Button>
                    </Stack>

                    <TableContainer>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Zone</TableCell>
                                    <TableCell align="right">
                                        Locations
                                    </TableCell>
                                    <TableCell align="right">
                                        Available
                                    </TableCell>
                                    <TableCell align="right">
                                        Inventory
                                    </TableCell>
                                    <TableCell>
                                        Utilization
                                    </TableCell>
                                </TableRow>
                            </TableHead>

                            <TableBody>
                                {zones
                                    .filter(
                                        (zone) =>
                                            zone.totalLocations > 0
                                    )
                                    .map((zone) => (
                                        <TableRow
                                            key={zone.code}
                                            hover
                                        >
                                            <TableCell>
                                                <Typography
                                                    fontWeight={700}
                                                    variant="body2"
                                                >
                                                    {zone.code}
                                                </Typography>
                                            </TableCell>

                                            <TableCell align="right">
                                                {
                                                    zone.totalLocations
                                                }
                                            </TableCell>

                                            <TableCell align="right">
                                                {
                                                    zone.available
                                                }
                                            </TableCell>

                                            <TableCell align="right">
                                                {
                                                    zone.inventoryUnits
                                                }
                                            </TableCell>

                                            <TableCell
                                                sx={{
                                                    minWidth: 150
                                                }}
                                            >
                                                <Stack
                                                    direction="row"
                                                    alignItems="center"
                                                    spacing={1}
                                                >
                                                    <LinearProgress
                                                        variant="determinate"
                                                        value={Math.min(
                                                            100,
                                                            Math.max(
                                                                0,
                                                                zone.utilizationPercent
                                                            )
                                                        )}
                                                        sx={{
                                                            flex: 1,
                                                            height: 7,
                                                            borderRadius: 5
                                                        }}
                                                    />

                                                    <Typography
                                                        variant="caption"
                                                    >
                                                        {
                                                            zone.utilizationPercent
                                                        }
                                                        %
                                                    </Typography>
                                                </Stack>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </CardContent>
            </Card>
        </Box>
    );
}

/* =========================================================
   5. UNIVERSAL WAREHOUSE SEARCH
   ========================================================= */

function WarehouseSearchPage() {
    const [query, setQuery] = useAtom(
        warehouseSearchAtom
    );

    const inventories = useAtomValue(
        warehouseSearchResultsAtom
    );

    const locations = useAtomValue(
        locationSearchResultsAtom
    );

    const shelves = useAtomValue(
        shelfSearchResultsAtom
    );

    const tasks = useAtomValue(
        taskSearchResultsAtom
    );

    const totalResults =
        inventories.length +
        locations.length +
        shelves.length +
        tasks.length;

    return (
        <Box>
            <PageHeading
                title="Universal Warehouse Search"
                description="Find inventory, SKUs, batches, locations, shelves and transport tasks."
            />

            <Card sx={{ mb: 3 }}>
                <CardContent>
                    <TextField
                        fullWidth
                        autoFocus
                        value={query}
                        onChange={(event) =>
                            setQuery(event.target.value)
                        }
                        placeholder="Search SKU, LPN, location, shelf or task ID..."
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <AppIcon name="search" />
                                    </InputAdornment>
                                )
                            }
                        }}
                    />

                    <Stack
                        direction="row"
                        flexWrap="wrap"
                        gap={1}
                        sx={{ mt: 2 }}
                    >
                        {[
                            "A001",
                            "B001",
                            "L001",
                            "S01",
                            "BY002"
                        ].map((example) => (
                            <Chip
                                key={example}
                                label={example}
                                clickable
                                variant="outlined"
                                onClick={() =>
                                    setQuery(example)
                                }
                            />
                        ))}
                    </Stack>
                </CardContent>
            </Card>

            {!query.trim() ? (
                <Card>
                    <EmptyState
                        message="Enter a warehouse identifier to begin searching."
                    />
                </Card>
            ) : (
                <>
                    <Typography
                        color="text.secondary"
                        sx={{ mb: 2 }}
                    >
                        {totalResults} results found
                    </Typography>

                    {totalResults === 0 && (
                        <Card>
                            <EmptyState
                                message="No matching warehouse records were found."
                            />
                        </Card>
                    )}

                    <Stack spacing={3}>
                        {inventories.length > 0 && (
                            <Card>
                                <CardContent>
                                    <Typography
                                        variant="h6"
                                        sx={{ mb: 2 }}
                                    >
                                        Inventory (
                                        {inventories.length})
                                    </Typography>

                                    <TableContainer>
                                        <Table size="small">
                                            <TableHead>
                                                <TableRow>
                                                    <TableCell>
                                                        Inventory ID
                                                    </TableCell>
                                                    <TableCell>
                                                        Material
                                                    </TableCell>
                                                    <TableCell>
                                                        SKU
                                                    </TableCell>
                                                    <TableCell>
                                                        Location
                                                    </TableCell>
                                                    <TableCell align="right">
                                                        Quantity
                                                    </TableCell>
                                                </TableRow>
                                            </TableHead>

                                            <TableBody>
                                                {inventories.map(
                                                    (item) => (
                                                        <TableRow
                                                            key={
                                                                item.code
                                                            }
                                                            hover
                                                        >
                                                            <TableCell>
                                                                {
                                                                    item.code
                                                                }
                                                            </TableCell>

                                                            <TableCell>
                                                                {
                                                                    item.materialName
                                                                }
                                                            </TableCell>

                                                            <TableCell>
                                                                {
                                                                    item.materialCode
                                                                }
                                                            </TableCell>

                                                            <TableCell>
                                                                <Chip
                                                                    size="small"
                                                                    label={
                                                                        item.locationCode ??
                                                                        "Unlocated"
                                                                    }
                                                                    color={
                                                                        item.locationCode
                                                                            ? "success"
                                                                            : "warning"
                                                                    }
                                                                    variant="outlined"
                                                                />
                                                            </TableCell>

                                                            <TableCell align="right">
                                                                {
                                                                    item.qty
                                                                }
                                                            </TableCell>
                                                        </TableRow>
                                                    )
                                                )}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                </CardContent>
                            </Card>
                        )}

                        {locations.length > 0 && (
                            <Card>
                                <CardContent>
                                    <Typography
                                        variant="h6"
                                        sx={{ mb: 2 }}
                                    >
                                        Locations (
                                        {locations.length})
                                    </Typography>

                                    <Stack
                                        spacing={2}
                                        divider={<Divider />}
                                    >
                                        {locations.map(
                                            (location) => (
                                                <Box
                                                    key={
                                                        location.code
                                                    }
                                                >
                                                    <Stack
                                                        direction="row"
                                                        justifyContent="space-between"
                                                        alignItems="center"
                                                    >
                                                        <Typography
                                                            fontWeight={700}
                                                        >
                                                            {
                                                                location.code
                                                            }
                                                        </Typography>

                                                        <Chip
                                                            size="small"
                                                            label={
                                                                location.status
                                                            }
                                                            sx={{
                                                                color:
                                                                    warehouseStatusColors[
                                                                        location.status
                                                                    ],

                                                                borderColor:
                                                                    warehouseStatusColors[
                                                                        location.status
                                                                    ]
                                                            }}
                                                            variant="outlined"
                                                        />
                                                    </Stack>

                                                    <Typography
                                                        variant="body2"
                                                        color="text.secondary"
                                                    >
                                                        Zone:{" "}
                                                        {
                                                            location.areaCode
                                                        }
                                                        {" · "}
                                                        {
                                                            location.quantity
                                                        }{" "}
                                                        inventory units
                                                    </Typography>

                                                    {location.issues.map(
                                                        (issue) => (
                                                            <Typography
                                                                key={issue}
                                                                variant="caption"
                                                                color="error.main"
                                                                display="block"
                                                            >
                                                                {
                                                                    issue
                                                                }
                                                            </Typography>
                                                        )
                                                    )}
                                                </Box>
                                            )
                                        )}
                                    </Stack>
                                </CardContent>
                            </Card>
                        )}

                        {shelves.length > 0 && (
                            <Card>
                                <CardContent>
                                    <Typography
                                        variant="h6"
                                        sx={{ mb: 2 }}
                                    >
                                        Shelves (
                                        {shelves.length})
                                    </Typography>

                                    <Stack
                                        spacing={2}
                                        divider={<Divider />}
                                    >
                                        {shelves.map(
                                            (shelf) => (
                                                <Box
                                                    key={
                                                        shelf.code
                                                    }
                                                >
                                                    <Typography
                                                        fontWeight={700}
                                                    >
                                                        {
                                                            shelf.code
                                                        }
                                                    </Typography>

                                                    <Typography
                                                        variant="body2"
                                                        color="text.secondary"
                                                    >
                                                        Model:{" "}
                                                        {
                                                            shelf.model
                                                        }
                                                        {" · "}
                                                        Location:{" "}
                                                        {shelf.locationCode ??
                                                            "Unlocated"}
                                                        {" · "}
                                                        {shelf.enabled
                                                            ? "Enabled"
                                                            : "Disabled"}
                                                    </Typography>
                                                </Box>
                                            )
                                        )}
                                    </Stack>
                                </CardContent>
                            </Card>
                        )}

                        {tasks.length > 0 && (
                            <Card>
                                <CardContent>
                                    <Typography
                                        variant="h6"
                                        sx={{ mb: 2 }}
                                    >
                                        Transport Tasks (
                                        {tasks.length})
                                    </Typography>

                                    <Stack
                                        spacing={2}
                                        divider={<Divider />}
                                    >
                                        {tasks.map(
                                            (task) => (
                                                <Box
                                                    key={
                                                        task.code
                                                    }
                                                >
                                                    <Typography
                                                        fontWeight={700}
                                                    >
                                                        {
                                                            task.code
                                                        }
                                                        {" — "}
                                                        {
                                                            task.businessTypeName
                                                        }
                                                    </Typography>

                                                    <Typography
                                                        variant="body2"
                                                        color="text.secondary"
                                                    >
                                                        {
                                                            task.startLocationCode
                                                        }
                                                        {" → "}
                                                        {
                                                            task.endLocationCode
                                                        }
                                                        {" · Shelf: "}
                                                        {
                                                            task.shelfCode
                                                        }
                                                    </Typography>
                                                </Box>
                                            )
                                        )}
                                    </Stack>
                                </CardContent>
                            </Card>
                        )}
                    </Stack>
                </>
            )}
        </Box>
    );
}

/* =========================================================
   6. LOCATION INTELLIGENCE PAGE
   ========================================================= */

function LocationsPage() {
    const locations = useAtomValue(
        locationIntelligenceAtom
    );

    const [query, setQuery] = useState("");

    const [statusFilter, setStatusFilter] =
        useState("all");

    const filteredLocations = locations.filter(
        (location) => {
            const search = query
                .trim()
                .toLowerCase();

            const matchesQuery = [
                location.code,
                location.areaCode,
                location.externalCode
            ].some((value) =>
                String(value ?? "")
                    .toLowerCase()
                    .includes(search)
            );

            const matchesStatus =
                statusFilter === "all" ||
                location.status === statusFilter;

            return matchesQuery && matchesStatus;
        }
    );

    return (
        <Box>
            <PageHeading
                title="Location Intelligence"
                description="Investigate storage availability, occupancy, reservations and location restrictions."
            />

            <Card sx={{ mb: 3 }}>
                <CardContent>
                    <TextField
                        fullWidth
                        value={query}
                        onChange={(event) =>
                            setQuery(event.target.value)
                        }
                        placeholder="Search location or zone..."
                    />

                    <Stack
                        direction="row"
                        flexWrap="wrap"
                        gap={1}
                        sx={{ mt: 2 }}
                    >
                        {[
                            "all",
                            "available",
                            "occupied",
                            "reserved",
                            "disabled",
                            "exception"
                        ].map((status) => (
                            <Chip
                                key={status}
                                clickable
                                label={
                                    status.charAt(0)
                                        .toUpperCase() +
                                    status.slice(1)
                                }
                                color={
                                    statusFilter === status
                                        ? "primary"
                                        : "default"
                                }
                                variant={
                                    statusFilter === status
                                        ? "filled"
                                        : "outlined"
                                }
                                onClick={() =>
                                    setStatusFilter(status)
                                }
                            />
                        ))}
                    </Stack>
                </CardContent>
            </Card>

            <Card>
                <TableContainer>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>
                                    Location
                                </TableCell>
                                <TableCell>Zone</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>
                                    Occupants
                                </TableCell>
                                <TableCell>
                                    Reservations
                                </TableCell>
                                <TableCell align="right">
                                    Quantity
                                </TableCell>
                                <TableCell>
                                    Diagnostics
                                </TableCell>
                            </TableRow>
                        </TableHead>

                        <TableBody>
                            {filteredLocations.map(
                                (location) => (
                                    <TableRow
                                        key={location.code}
                                        hover
                                    >
                                        <TableCell>
                                            <Typography
                                                fontWeight={700}
                                                variant="body2"
                                            >
                                                {
                                                    location.code
                                                }
                                            </Typography>
                                        </TableCell>

                                        <TableCell>
                                            {
                                                location.areaCode
                                            }
                                        </TableCell>

                                        <TableCell>
                                            <Chip
                                                size="small"
                                                label={
                                                    location.status
                                                }
                                                variant="outlined"
                                                sx={{
                                                    color:
                                                        warehouseStatusColors[
                                                            location.status
                                                        ],

                                                    borderColor:
                                                        warehouseStatusColors[
                                                            location.status
                                                        ]
                                                }}
                                            />
                                        </TableCell>

                                        <TableCell>
                                            {location.occupants
                                                .map(
                                                    (shelf) =>
                                                        shelf.code
                                                )
                                                .join(", ") ||
                                                "None"}
                                        </TableCell>

                                        <TableCell>
                                            {location.reservedBy
                                                .map(
                                                    (task) =>
                                                        task.code
                                                )
                                                .join(", ") ||
                                                "None"}
                                        </TableCell>

                                        <TableCell align="right">
                                            {
                                                location.quantity
                                            }
                                        </TableCell>

                                        <TableCell>
                                            {location.issues
                                                .length > 0 ? (
                                                <Typography
                                                    variant="caption"
                                                    color="error.main"
                                                >
                                                    {location.issues.join(
                                                        "; "
                                                    )}
                                                </Typography>
                                            ) : (
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    No detected conflicts
                                                </Typography>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                )
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                {filteredLocations.length === 0 && (
                    <EmptyState
                        message="No locations match your filters."
                    />
                )}
            </Card>
        </Box>
    );
}

/* =========================================================
   7. EXCEPTION MANAGEMENT CENTER
   ========================================================= */

function ExceptionsPage() {
    const exceptions = useAtomValue(
        warehouseExceptionsAtom
    );

    const summary = useAtomValue(
        exceptionSummaryAtom
    );

    const [filter, setFilter] =
        useState("all");

    const filtered = exceptions.filter(
        (exception) =>
            filter === "all" ||
            exception.severity === filter
    );

    return (
        <Box>
            <PageHeading
                title="Exception Management"
                description="Identify operational problems and investigate recommended corrective actions."
            />

            <Box
                sx={{
                    display: "grid",

                    gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2, 1fr)",
                        lg: "repeat(4, 1fr)"
                    },

                    gap: 2,
                    mb: 3
                }}
            >
                <MetricCard
                    label="Total Exceptions"
                    value={summary.total}
                    description="Detected in current data"
                    icon="alert"
                />

                <MetricCard
                    label="Critical"
                    value={summary.critical}
                    description="Priority investigation"
                    icon="alert"
                    color={COLORS.error}
                />

                <MetricCard
                    label="Warnings"
                    value={summary.warning}
                    description="Operational review"
                    icon="clock"
                    color={COLORS.warning}
                />

                <MetricCard
                    label="Informational"
                    value={summary.info}
                    description="Recorded restrictions"
                    icon="layers"
                    color={COLORS.info}
                />
            </Box>

            <Alert
                severity="info"
                sx={{ mb: 3 }}
            >
                Recommendations are advisory. Verify
                all corrective actions in the source
                WMS before changing inventory,
                location restrictions or equipment
                assignments.
            </Alert>

            <Stack
                direction="row"
                flexWrap="wrap"
                gap={1}
                sx={{ mb: 3 }}
            >
                {[
                    "all",
                    "critical",
                    "warning",
                    "info"
                ].map((item) => (
                    <Chip
                        key={item}
                        label={
                            item.charAt(0).toUpperCase() +
                            item.slice(1)
                        }
                        clickable
                        color={
                            filter === item
                                ? "primary"
                                : "default"
                        }
                        variant={
                            filter === item
                                ? "filled"
                                : "outlined"
                        }
                        onClick={() =>
                            setFilter(item)
                        }
                    />
                ))}
            </Stack>

            <Stack spacing={2}>
                {filtered.map((exception) => (
                    <Card key={exception.id}>
                        <CardContent>
                            <Stack
                                direction={{
                                    xs: "column",
                                    sm: "row"
                                }}
                                justifyContent="space-between"
                                alignItems={{
                                    xs: "flex-start",
                                    sm: "center"
                                }}
                                spacing={1}
                                sx={{ mb: 2 }}
                            >
                                <Box>
                                    <Typography
                                        variant="overline"
                                        color="text.secondary"
                                    >
                                        {exception.entity}
                                    </Typography>

                                    <Typography variant="h6">
                                        {exception.code}
                                    </Typography>
                                </Box>

                                <SeverityChip
                                    severity={
                                        exception.severity
                                    }
                                />
                            </Stack>

                            <Typography
                                fontWeight={600}
                                sx={{ mb: 2 }}
                            >
                                {exception.message}
                            </Typography>

                            <Box
                                sx={{
                                    p: 2,
                                    borderRadius: 2,
                                    bgcolor:
                                        "action.hover"
                                }}
                            >
                                <Typography
                                    variant="caption"
                                    fontWeight={700}
                                    color="text.secondary"
                                >
                                    RECOMMENDED ACTION
                                </Typography>

                                <Typography
                                    variant="body2"
                                    sx={{ mt: 0.5 }}
                                >
                                    {
                                        exception.recommendedAction
                                    }
                                </Typography>
                            </Box>
                        </CardContent>
                    </Card>
                ))}

                {filtered.length === 0 && (
                    <Alert severity="success">
                        No exceptions match the
                        selected severity.
                    </Alert>
                )}
            </Stack>
        </Box>
    );
}

/* =========================================================
   8. WAREHOUSE ANALYTICS
   ========================================================= */

function AnalyticsPage() {
    const zones = useAtomValue(
        zoneAnalyticsAtom
    );

    const skus = useAtomValue(
        skuAnalyticsAtom
    );

    const kpi = useAtomValue(
        warehouseKpiAtom
    );

    return (
        <Box>
            <PageHeading
                title="Warehouse Analytics"
                description="Monitor storage capacity, zone performance and SKU distribution."
            />

            <Box
                sx={{
                    display: "grid",

                    gridTemplateColumns: {
                        xs: "1fr",
                        md: "repeat(3, 1fr)"
                    },

                    gap: 2,
                    mb: 3
                }}
            >
                <MetricCard
                    label="Storage Utilization"
                    value={`${kpi.utilizationPercent}%`}
                    description="Current enabled locations"
                    icon="analytics"
                />

                <MetricCard
                    label="Unique SKUs"
                    value={kpi.uniqueSkus}
                    description="Distinct material codes"
                    icon="inventory"
                />

                <MetricCard
                    label="Unique Batches"
                    value={kpi.uniqueBatches}
                    description="SKU and batch combinations"
                    icon="layers"
                />
            </Box>

            <Card sx={{ mb: 3 }}>
                <CardContent>
                    <Typography
                        variant="h6"
                        sx={{ mb: 3 }}
                    >
                        Zone Utilization
                    </Typography>

                    <Stack spacing={3}>
                        {zones
                            .filter(
                                (zone) =>
                                    zone.totalLocations > 0
                            )
                            .map((zone) => (
                                <Box key={zone.code}>
                                    <Stack
                                        direction="row"
                                        justifyContent="space-between"
                                        sx={{ mb: 1 }}
                                    >
                                        <Typography
                                            fontWeight={700}
                                        >
                                            Zone {zone.code}
                                        </Typography>

                                        <Typography
                                            fontWeight={700}
                                        >
                                            {
                                                zone.utilizationPercent
                                            }
                                            %
                                        </Typography>
                                    </Stack>

                                    <LinearProgress
                                        variant="determinate"
                                        value={Math.min(
                                            100,
                                            Math.max(
                                                0,
                                                zone.utilizationPercent
                                            )
                                        )}
                                        color={
                                            zone.utilizationPercent >= 90
                                                ? "error"
                                                : zone.utilizationPercent >= 75
                                                    ? "warning"
                                                    : "primary"
                                        }
                                        sx={{
                                            height: 10,
                                            borderRadius: 5
                                        }}
                                    />

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {zone.occupied} occupied
                                        {" · "}
                                        {zone.available} available
                                        {" · "}
                                        {zone.inventoryUnits} units
                                    </Typography>
                                </Box>
                            ))}
                    </Stack>
                </CardContent>
            </Card>

            <Card>
                <CardContent>
                    <Typography
                        variant="h6"
                        sx={{ mb: 2 }}
                    >
                        SKU Inventory Distribution
                    </Typography>

                    <TableContainer>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>SKU</TableCell>
                                    <TableCell>Material</TableCell>
                                    <TableCell align="right">
                                        Quantity
                                    </TableCell>
                                    <TableCell align="right">
                                        Records
                                    </TableCell>
                                    <TableCell>Locations</TableCell>
                                    <TableCell>Batches</TableCell>
                                </TableRow>
                            </TableHead>

                            <TableBody>
                                {skus.map((sku) => (
                                    <TableRow
                                        key={sku.materialCode}
                                        hover
                                    >
                                        <TableCell>
                                            {sku.materialCode}
                                        </TableCell>

                                        <TableCell>
                                            {sku.materialName}
                                        </TableCell>

                                        <TableCell align="right">
                                            {sku.totalQuantity}
                                        </TableCell>

                                        <TableCell align="right">
                                            {sku.inventoryRecords}
                                        </TableCell>

                                        <TableCell>
                                            {sku.locations.join(
                                                ", "
                                            ) || "Unlocated"}
                                        </TableCell>

                                        <TableCell>
                                            {sku.batches.join(
                                                ", "
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>

                    {skus.length === 0 && (
                        <EmptyState
                            message="No inventory data is available."
                        />
                    )}
                </CardContent>
            </Card>
        </Box>
    );
}

/* =========================================================
   9. DATA SOURCE AND SYSTEM INFORMATION
   ========================================================= */

function SystemPage() {
    const warehouseId = useAtomValue(
        warehouseIdAtom
    );

    const warehouseName = useAtomValue(
        warehouseNameAtom
    );

    const freshness = useAtomValue(
        dataFreshnessAtom
    );

    const loading = useAtomValue(
        warehouseLoadingAtom
    );

    const error = useAtomValue(
        warehouseErrorAtom
    );

    return (
        <Box>
            <PageHeading
                title="System Information"
                description="Warehouse configuration and data source status."
            />

            <Card sx={{ mb: 3 }}>
                <CardContent>
                    <Typography
                        variant="h6"
                        sx={{ mb: 3 }}
                    >
                        Warehouse Configuration
                    </Typography>

                    <Stack
                        spacing={2}
                        divider={<Divider />}
                    >
                        {[
                            {
                                label: "Application",
                                value: APP_NAME
                            },
                            {
                                label: "Version",
                                value: APP_VERSION
                            },
                            {
                                label: "Warehouse ID",
                                value: warehouseId
                            },
                            {
                                label: "Warehouse Name",
                                value: warehouseName
                            },
                            {
                                label: "Data Source",
                                value: freshness.isDemo
                                    ? "Demonstration Data"
                                    : "Imported Snapshot"
                            },
                            {
                                label: "Last Synchronization",
                                value: formatDate(
                                    freshness.lastSync
                                )
                            },
                            {
                                label: "Synchronization Status",
                                value: loading
                                    ? "Processing"
                                    : error
                                        ? "Error"
                                        : "Idle"
                            }
                        ].map((item) => (
                            <Stack
                                key={item.label}
                                direction={{
                                    xs: "column",
                                    sm: "row"
                                }}
                                justifyContent="space-between"
                                spacing={1}
                            >
                                <Typography
                                    color="text.secondary"
                                >
                                    {item.label}
                                </Typography>

                                <Typography fontWeight={600}>
                                    {item.value}
                                </Typography>
                            </Stack>
                        ))}
                    </Stack>
                </CardContent>
            </Card>

            {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                </Alert>
            )}

            <Card>
                <CardContent>
                    <Typography
                        variant="h6"
                        sx={{ mb: 2 }}
                    >
                        WMS Integration Readiness
                    </Typography>

                    <Typography
                        color="text.secondary"
                        variant="body2"
                        sx={{ mb: 3 }}
                    >
                        The warehouse intelligence engine
                        supports normalized warehouse
                        snapshots. External WMS connectors
                        must be configured separately.
                    </Typography>

                    <Stack
                        spacing={2}
                        divider={<Divider />}
                    >
                        {[
                            "Blue Yonder / JDA",
                            "Manhattan Associates",
                            "SAP Extended Warehouse Management",
                            "Oracle Warehouse Management",
                            "Custom WMS API",
                            "CSV / Excel Integration"
                        ].map((integration) => (
                            <Stack
                                key={integration}
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                                spacing={2}
                            >
                                <Typography
                                    fontWeight={600}
                                    variant="body2"
                                >
                                    {integration}
                                </Typography>

                                <Chip
                                    size="small"
                                    label="Not configured"
                                    variant="outlined"
                                />
                            </Stack>
                        ))}
                    </Stack>
                </CardContent>
            </Card>
        </Box>
    );
}

/* =========================================================
   10. NAVIGATION CONFIGURATION
   ========================================================= */

interface NavigationItem {
    label: string;
    path: string;
    icon: IconName;
}

const navigationItems: NavigationItem[] = [
    {
        label: "Command Center",
        path: "/",
        icon: "dashboard"
    },
    {
        label: "Warehouse Map",
        path: "/map",
        icon: "warehouse"
    },
    {
        label: "Universal Search",
        path: "/search",
        icon: "search"
    },
    {
        label: "Location Intelligence",
        path: "/locations",
        icon: "layers"
    },
    {
        label: "Exceptions",
        path: "/exceptions",
        icon: "alert"
    },
    {
        label: "Warehouse Analytics",
        path: "/analytics",
        icon: "analytics"
    },
    {
        label: "Map Editor",
        path: "/editor",
        icon: "editor"
    },
    {
        label: "System Information",
        path: "/system",
        icon: "settings"
    }
];

/* =========================================================
   11. THEME PREFERENCE MANAGEMENT
   ========================================================= */

const THEME_STORAGE_KEY = "wcm-theme-mode";

function readThemePreference(): "light" | "dark" {
    try {
        return localStorage.getItem(
            THEME_STORAGE_KEY
        ) === "dark"
            ? "dark"
            : "light";
    } catch {
        return "light";
    }
}

/* =========================================================
   12. ENTERPRISE APPLICATION SHELL
   ========================================================= */

function EnterpriseLayout() {
    const navigate = useNavigate();

    const location = useLocation();

    const desktop = useMediaQuery(
        "(min-width:1100px)"
    );

    const [mobileOpen, setMobileOpen] =
        useState(false);

    const [mode, setMode] = useState<
        "light" | "dark"
    >(readThemePreference);

    const warehouseName = useAtomValue(
        warehouseNameAtom
    );

    const freshness = useAtomValue(
        dataFreshnessAtom
    );

    const exceptions = useAtomValue(
        exceptionSummaryAtom
    );

    const loading = useAtomValue(
        warehouseLoadingAtom
    );

    const error = useAtomValue(
        warehouseErrorAtom
    );

    const [query, setQuery] = useAtom(
        warehouseSearchAtom
    );

    const theme = useMemo(
        () => createEnterpriseTheme(mode),
        [mode]
    );

    useEffect(() => {
        try {
            localStorage.setItem(
                THEME_STORAGE_KEY,
                mode
            );
        } catch {
            // The application remains usable when
            // browser storage is unavailable.
        }
    }, [mode]);

    const currentPage =
        navigationItems.find(
            (item) =>
                item.path === location.pathname
        )?.label ?? "Warehouse Intelligence";

    const isMapPage =
        location.pathname === "/map" ||
        location.pathname === "/editor";

    function navigateTo(path: string) {
        navigate(path);
        setMobileOpen(false);
    }

    function toggleTheme() {
        setMode((current) =>
            current === "light"
                ? "dark"
                : "light"
        );
    }

    function submitSearch(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (query.trim()) {
            navigateTo("/search");
        }
    }

    const sidebar = (
        <Box
            sx={{
                height: "100%",
                display: "flex",
                flexDirection: "column"
            }}
        >
            <Box sx={{ p: 3 }}>
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1.5}
                >
                    <Box
                        sx={{
                            width: 42,
                            height: 42,
                            borderRadius: 2,
                            bgcolor: COLORS.blue,
                            display: "grid",
                            placeItems: "center",
                            color: "#FFFFFF"
                        }}
                    >
                        <AppIcon
                            name="warehouse"
                            size={25}
                        />
                    </Box>

                    <Box>
                        <Typography
                            fontSize={19}
                            fontWeight={800}
                            color="#FFFFFF"
                            letterSpacing="-0.5px"
                        >
                            VID WMS
                        </Typography>

                        <Typography
                            fontSize={10}
                            color="#94A3B8"
                            letterSpacing="1.5px"
                            fontWeight={600}
                        >
                            INTELLIGENCE
                        </Typography>
                    </Box>
                </Stack>
            </Box>

            <Divider
                sx={{
                    borderColor: "#263449"
                }}
            />

            <Box
                sx={{
                    mx: 2,
                    mt: 2,
                    p: 1.5,
                    bgcolor: COLORS.navyLight,
                    border: "1px solid #263449",
                    borderRadius: 2
                }}
            >
                <Typography
                    fontSize={10}
                    color="#94A3B8"
                    fontWeight={700}
                    letterSpacing="0.7px"
                >
                    ACTIVE FACILITY
                </Typography>

                <Typography
                    fontSize={13}
                    fontWeight={700}
                    color="#F8FAFC"
                    sx={{ mt: 0.5 }}
                >
                    {warehouseName}
                </Typography>

                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                    sx={{ mt: 1 }}
                >
                    <Box
                        sx={{
                            width: 7,
                            height: 7,
                            borderRadius: "50%",
                            bgcolor: freshness.isDemo
                                ? COLORS.warning
                                : COLORS.blueLight
                        }}
                    />

                    <Typography
                        fontSize={11}
                        color="#94A3B8"
                    >
                        {freshness.isDemo
                            ? "Demo environment"
                            : "Imported snapshot"}
                    </Typography>
                </Stack>
            </Box>

            <Typography
                sx={{
                    px: 3,
                    pt: 3,
                    pb: 1,
                    color: "#64748B",
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: "1px"
                }}
            >
                WORKSPACE
            </Typography>

            <List
                disablePadding
                sx={{
                    px: 1.5,
                    flex: 1
                }}
            >
                {navigationItems.map((item) => {
                    const selected =
                        location.pathname === item.path;

                    return (
                        <ListItemButton
                            key={item.path}
                            selected={selected}
                            onClick={() =>
                                navigateTo(item.path)
                            }
                            sx={{
                                minHeight: 46,
                                borderRadius: 2,
                                mb: 0.5,
                                gap: 1.5,

                                color: selected
                                    ? "#FFFFFF"
                                    : "#94A3B8",

                                "&.Mui-selected": {
                                    bgcolor: COLORS.blue
                                },

                                "&.Mui-selected:hover": {
                                    bgcolor: COLORS.blueDark
                                },

                                "&:hover": {
                                    bgcolor: COLORS.navyHover,
                                    color: "#FFFFFF"
                                }
                            }}
                        >
                            <AppIcon
                                name={item.icon}
                                size={19}
                            />

                            <ListItemText
                                primary={item.label}
                                slotProps={{
                                    primary: {
                                        fontSize: 13,
                                        fontWeight: selected
                                            ? 700
                                            : 500
                                    }
                                }}
                            />

                            {item.path === "/exceptions" &&
                                exceptions.critical > 0 && (
                                    <Box
                                        sx={{
                                            minWidth: 22,
                                            px: 0.75,
                                            py: 0.25,
                                            bgcolor:
                                                COLORS.error,
                                            color: "#FFFFFF",
                                            borderRadius: 1,
                                            textAlign: "center",
                                            fontSize: 11,
                                            fontWeight: 700
                                        }}
                                    >
                                        {
                                            exceptions.critical
                                        }
                                    </Box>
                                )}
                        </ListItemButton>
                    );
                })}
            </List>

            <Box
                sx={{
                    p: 2.5,
                    mt: 2,
                    borderTop:
                        "1px solid #263449"
                }}
            >
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1.5}
                >
                    <Avatar
                        sx={{
                            width: 36,
                            height: 36,
                            bgcolor: "#1E3A5F",
                            fontSize: 12,
                            fontWeight: 700
                        }}
                    >
                        WC
                    </Avatar>

                    <Box>
                        <Typography
                            fontSize={12}
                            fontWeight={700}
                            color="#E2E8F0"
                        >
                            Warehouse Workspace
                        </Typography>

                        <Typography
                            fontSize={11}
                            color="#64748B"
                        >
                            Version {APP_VERSION}
                        </Typography>
                    </Box>
                </Stack>
            </Box>
        </Box>
    );

    return (
        <ThemeProvider theme={theme}>
            <CssBaseline enableColorScheme />

            <Box
                sx={{
                    display: "flex",
                    minHeight: "100vh"
                }}
            >
                <AppBar
                    position="fixed"
                    elevation={0}
                    color="inherit"
                    sx={{
                        width: desktop
                            ? `calc(100% - ${DRAWER_WIDTH}px)`
                            : "100%",

                        ml: desktop
                            ? `${DRAWER_WIDTH}px`
                            : 0,

                        borderBottom: 1,
                        borderColor: "divider",
                        bgcolor: "background.paper",
                        color: "text.primary"
                    }}
                >
                    <Toolbar
                        sx={{
                            gap: 2,
                            minHeight: "72px !important"
                        }}
                    >
                        {!desktop && (
                            <IconButton
                                aria-label="Open navigation"
                                onClick={() =>
                                    setMobileOpen(true)
                                }
                            >
                                <AppIcon name="menu" />
                            </IconButton>
                        )}

                        <Box
                            sx={{
                                display: {
                                    xs: "none",
                                    sm: "block"
                                }
                            }}
                        >
                            <Typography
                                fontSize={11}
                                color="text.secondary"
                            >
                                Warehouse Operations
                            </Typography>

                            <Typography
                                fontSize={15}
                                fontWeight={700}
                            >
                                {currentPage}
                            </Typography>
                        </Box>

                        <Box sx={{ flex: 1 }} />

                        <Box
                            component="form"
                            onSubmit={submitSearch}
                            sx={{
                                display: {
                                    xs: "none",
                                    md: "block"
                                },

                                width: {
                                    md: 240,
                                    xl: 340
                                }
                            }}
                        >
                            <TextField
                                fullWidth
                                value={query}
                                onChange={(event) =>
                                    setQuery(
                                        event.target.value
                                    )
                                }
                                placeholder="Search warehouse..."
                                slotProps={{
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <AppIcon
                                                    name="search"
                                                    size={18}
                                                />
                                            </InputAdornment>
                                        )
                                    }
                                }}
                            />
                        </Box>

                        <Tooltip title="Search warehouse">
                            <IconButton
                                aria-label="Search warehouse"
                                onClick={() =>
                                    navigateTo("/search")
                                }
                                sx={{
                                    display: {
                                        xs: "inline-flex",
                                        md: "none"
                                    }
                                }}
                            >
                                <AppIcon name="search" />
                            </IconButton>
                        </Tooltip>

                        <Tooltip
                            title={
                                freshness.isDemo
                                    ? "Demonstration data"
                                    : `Last synchronized: ${formatDate(
                                        freshness.lastSync
                                    )}`
                            }
                        >
                            <Chip
                                size="small"
                                label={
                                    freshness.isDemo
                                        ? "Demo"
                                        : "Snapshot"
                                }
                                color={
                                    freshness.isDemo
                                        ? "warning"
                                        : "info"
                                }
                                variant="outlined"
                            />
                        </Tooltip>

                        <Tooltip
                            title="Operational exceptions"
                        >
                            <IconButton
                                aria-label="View operational exceptions"
                                onClick={() =>
                                    navigateTo("/exceptions")
                                }
                                color={
                                    exceptions.critical > 0
                                        ? "error"
                                        : "default"
                                }
                            >
                                <AppIcon name="alert" />
                            </IconButton>
                        </Tooltip>

                        <Tooltip
                            title={
                                mode === "light"
                                    ? "Enable dark mode"
                                    : "Enable light mode"
                            }
                        >
                            <IconButton
                                aria-label="Toggle color theme"
                                onClick={toggleTheme}
                            >
                                <AppIcon
                                    name={
                                        mode === "light"
                                            ? "moon"
                                            : "sun"
                                    }
                                />
                            </IconButton>
                        </Tooltip>
                    </Toolbar>

                    {loading && <LinearProgress />}
                </AppBar>

                <Box
                    component="nav"
                    sx={{
                        width: desktop
                            ? DRAWER_WIDTH
                            : 0,

                        flexShrink: 0
                    }}
                >
                    {desktop ? (
                        <Drawer
                            variant="permanent"
                            open
                            sx={{
                                "& .MuiDrawer-paper": {
                                    width: DRAWER_WIDTH
                                }
                            }}
                        >
                            {sidebar}
                        </Drawer>
                    ) : (
                        <Drawer
                            variant="temporary"
                            open={mobileOpen}
                            onClose={() =>
                                setMobileOpen(false)
                            }
                            sx={{
                                "& .MuiDrawer-paper": {
                                    width: DRAWER_WIDTH
                                }
                            }}
                        >
                            {sidebar}
                        </Drawer>
                    )}
                </Box>

                <Box
                    component="main"
                    sx={{
                        flexGrow: 1,
                        minWidth: 0,
                        minHeight: "100vh",
                        bgcolor: "background.default",
                        display: "flex",
                        flexDirection: "column"
                    }}
                >
                    <Toolbar
                        sx={{
                            minHeight: "72px !important"
                        }}
                    />

                    {error && (
                        <Alert
                            severity="error"
                            sx={{
                                mx: 2,
                                mt: 2
                            }}
                        >
                            {error}
                        </Alert>
                    )}

                    <Box
                        sx={{
                            flex: 1,

                            p: isMapPage
                                ? 0
                                : {
                                    xs: 2,
                                    md: 3,
                                    xl: 4
                                },

                            minWidth: 0,

                            position: "relative",

                            ...(isMapPage
                                ? {
                                    height:
                                        "calc(100dvh - 72px)",

                                    minHeight: 500,

                                    overflow: "auto"
                                }
                                : {})
                        }}
                    >
                        <Outlet />
                    </Box>

                    {!isMapPage && (
                        <Box
                            component="footer"
                            sx={{
                                px: 3,
                                py: 2,
                                borderTop: 1,
                                borderColor: "divider"
                            }}
                        >
                            <Stack
                                direction={{
                                    xs: "column",
                                    sm: "row"
                                }}
                                justifyContent="space-between"
                                spacing={1}
                            >
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    VID WMS
                                    {" · "}
                                    Warehouse Operations Platform
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {freshness.isDemo
                                        ? "Demonstration environment"
                                        : `Last sync: ${formatDate(
                                            freshness.lastSync
                                        )}`}
                                </Typography>
                            </Stack>
                        </Box>
                    )}
                </Box>
            </Box>
        </ThemeProvider>
    );
}

/* =========================================================
   13. APPLICATION ERROR BOUNDARY
   ========================================================= */

interface ErrorBoundaryProps {
    children: ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
}

class ApplicationErrorBoundary extends Component<
    ErrorBoundaryProps,
    ErrorBoundaryState
> {
    state: ErrorBoundaryState = {
        hasError: false
    };

    static getDerivedStateFromError():
        ErrorBoundaryState {
        return {
            hasError: true
        };
    }

    componentDidCatch(error: Error) {
        console.error(
            "VID WMS application error:",
            error
        );
    }

    render() {
        if (this.state.hasError) {
            return (
                <Box
                    sx={{
                        minHeight: "100vh",
                        display: "grid",
                        placeItems: "center",
                        p: 3
                    }}
                >
                    <Paper
                        sx={{
                            p: 4,
                            maxWidth: 500,
                            textAlign: "center"
                        }}
                    >
                        <Box
                            sx={{
                                color: "error.main",
                                mb: 2
                            }}
                        >
                            <AppIcon
                                name="alert"
                                size={40}
                            />
                        </Box>

                        <Typography
                            variant="h5"
                            sx={{ mb: 2 }}
                        >
                            Application Error
                        </Typography>

                        <Typography
                            color="text.secondary"
                            sx={{ mb: 3 }}
                        >
                            VID WMS encountered an unexpected
                            error. Reload the application
                            to restore the workspace.
                        </Typography>

                        <Button
                            variant="contained"
                            onClick={() =>
                                window.location.reload()
                            }
                        >
                            Reload Application
                        </Button>
                    </Paper>
                </Box>
            );
        }

        return this.props.children;
    }
}

/* =========================================================
   14. ROUTE ERROR HANDLING
   ========================================================= */

function RouteErrorPage() {
    const error = useRouteError();

    const navigate = useNavigate();

    useEffect(() => {
        console.error(
            "VID WMS route error:",
            error
        );
    }, [error]);

    const message = isRouteErrorResponse(error)
        ? `Unable to load this page (${error.status}).`
        : "An unexpected error occurred while loading this page.";

    return (
        <Box
            sx={{
                minHeight: "60vh",
                display: "grid",
                placeItems: "center",
                p: 3
            }}
        >
            <Card sx={{ maxWidth: 500 }}>
                <CardContent
                    sx={{
                        p: 4,
                        textAlign: "center"
                    }}
                >
                    <Typography
                        variant="h5"
                        sx={{ mb: 2 }}
                    >
                        Unable to Load Workspace
                    </Typography>

                    <Typography
                        color="text.secondary"
                        sx={{ mb: 3 }}
                    >
                        {message}
                    </Typography>

                    <Stack
                        direction="row"
                        justifyContent="center"
                        spacing={2}
                    >
                        <Button
                            variant="outlined"
                            onClick={() =>
                                window.location.reload()
                            }
                        >
                            Reload
                        </Button>

                        <Button
                            variant="contained"
                            onClick={() =>
                                navigate("/")
                            }
                        >
                            Command Center
                        </Button>
                    </Stack>
                </CardContent>
            </Card>
        </Box>
    );
}

/* =========================================================
   15. PAGE NOT FOUND
   ========================================================= */

function NotFoundPage() {
    const navigate = useNavigate();

    return (
        <Box
            sx={{
                py: 10,
                textAlign: "center"
            }}
        >
            <Typography
                variant="h4"
                color="primary"
                sx={{
                    fontSize: 64,
                    mb: 1
                }}
            >
                404
            </Typography>

            <Typography variant="h5">
                Workspace Not Found
            </Typography>

            <Typography
                color="text.secondary"
                sx={{ my: 2 }}
            >
                The requested warehouse page
                does not exist.
            </Typography>

            <Button
                variant="contained"
                onClick={() => navigate("/")}
            >
                Return to Command Center
            </Button>
        </Box>
    );
}

/* =========================================================
   16. ENTERPRISE ROUTER
   ========================================================= */

// Keep disabled until warehouse-scoped hydration and writes are verified.
const CLOUD_INTEGRATION_READY = 
    import.meta.env.DEV ||
    import.meta.env.VITE_ENABLE_DEMO_MODE === "true";

function LayoutEditorGuard() {
    const canEdit = useAtomValue(canEditLayoutAtom);
    return canEdit ? <Outlet /> : <Navigate to="/" replace />;
}

function CloudIntegrationGuard() {
    const data = useAtomValue(warehouseDataAtom);
    const navigate = useNavigate();

    if (!data) {
        return <Navigate to="/warehouses" replace />;
    }

    if (CLOUD_INTEGRATION_READY) {
        return <Outlet />;
    }

    return (
        <Box sx={{ maxWidth: 800, mx: "auto", p: { xs: 2, md: 4 }, mt: 5 }}>
            <Stack spacing={3}>
                <Typography variant="overline" color="primary" fontWeight={800}>
                    VID WMS
                </Typography>
                <Typography variant="h4">Warehouse Workspace</Typography>
                <Alert severity="success">
                    Connected to {data.warehouse.name}.
                </Alert>
                <Card>
                    <CardContent>
                        <Typography variant="h5">{data.warehouse.name}</Typography>
                        <Typography color="text.secondary">
                            Authorized warehouse workspace
                        </Typography>
                    </CardContent>
                </Card>
                <Alert severity="warning">
                    The original warehouse store requires its Supabase data adapter.
                    Operational pages remain disabled until warehouse-scoped reads
                    and writes are connected and verified.
                </Alert>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <Button variant="contained" onClick={() => navigate("/warehouses")}>
                        Return to Warehouses
                    </Button>
                    <Button variant="outlined" onClick={() => navigate("/onboarding")}>
                        Create Workspace
                    </Button>
                </Stack>
            </Stack>
        </Box>
    );
}

const router = createBrowserRouter([
    // ========================================================
    // PUBLIC AUTHENTICATION ROUTES
    // ========================================================

    {
        path: "/login",
        element: <Login />,
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/register",
        element: <Register />,
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/forgot-password",
        element: <ForgotPassword />,
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/reset-password",
        element: <ResetPassword />,
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/auth/callback",
        element: <AuthCallback />,
        errorElement: <RouteErrorPage />,
    },

    // ========================================================
    // VID WMS ACADEMY
    // ========================================================

    {
        path: "/help",
        element: <EasyWMS />,
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/easy-wms",
        element: <Navigate to="/help" replace />,
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/academy",
        element: <Navigate to="/help" replace />,
        errorElement: <RouteErrorPage />,
    },

    // ========================================================
    // PUBLIC MARKETING PAGES
    // ========================================================

    {
        path: "/features",
        element: <MarketingPage slug="features" />,
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/features/:slug",
        element: <MarketingPage />,
        errorElement: <RouteErrorPage />,
    },

    // ========================================================
    // COMPETITOR COMPARISON PAGES
    // ========================================================

    {
        path: "/compare",
        element: <MarketingPage slug="compare" />,
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/compare/:slug",
        element: <MarketingPage />,
        errorElement: <RouteErrorPage />,
    },

    // ========================================================
    // ENTERPRISE PRICING AND FINANCIAL CALCULATORS
    // ========================================================

    {
        path: "/pricing",
        element: <MarketingPage slug="pricing" />,
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/roi-calculator",
        element: <MarketingPage slug="roi-calculator" />,
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/total-cost-of-ownership",
        element: (
            <MarketingPage slug="total-cost-of-ownership" />
        ),
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/enterprise-pricing",
        element: <Navigate to="/pricing" replace />,
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/calculators",
        element: <Navigate to="/roi-calculator" replace />,
        errorElement: <RouteErrorPage />,
    },

    // ========================================================
    // WAREHOUSE INTEGRATIONS
    // ========================================================

    {
        path: "/integrations",
        element: <MarketingPage slug="integrations" />,
        errorElement: <RouteErrorPage />,
    },

    // ========================================================
    // WHY VID WMS
    // ========================================================

    {
        path: "/why-easy-wms",
        element: <MarketingPage slug="why-easy-wms" />,
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/why-wcm",
        element: <Navigate to="/why-easy-wms" replace />,
        errorElement: <RouteErrorPage />,
    },

    // ========================================================
    // INDUSTRY AND SOLUTION SEO PAGES
    // ========================================================

    {
        path: "/enterprise-warehouse-management",
        element: (
            <MarketingPage slug="enterprise-warehouse-management" />
        ),
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/warehouse-management-for-beginners",
        element: (
            <MarketingPage slug="warehouse-management-for-beginners" />
        ),
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/warehouse-management-for-small-business",
        element: (
            <MarketingPage slug="warehouse-management-for-small-business" />
        ),
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/warehouse-management-for-3pl",
        element: (
            <MarketingPage slug="warehouse-management-for-3pl" />
        ),
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/warehouse-management-training",
        element: (
            <MarketingPage slug="warehouse-management-training" />
        ),
        errorElement: <RouteErrorPage />,
    },

    // ========================================================
    // LOCATION VIDEO INTELLIGENCE
    // ========================================================

    {
        path: "/warehouse-video-management",
        element: (
            <MarketingPage slug="warehouse-video-management" />
        ),
        errorElement: <RouteErrorPage />,
    },
    {
        path: "/location-video",
        element: (
            <Navigate to="/features/location-video" replace />
        ),
        errorElement: <RouteErrorPage />,
    },

    // ========================================================
    // PROTECTED APPLICATION ROUTES
    // ========================================================

    {
        element: <ProtectedRoute />,
        errorElement: <RouteErrorPage />,

        children: [
            // ================================================
            // WAREHOUSE WORKSPACE MANAGEMENT
            // ================================================

            {
                path: "/warehouses",
                element: <Warehouses />,
                errorElement: <RouteErrorPage />,
            },
            {
                path: "/onboarding",
                element: <Onboarding />,
                errorElement: <RouteErrorPage />,
            },

            // ================================================
            // WAREHOUSE ACCESS CONTROL
            // ================================================

            {
                element: <WarehouseGuard />,
                errorElement: <RouteErrorPage />,

                children: [
                    // ========================================
                    // CLOUD DATA INTEGRATION CONTROL
                    // ========================================

                    {
                        element: <CloudIntegrationGuard />,
                        errorElement: <RouteErrorPage />,

                        children: [
                            // ================================
                            // ENTERPRISE APPLICATION LAYOUT
                            // ================================

                            {
                                path: "/",
                                Component: EnterpriseLayout,
                                errorElement: <RouteErrorPage />,

                                children: [
                                    // ========================
                                    // COMMAND CENTER
                                    // ========================

                                    {
                                        index: true,
                                        Component: DashboardPage,
                                    },
                                    {
                                        path: "dashboard",
                                        Component: DashboardPage,
                                    },

                                    // ========================
                                    // VISUAL WAREHOUSE MAP
                                    // ========================

                                    {
                                        path: "map",
                                        Component: Home,
                                    },

                                    // ========================
                                    // WAREHOUSE SEARCH
                                    // ========================

                                    {
                                        path: "search",
                                        Component: WarehouseSearchPage,
                                    },

                                    // ========================
                                    // STORAGE LOCATIONS
                                    // ========================

                                    {
                                        path: "locations",
                                        Component: LocationsPage,
                                    },

                                    // ========================
                                    // EXCEPTION MANAGEMENT
                                    // ========================

                                    {
                                        path: "exceptions",
                                        Component: ExceptionsPage,
                                    },

                                    // ========================
                                    // WAREHOUSE ANALYTICS
                                    // ========================

                                    {
                                        path: "analytics",
                                        Component: AnalyticsPage,
                                    },

                                    // ========================
                                    // WAREHOUSE DESIGN STUDIO
                                    // ========================

                                    {
                                        element: <LayoutEditorGuard />,

                                        children: [
                                            {
                                                path: "editor",
                                                Component: Editor,
                                            },
                                        ],
                                    },

                                    // ========================
                                    // SYSTEM ADMINISTRATION
                                    // ========================

                                    {
                                        path: "system",
                                        Component: SystemPage,
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
        ],
    },

    // ========================================================
    // GLOBAL PAGE NOT FOUND
    // ========================================================

    {
        path: "*",
        element: <NotFoundPage />,
        errorElement: <RouteErrorPage />,
    },
]);

/* =========================================================
   17. GLOBAL ERROR NOTIFICATIONS
   ========================================================= */

function GlobalErrorNotifications() {
    useEffect(() => {
        const handleRejection = (
            event: PromiseRejectionEvent
        ) => {
            console.error(
                "Unhandled promise rejection:",
                event.reason
            );

            enqueueSnackbar(
                "An unexpected operation failed. Please try again.",
                {
                    variant: "error",
                    preventDuplicate: true,
                    autoHideDuration: 6000
                }
            );
        };

        const handleError = (
            event: ErrorEvent
        ) => {
            console.error(
                "Unhandled application error:",
                event.error ?? event.message
            );

            enqueueSnackbar(
                "An unexpected application error occurred.",
                {
                    variant: "error",
                    preventDuplicate: true,
                    autoHideDuration: 6000
                }
            );
        };

        window.addEventListener(
            "unhandledrejection",
            handleRejection
        );

        window.addEventListener(
            "error",
            handleError
        );

        return () => {
            window.removeEventListener(
                "unhandledrejection",
                handleRejection
            );

            window.removeEventListener(
                "error",
                handleError
            );
        };
    }, []);

    return null;
}

/* =========================================================
   18. APPLICATION ROOT
   ========================================================= */

const fallbackTheme = createEnterpriseTheme("light");

export function App() {
    useEffect(() => {
        document.title =
            "VID WMS | Warehouse Command Center";
    }, []);

    return (
        <ThemeProvider theme={fallbackTheme}>
            <CssBaseline enableColorScheme />

            <ApplicationErrorBoundary>
                <SnackbarProvider
                    maxSnack={4}
                    preventDuplicate
                    autoHideDuration={5000}
                    anchorOrigin={{
                        vertical: "top",
                        horizontal: "right"
                    }}
                >
                    <GlobalErrorNotifications />

                    <AuthProvider>
                        <DialogsProvider>
                            <RouterProvider router={router} />
                        </DialogsProvider>
                    </AuthProvider>
                </SnackbarProvider>
            </ApplicationErrorBoundary>
        </ThemeProvider>
    );
}

/* =========================================================
   END OF VID WMS ENTERPRISE APPLICATION
   ========================================================= */
export default App;
