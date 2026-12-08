import {
    Box,
    Stack,
    Paper,
    Typography,
    Button,
    Chip,
    Tooltip,
    IconButton,
    Divider,
    alpha,
    useTheme,
} from "@mui/material";

import WarehouseRoundedIcon from "@mui/icons-material/WarehouseRounded";
import MapRoundedIcon from "@mui/icons-material/MapRounded";
import LayersRoundedIcon from "@mui/icons-material/LayersRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import FullscreenRoundedIcon from "@mui/icons-material/FullscreenRounded";
import FullscreenExitRoundedIcon from "@mui/icons-material/FullscreenExitRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import GridViewRoundedIcon from "@mui/icons-material/GridViewRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";

import { TransportTaskCounter } from "./TransportTaskCounter";
import { SearchBar } from "./SearchBar";
import { CtrlGroup } from "./CtrlGroup";
import { ViewPort } from "./ViewPort";
import { LoadingProgress } from "../../components/LoadingProgress";

import {
    useEffect,
    useState,
    useRef,
    useCallback,
    type ReactNode,
} from "react";

import { useAtomValue } from "jotai";
import { mapSizeAtom } from "../../store";

import { useNavigate } from "react-router";
import { enqueueSnackbar } from "notistack";

interface OverviewCardProps {
    title: string;
    value: string;
    description: string;
    color: string;
    icon: ReactNode;
}

function OverviewCard({
    title,
    value,
    description,
    color,
    icon,
}: OverviewCardProps) {
    const theme = useTheme();

    return (
        <Paper
            elevation={0}
            sx={{
                p: 2,
                borderRadius: 3,
                border: `1px solid ${theme.palette.divider}`,
                bgcolor: theme.palette.background.paper,
                transition: "box-shadow 160ms ease",

                "&:hover": {
                    boxShadow: `0 4px 16px ${alpha(
                        color,
                        0.12
                    )}`,
                },
            }}
        >
            <Stack
                direction="row"
                alignItems="flex-start"
                spacing={1.5}
            >
                <Box
                    sx={{
                        width: 42,
                        height: 42,
                        borderRadius: 2.5,
                        display: "grid",
                        placeItems: "center",
                        bgcolor: alpha(color, 0.12),
                        color,
                        flexShrink: 0,
                    }}
                >
                    {icon}
                </Box>

                <Box sx={{ minWidth: 0 }}>
                    <Typography
                        variant="caption"
                        color="text.secondary"
                        fontWeight={600}
                    >
                        {title}
                    </Typography>

                    <Typography
                        variant="h6"
                        sx={{
                            fontWeight: 800,
                            letterSpacing: "-0.5px",
                            lineHeight: 1.4,
                            overflowWrap: "anywhere",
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
            </Stack>
        </Paper>
    );
}

const MAP_LEGEND = [
    {
        label: "Available",
        color: "#10B981",
        background: "#D1FAE5",
    },
    {
        label: "Occupied",
        color: "#3B82F6",
        background: "#DBEAFE",
    },
    {
        label: "Reserved",
        color: "#F59E0B",
        background: "#FEF3C7",
    },
    {
        label: "In transit",
        color: "#8B5CF6",
        background: "#EDE9FE",
    },
    {
        label: "Exception",
        color: "#EF4444",
        background: "#FEE2E2",
    },
    {
        label: "Disabled",
        color: "#94A3B8",
        background: "#E2E8F0",
    },
];

export function Home() {
    const theme = useTheme();
    const navigate = useNavigate();

    const darkMode = theme.palette.mode === "dark";

    const mapSize = useAtomValue(mapSizeAtom);

    const mapWorkspaceRef =
        useRef<HTMLDivElement | null>(null);

    const [fullscreen, setFullscreen] = useState(false);

    const [currentTime, setCurrentTime] = useState(
        new Date()
    );

    const colors = {
        background: darkMode ? "#0B1220" : "#F8FAFC",
        surface: darkMode ? "#111C30" : "#FFFFFF",
        border: darkMode ? "#263449" : "#E2E8F0",
        text: darkMode ? "#F8FAFC" : "#0F172A",
        muted: darkMode ? "#94A3B8" : "#64748B",
        primary: "#2563EB",
        success: "#10B981",
        purple: "#8B5CF6",
    };

    const mapWidth = Number(mapSize?.w ?? 0);
    const mapHeight = Number(mapSize?.h ?? 0);

    const mapReady =
        Number.isFinite(mapWidth) &&
        Number.isFinite(mapHeight) &&
        mapWidth > 0 &&
        mapHeight > 0;

    // Update the workspace clock every minute.
    useEffect(() => {
        const interval = window.setInterval(() => {
            setCurrentTime(new Date());
        }, 60_000);

        return () => {
            window.clearInterval(interval);
        };
    }, []);

    // Keep fullscreen state synchronized.
    useEffect(() => {
        const handleFullscreenChange = () => {
            setFullscreen(
                document.fullscreenElement ===
                    mapWorkspaceRef.current
            );
        };

        document.addEventListener(
            "fullscreenchange",
            handleFullscreenChange
        );

        return () => {
            document.removeEventListener(
                "fullscreenchange",
                handleFullscreenChange
            );
        };
    }, []);

    // Toggle the fullscreen warehouse map.
    const toggleFullscreen = useCallback(async () => {
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
                return;
            }

            if (
                !mapWorkspaceRef.current?.requestFullscreen
            ) {
                enqueueSnackbar(
                    "Fullscreen is unavailable in this browser.",
                    { variant: "warning" }
                );

                return;
            }

            await mapWorkspaceRef.current.requestFullscreen();
        } catch {
            enqueueSnackbar(
                "Unable to change fullscreen mode.",
                { variant: "warning" }
            );
        }
    }, []);

    // Reload the application to request current data.
    const handleRefresh = useCallback(() => {
        window.location.reload();
    }, []);

    return (
        <Box
            data-theme={darkMode ? "dark" : "light"}
            sx={{
                minHeight: "100%",
                width: "100%",
                bgcolor: colors.background,
                color: colors.text,
                p: {
                    xs: 1.5,
                    sm: 2,
                    lg: 3,
                },
                boxSizing: "border-box",
            }}
        >
            <Stack spacing={2.5}>

                {/* Enterprise operations header */}

                <Paper
                    elevation={0}
                    sx={{
                        position: "relative",
                        overflow: "hidden",
                        borderRadius: 4,
                        p: {
                            xs: 2.5,
                            md: 3.5,
                        },
                        color: "#FFFFFF",
                        background:
                            "linear-gradient(120deg, #0F172A 0%, #172554 60%, #312E81 100%)",
                    }}
                >
                    {/* Decorative background */}

                    <Box
                        aria-hidden="true"
                        sx={{
                            position: "absolute",
                            width: 300,
                            height: 300,
                            right: -80,
                            top: -140,
                            borderRadius: "50%",
                            bgcolor: "rgba(96,165,250,0.10)",
                            pointerEvents: "none",
                        }}
                    />

                    <Stack
                        direction={{
                            xs: "column",
                            md: "row",
                        }}
                        alignItems={{
                            xs: "flex-start",
                            md: "center",
                        }}
                        justifyContent="space-between"
                        spacing={2}
                        sx={{
                            position: "relative",
                        }}
                    >
                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={2}
                        >
                            <Box
                                sx={{
                                    width: 58,
                                    height: 58,
                                    borderRadius: 3,
                                    bgcolor:
                                        "rgba(96,165,250,0.15)",
                                    border:
                                        "1px solid rgba(147,197,253,0.20)",
                                    color: "#93C5FD",
                                    display: "grid",
                                    placeItems: "center",
                                    flexShrink: 0,
                                }}
                            >
                                <WarehouseRoundedIcon
                                    sx={{ fontSize: 32 }}
                                />
                            </Box>

                            <Box>
                                <Typography
                                    variant="overline"
                                    sx={{
                                        color: "#93C5FD",
                                        fontWeight: 800,
                                        letterSpacing: 1.5,
                                    }}
                                >
                                    WCM Intelligence
                                </Typography>

                                <Typography
                                    variant="h5"
                                    sx={{
                                        fontWeight: 800,
                                        letterSpacing: "-0.8px",
                                        mb: 0.5,
                                    }}
                                >
                                    Warehouse Command Center
                                </Typography>

                                <Typography
                                    variant="body2"
                                    sx={{
                                        color: "#CBD5E1",
                                    }}
                                >
                                    Visualize inventory, storage
                                    locations and warehouse
                                    operations.
                                </Typography>
                            </Box>
                        </Stack>

                        <Button
                            variant="contained"
                            startIcon={<EditRoundedIcon />}
                            onClick={() => navigate("/editor")}
                            sx={{
                                bgcolor: "#2563EB",
                                color: "#FFFFFF",
                                borderRadius: 2.5,
                                px: 2.5,
                                py: 1.25,
                                fontWeight: 700,
                                textTransform: "none",
                                boxShadow: "none",
                                flexShrink: 0,

                                "&:hover": {
                                    bgcolor: "#1D4ED8",
                                    boxShadow: "none",
                                },
                            }}
                        >
                            Edit warehouse layout
                        </Button>
                    </Stack>
                </Paper>

                {/* Workspace overview */}

                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: {
                            xs: "1fr",
                            sm: "repeat(2, minmax(0, 1fr))",
                            lg: "repeat(3, minmax(0, 1fr))",
                        },
                        gap: 2,
                    }}
                >
                    <OverviewCard
                        title="Warehouse map"
                        value={
                            mapReady
                                ? `${mapWidth} × ${mapHeight}`
                                : "Not configured"
                        }
                        description="Configured map dimensions"
                        color="#2563EB"
                        icon={<MapRoundedIcon />}
                    />

                    <OverviewCard
                        title="Workspace"
                        value="Operations"
                        description="Warehouse visualization mode"
                        color="#8B5CF6"
                        icon={<LayersRoundedIcon />}
                    />

                    <OverviewCard
                        title="Map controls"
                        value={
                            mapReady
                                ? "Available"
                                : "Awaiting layout"
                        }
                        description="Search and navigation tools"
                        color="#059669"
                        icon={<TuneRoundedIcon />}
                    />
                </Box>

                {/* Existing transport task counter */}

                <Paper
                    elevation={0}
                    sx={{
                        p: 2,
                        borderRadius: 3,
                        border: `1px solid ${colors.border}`,
                        bgcolor: colors.surface,
                    }}
                >
                    <Stack spacing={1.5}>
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
                                    Transport operations
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Monitor warehouse movement
                                    tasks.
                                </Typography>
                            </Box>

                            <Chip
                                label="Task overview"
                                size="small"
                                sx={{
                                    fontWeight: 700,
                                    bgcolor: alpha(
                                        colors.purple,
                                        0.12
                                    ),
                                    color: darkMode
                                        ? "#C4B5FD"
                                        : "#7C3AED",
                                }}
                            />
                        </Stack>

                        <Divider />

                        <TransportTaskCounter />
                    </Stack>
                </Paper>

                {/* Warehouse search */}

                <Paper
                    elevation={0}
                    sx={{
                        p: 2,
                        borderRadius: 3,
                        border: `1px solid ${colors.border}`,
                        bgcolor: colors.surface,
                    }}
                >
                    <Stack spacing={1}>
                        <Typography
                            variant="subtitle2"
                            fontWeight={800}
                        >
                            Warehouse search
                        </Typography>

                        <SearchBar />
                    </Stack>
                </Paper>

                {/* Interactive warehouse visualization */}

                <Paper
                    ref={mapWorkspaceRef}
                    elevation={0}
                    sx={{
                        display: "flex",
                        flexDirection: "column",
                        borderRadius: fullscreen ? 0 : 3,
                        border: fullscreen
                            ? "none"
                            : `1px solid ${colors.border}`,
                        bgcolor: colors.surface,
                        overflow: "hidden",
                        height: fullscreen
                            ? "100dvh"
                            : "auto",
                    }}
                >
                    {/* Map toolbar */}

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
                        spacing={1.5}
                        sx={{
                            p: 2,
                            borderBottom: `1px solid ${colors.border}`,
                            flexShrink: 0,
                        }}
                    >
                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1.25}
                        >
                            <Box
                                sx={{
                                    width: 38,
                                    height: 38,
                                    display: "grid",
                                    placeItems: "center",
                                    borderRadius: 2,
                                    bgcolor: alpha(
                                        colors.primary,
                                        0.1
                                    ),
                                    color: colors.primary,
                                }}
                            >
                                <GridViewRoundedIcon />
                            </Box>

                            <Box>
                                <Typography
                                    variant="subtitle1"
                                    fontWeight={800}
                                >
                                    Warehouse visualization
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Interactive warehouse map
                                </Typography>
                            </Box>
                        </Stack>

                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1}
                        >
                            <Chip
                                icon={<VisibilityRoundedIcon />}
                                label="View mode"
                                size="small"
                                sx={{
                                    fontWeight: 700,
                                    bgcolor: alpha(
                                        colors.primary,
                                        0.1
                                    ),
                                    color: darkMode
                                        ? "#93C5FD"
                                        : "#1D4ED8",
                                }}
                            />

                            <Tooltip title="Reload warehouse data">
                                <IconButton
                                    onClick={handleRefresh}
                                    aria-label="Reload warehouse data"
                                    sx={{
                                        border: `1px solid ${colors.border}`,
                                        borderRadius: 2,
                                    }}
                                >
                                    <RefreshRoundedIcon
                                        fontSize="small"
                                    />
                                </IconButton>
                            </Tooltip>

                            <Tooltip
                                title={
                                    fullscreen
                                        ? "Exit fullscreen"
                                        : "Fullscreen map"
                                }
                            >
                                <IconButton
                                    onClick={() =>
                                        void toggleFullscreen()
                                    }
                                    aria-label={
                                        fullscreen
                                            ? "Exit fullscreen"
                                            : "Enter fullscreen"
                                    }
                                    sx={{
                                        border: `1px solid ${colors.border}`,
                                        borderRadius: 2,
                                    }}
                                >
                                    {fullscreen ? (
                                        <FullscreenExitRoundedIcon
                                            fontSize="small"
                                        />
                                    ) : (
                                        <FullscreenRoundedIcon
                                            fontSize="small"
                                        />
                                    )}
                                </IconButton>
                            </Tooltip>
                        </Stack>
                    </Stack>

                    {/* Existing warehouse map controls */}

                    <Box
                        sx={{
                            px: 2,
                            py: 1,
                            borderBottom: `1px solid ${colors.border}`,
                            flexShrink: 0,
                        }}
                    >
                        <CtrlGroup />
                    </Box>

                    {/* Warehouse map viewport */}

                    <Box
                        sx={{
                            position: "relative",
                            bgcolor: colors.background,
                            minHeight: fullscreen
                                ? 0
                                : {
                                      xs: 400,
                                      md: 600,
                                  },
                            flex: fullscreen ? 1 : "initial",
                            overflow: "auto",
                            userSelect: "none",
                        }}
                    >
                        {mapReady ? (
                            <ViewPort
                                mapW={mapWidth}
                                mapH={mapHeight}
                            />
                        ) : (
                            <Stack
                                alignItems="center"
                                justifyContent="center"
                                spacing={2}
                                sx={{
                                    minHeight: 350,
                                    p: 3,
                                    textAlign: "center",
                                }}
                            >
                                <LoadingProgress />

                                <Typography
                                    variant="subtitle1"
                                    fontWeight={700}
                                >
                                    Awaiting warehouse layout
                                </Typography>

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    Load or configure a warehouse
                                    layout to begin visualization.
                                </Typography>

                                <Button
                                    variant="outlined"
                                    startIcon={<EditRoundedIcon />}
                                    onClick={() =>
                                        navigate("/editor")
                                    }
                                    sx={{
                                        textTransform: "none",
                                        borderRadius: 2,
                                    }}
                                >
                                    Open layout editor
                                </Button>
                            </Stack>
                        )}
                    </Box>

                    {/* Warehouse status color legend */}

                    <Box
                        sx={{
                            px: 2,
                            py: 1.5,
                            borderTop: `1px solid ${colors.border}`,
                            bgcolor: colors.surface,
                            flexShrink: 0,
                        }}
                    >
                        <Stack
                            direction="row"
                            alignItems="center"
                            flexWrap="wrap"
                            useFlexGap
                            spacing={2}
                        >
                            <Typography
                                variant="caption"
                                fontWeight={800}
                                color="text.secondary"
                            >
                                LOCATION STATUS
                            </Typography>

                            {MAP_LEGEND.map((item) => (
                                <Stack
                                    key={item.label}
                                    direction="row"
                                    alignItems="center"
                                    spacing={0.75}
                                >
                                    <Box
                                        sx={{
                                            width: 13,
                                            height: 13,
                                            borderRadius: "4px",
                                            bgcolor: darkMode
                                                ? alpha(
                                                      item.color,
                                                      0.25
                                                  )
                                                : item.background,
                                            border: `1px solid ${item.color}`,
                                        }}
                                    />

                                    <Typography
                                        variant="caption"
                                        fontWeight={600}
                                        color="text.secondary"
                                    >
                                        {item.label}
                                    </Typography>
                                </Stack>
                            ))}
                        </Stack>
                    </Box>
                </Paper>

                {/* Operations footer */}

                <Stack
                    direction={{
                        xs: "column",
                        sm: "row",
                    }}
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={1}
                    sx={{
                        px: 0.5,
                        pb: 1,
                    }}
                >
                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        WCM Intelligence • Warehouse Operations
                        Platform
                    </Typography>

                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={0.75}
                    >
                        <AccessTimeRoundedIcon
                            sx={{
                                fontSize: 15,
                                color: colors.muted,
                            }}
                        />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Local time:{" "}
                            {currentTime.toLocaleTimeString(
                                [],
                                {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                }
                            )}
                        </Typography>
                    </Stack>
                </Stack>
            </Stack>
        </Box>
    );
}