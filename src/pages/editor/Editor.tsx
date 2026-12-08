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
    CircularProgress,
    alpha,
    useTheme,
} from "@mui/material";

import WarehouseRoundedIcon from "@mui/icons-material/WarehouseRounded";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import FullscreenRoundedIcon from "@mui/icons-material/FullscreenRounded";
import FullscreenExitRoundedIcon from "@mui/icons-material/FullscreenExitRounded";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import GridViewRoundedIcon from "@mui/icons-material/GridViewRounded";
import DesignServicesRoundedIcon from "@mui/icons-material/DesignServicesRounded";

import { Sidebar } from "./Sidebar";
import { MapCanvas } from "./MapCanvas";

import {
    useEffect,
    useRef,
    useState,
    useCallback,
} from "react";

import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";

import { useNavigate } from "react-router";
import { enqueueSnackbar } from "notistack";

interface MapCanvasHandle {
    saveLayout: () => void | Promise<void>;
}

export function Editor() {
    const theme = useTheme();
    const navigate = useNavigate();

    const darkMode = theme.palette.mode === "dark";

    const canvasRef = useRef<MapCanvasHandle | null>(null);

    const workspaceRef = useRef<HTMLDivElement | null>(null);

    const saveLock = useRef(false);

    const [saving, setSaving] = useState(false);

    const [fullscreen, setFullscreen] = useState(false);

    const [lastSaved, setLastSaved] = useState<Date | null>(
        null
    );

    const colors = {
        background: darkMode ? "#0B1220" : "#F8FAFC",
        surface: darkMode ? "#111C30" : "#FFFFFF",
        border: darkMode ? "#263449" : "#E2E8F0",
        text: darkMode ? "#F8FAFC" : "#0F172A",
        muted: darkMode ? "#94A3B8" : "#64748B",
        primary: "#2563EB",
        success: "#10B981",
    };

    // Save the current warehouse layout.
    const handleSave = useCallback(async () => {
        if (saveLock.current) {
            return;
        }

        if (!canvasRef.current) {
            enqueueSnackbar(
                "The warehouse canvas is not ready.",
                { variant: "warning" }
            );

            return;
        }

        saveLock.current = true;
        setSaving(true);

        try {
            const result = canvasRef.current.saveLayout();

            if (
                result &&
                typeof result.then === "function"
            ) {
                await result;

                setLastSaved(new Date());

                enqueueSnackbar(
                    "Warehouse layout saved successfully.",
                    { variant: "success" }
                );
            } else {
                enqueueSnackbar(
                    "Warehouse layout save requested.",
                    { variant: "info" }
                );
            }
        } catch (error) {
            console.error(
                "Warehouse layout save failed:",
                error
            );

            enqueueSnackbar(
                error instanceof Error
                    ? error.message
                    : "Unable to save the warehouse layout.",
                { variant: "error" }
            );
        } finally {
            saveLock.current = false;
            setSaving(false);
        }
    }, []);

    // Toggle the browser fullscreen workspace.
    const toggleFullscreen = useCallback(async () => {
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
                return;
            }

            if (!workspaceRef.current?.requestFullscreen) {
                enqueueSnackbar(
                    "Fullscreen is unavailable in this browser.",
                    { variant: "warning" }
                );

                return;
            }

            await workspaceRef.current.requestFullscreen();
        } catch {
            enqueueSnackbar(
                "Unable to change fullscreen mode.",
                { variant: "warning" }
            );
        }
    }, []);

    // Synchronize fullscreen state with the browser.
    useEffect(() => {
        const handleFullscreenChange = () => {
            setFullscreen(
                document.fullscreenElement ===
                    workspaceRef.current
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

    // Keyboard shortcuts: Command+S or Control+S.
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === "s"
            ) {
                event.preventDefault();

                void handleSave();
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
    }, [handleSave]);

    return (
        <DndProvider backend={HTML5Backend}>
            <Box
                ref={workspaceRef}
                data-theme={darkMode ? "dark" : "light"}
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    height: fullscreen
                        ? "100dvh"
                        : "calc(100dvh - 64px)",
                    minHeight: 420,
                    width: "100%",
                    overflow: "hidden",
                    bgcolor: colors.background,
                    color: colors.text,
                }}
            >
                {/* Enterprise editor header */}

                <Paper
                    square
                    elevation={0}
                    sx={{
                        px: { xs: 2, md: 3 },
                        py: 2,
                        bgcolor: colors.surface,
                        borderBottom: `1px solid ${colors.border}`,
                        flexShrink: 0,
                    }}
                >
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
                    >
                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1.75}
                        >
                            <Box
                                sx={{
                                    width: 48,
                                    height: 48,
                                    borderRadius: 3,
                                    display: "grid",
                                    placeItems: "center",
                                    color: "#FFFFFF",
                                    background:
                                        "linear-gradient(135deg, #2563EB, #7C3AED)",
                                    boxShadow:
                                        "0 4px 12px rgba(37,99,235,0.22)",
                                }}
                            >
                                <WarehouseRoundedIcon />
                            </Box>

                            <Box>
                                <Typography
                                    variant="h6"
                                    sx={{
                                        fontWeight: 800,
                                        letterSpacing: "-0.5px",
                                        lineHeight: 1.3,
                                    }}
                                >
                                    Warehouse Design Studio
                                </Typography>

                                <Typography
                                    variant="body2"
                                    sx={{
                                        color: colors.muted,
                                    }}
                                >
                                    Design, organize and configure
                                    your warehouse layout.
                                </Typography>
                            </Box>
                        </Stack>

                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1}
                            flexWrap="wrap"
                            useFlexGap
                        >
                            <Chip
                                icon={
                                    <DesignServicesRoundedIcon />
                                }
                                label="Editing mode"
                                size="small"
                                sx={{
                                    fontWeight: 700,
                                    color: "#7C3AED",
                                    bgcolor: alpha(
                                        "#8B5CF6",
                                        0.12
                                    ),
                                }}
                            />

                            <Button
                                variant="outlined"
                                startIcon={
                                    <DashboardRoundedIcon />
                                }
                                onClick={() => navigate("/")}
                                sx={{
                                    borderRadius: 2,
                                    textTransform: "none",
                                    fontWeight: 700,
                                    borderColor: colors.border,
                                    color: colors.text,
                                }}
                            >
                                Operations
                            </Button>

                            <Tooltip
                                title={
                                    fullscreen
                                        ? "Exit fullscreen"
                                        : "Fullscreen workspace"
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
                                        <FullscreenExitRoundedIcon />
                                    ) : (
                                        <FullscreenRoundedIcon />
                                    )}
                                </IconButton>
                            </Tooltip>

                            <Button
                                variant="contained"
                                disabled={saving}
                                onClick={() =>
                                    void handleSave()
                                }
                                startIcon={
                                    saving ? (
                                        <CircularProgress
                                            size={16}
                                            color="inherit"
                                        />
                                    ) : (
                                        <SaveRoundedIcon />
                                    )
                                }
                                sx={{
                                    borderRadius: 2,
                                    px: 2.5,
                                    textTransform: "none",
                                    fontWeight: 700,
                                    bgcolor: colors.primary,
                                    boxShadow: "none",

                                    "&:hover": {
                                        bgcolor: "#1D4ED8",
                                        boxShadow: "none",
                                    },
                                }}
                            >
                                {saving
                                    ? "Saving..."
                                    : "Save layout"}
                            </Button>
                        </Stack>
                    </Stack>
                </Paper>

                {/* Workspace toolbar */}

                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{
                        px: 2.5,
                        py: 1,
                        bgcolor: colors.surface,
                        borderBottom: `1px solid ${colors.border}`,
                        flexShrink: 0,
                    }}
                >
                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={1}
                    >
                        <GridViewRoundedIcon
                            sx={{
                                fontSize: 18,
                                color: colors.primary,
                            }}
                        />

                        <Typography
                            variant="body2"
                            fontWeight={700}
                        >
                            Layout workspace
                        </Typography>

                        <Divider
                            orientation="vertical"
                            flexItem
                        />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{
                                display: {
                                    xs: "none",
                                    sm: "block",
                                },
                            }}
                        >
                            Drag and drop warehouse elements
                        </Typography>
                    </Stack>

                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        Ctrl / Cmd + S
                    </Typography>
                </Stack>

                {/* Warehouse design workspace */}

                <Stack
                    direction="row"
                    sx={{
                        flex: 1,
                        minHeight: 0,
                        minWidth: 0,
                        overflow: "hidden",
                    }}
                >
                    {/* Existing editor sidebar */}

                    <Box
                        component="aside"
                        sx={{
                            flexShrink: 0,
                            width: {
                                xs: 200,
                                md: 280,
                            },
                            bgcolor: colors.surface,
                            borderRight: `1px solid ${colors.border}`,
                            overflowY: "auto",
                            overflowX: "hidden",
                        }}
                    >
                        <Box
                            sx={{
                                px: 2,
                                py: 2,
                                borderBottom: `1px solid ${colors.border}`,
                            }}
                        >
                            <Typography
                                variant="overline"
                                sx={{
                                    fontWeight: 800,
                                    letterSpacing: 1.1,
                                    color: colors.muted,
                                }}
                            >
                                Design tools
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                            >
                                Build your warehouse
                            </Typography>
                        </Box>

                        <Sidebar
                            save={() => {
                                void handleSave();
                            }}
                        />
                    </Box>

                    {/* Interactive warehouse map */}

                    <Box
                        component="main"
                        sx={{
                            position: "relative",
                            flex: 1,
                            minWidth: 0,
                            minHeight: 0,
                            overflow: "auto",
                            bgcolor: colors.background,
                        }}
                    >
                        <MapCanvas ref={canvasRef} />
                    </Box>
                </Stack>

                {/* Editor status bar */}

                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{
                        px: 2,
                        py: 1,
                        bgcolor: colors.surface,
                        borderTop: `1px solid ${colors.border}`,
                        flexShrink: 0,
                    }}
                >
                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={0.75}
                    >
                        {saving ? (
                            <CircularProgress size={14} />
                        ) : (
                            <CheckCircleOutlineRoundedIcon
                                sx={{
                                    fontSize: 16,
                                    color: colors.success,
                                }}
                            />
                        )}

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            {saving
                                ? "Saving layout..."
                                : "Workspace ready"}
                        </Typography>
                    </Stack>

                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        {lastSaved
                            ? `Last saved: ${lastSaved.toLocaleTimeString()}`
                            : "WCM Intelligence • Layout Editor"}
                    </Typography>
                </Stack>
            </Box>
        </DndProvider>
    );
}