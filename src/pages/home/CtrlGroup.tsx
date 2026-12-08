import {
    Box,
    Stack,
    Paper,
    IconButton,
    Typography,
    Tooltip,
    Slider,
    Button,
    Divider,
    Popover,
    Chip,
    alpha,
    useTheme,
} from "@mui/material";

import {
    LayersRounded,
    ZoomInRounded,
    ZoomOutRounded,
    RestartAltRounded,
    MapRounded,
    KeyboardRounded,
    InfoOutlined,
    CheckCircleOutlineRounded,
} from "@mui/icons-material";

import { useAtom } from "jotai";

import {
    useState,
    useEffect,
    useCallback,
    useMemo,
    type ReactNode,
} from "react";

import { scaleAtom } from "../../store";


/* =========================================================
   WCM INTELLIGENCE
   Enterprise Warehouse Map Navigation
   ========================================================= */


/* =========================================================
   1. SUPPORTED WAREHOUSE ZOOM LEVELS

   Preserve the original warehouse map scale range.
   ========================================================= */

const ZOOM_LEVELS = [
    0.22,
    0.24,
    0.26,
    0.29,
    0.32,
    0.35,
    0.39,
    0.42,
    0.47,
    0.51,
    0.56,
    0.62,
    0.68,
    0.75,
    0.83,
    0.91,
    1,
] as const;

const MIN_ZOOM_INDEX = 0;

const MAX_ZOOM_INDEX =
    ZOOM_LEVELS.length - 1;

const DEFAULT_ZOOM = 1;


/* =========================================================
   2. WAREHOUSE STATUS LEGEND

   Colors match the WCM Intelligence map stylesheet.
   ========================================================= */

interface WarehouseStatus {
    label: string;
    description: string;
    color: string;
    background: string;
    darkBackground: string;
}

const WAREHOUSE_STATUSES: WarehouseStatus[] = [
    {
        label: "Available",
        description: "Available storage location",
        color: "#10B981",
        background: "#D1FAE5",
        darkBackground: "#064E3B",
    },
    {
        label: "Occupied",
        description: "Location contains inventory",
        color: "#3B82F6",
        background: "#DBEAFE",
        darkBackground: "#1E3A8A",
    },
    {
        label: "Reserved",
        description: "Reserved for warehouse operations",
        color: "#F59E0B",
        background: "#FEF3C7",
        darkBackground: "#78350F",
    },
    {
        label: "In Transit",
        description: "Inventory movement in progress",
        color: "#8B5CF6",
        background: "#EDE9FE",
        darkBackground: "#4C1D95",
    },
    {
        label: "Exception",
        description: "Requires operational attention",
        color: "#EF4444",
        background: "#FEE2E2",
        darkBackground: "#7F1D1D",
    },
    {
        label: "Disabled",
        description: "Location unavailable for operations",
        color: "#94A3B8",
        background: "#E2E8F0",
        darkBackground: "#334155",
    },
];


/* =========================================================
   3. WAREHOUSE ZONE LEGEND
   ========================================================= */

const WAREHOUSE_ZONES: WarehouseStatus[] = [
    {
        label: "Staging",
        description: "Temporary inventory holding area",
        color: "#F97316",
        background: "#FFEDD5",
        darkBackground: "#7C2D12",
    },
    {
        label: "Packing",
        description: "Order preparation and packing",
        color: "#14B8A6",
        background: "#CCFBF1",
        darkBackground: "#134E4A",
    },
    {
        label: "Quality Control",
        description: "Inventory inspection area",
        color: "#EC4899",
        background: "#FCE7F3",
        darkBackground: "#831843",
    },
];


/* =========================================================
   4. ZOOM UTILITY FUNCTIONS
   ========================================================= */

function getNearestZoomIndex(
    scale: number
): number {
    if (!Number.isFinite(scale)) {
        return MAX_ZOOM_INDEX;
    }

    let nearestIndex = 0;

    let smallestDifference = Infinity;

    ZOOM_LEVELS.forEach((level, index) => {
        const difference = Math.abs(
            level - scale
        );

        if (difference < smallestDifference) {
            smallestDifference = difference;

            nearestIndex = index;
        }
    });

    return nearestIndex;
}

function formatZoom(scale: number): string {
    if (!Number.isFinite(scale)) {
        return "—";
    }

    return `${Math.round(scale * 100)}%`;
}


/* =========================================================
   5. REUSABLE MAP CONTROL BUTTON
   ========================================================= */

interface MapControlButtonProps {
    label: string;
    icon: ReactNode;
    onClick: () => void;
    disabled?: boolean;
    active?: boolean;
    expanded?: boolean;
}

function MapControlButton({
    label,
    icon,
    onClick,
    disabled = false,
    active = false,
    expanded,
}: MapControlButtonProps) {
    const theme = useTheme();

    return (
        <Tooltip
            title={label}
            placement="top"
            arrow
        >
            <span>
                <IconButton
                    aria-label={label}

                    aria-expanded={expanded}

                    aria-haspopup={
                        expanded !== undefined
                            ? "dialog"
                            : undefined
                    }

                    disabled={disabled}

                    onClick={onClick}

                    size="medium"

                    sx={{
                        width: 42,
                        height: 42,

                        borderRadius: 2,

                        border: "1px solid",

                        borderColor: active
                            ? "primary.main"
                            : "divider",

                        bgcolor: active
                            ? alpha(
                                theme.palette.primary.main,
                                0.12
                            )
                            : "background.paper",

                        color: active
                            ? "primary.main"
                            : "text.secondary",

                        transition:
                            "background-color 150ms ease, border-color 150ms ease",

                        "&:hover": {
                            color: "primary.main",

                            borderColor: "primary.main",

                            bgcolor: alpha(
                                theme.palette.primary.main,
                                0.08
                            ),
                        },

                        "&.Mui-disabled": {
                            opacity: 0.4,
                        },

                        "&.Mui-focusVisible": {
                            outline: `2px solid ${theme.palette.primary.main}`,

                            outlineOffset: 2,
                        },

                        "@media (prefers-reduced-motion: reduce)": {
                            transition: "none",
                        },
                    }}
                >
                    {icon}
                </IconButton>
            </span>
        </Tooltip>
    );
}


/* =========================================================
   6. REUSABLE LEGEND ITEM
   ========================================================= */

function LegendItem({
    status,
}: {
    status: WarehouseStatus;
}) {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    return (
        <Stack
            direction="row"
            alignItems="center"
            spacing={1.5}
        >
            <Box
                sx={{
                    width: 30,
                    height: 30,

                    flexShrink: 0,

                    borderRadius: 1.5,

                    bgcolor: darkMode
                        ? status.darkBackground
                        : status.background,

                    border:
                        `1.5px solid ${status.color}`,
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
                    sx={{
                        fontWeight: 750,
                        lineHeight: 1.4,
                    }}
                >
                    {status.label}
                </Typography>

                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    {status.description}
                </Typography>
            </Box>
        </Stack>
    );
}


/* =========================================================
   7. MAIN WAREHOUSE CONTROL COMPONENT
   ========================================================= */

export function CtrlGroup() {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";


    /* Existing warehouse map state */

    const [scale, setScale] =
        useAtom(scaleAtom);


    /* Legend popover state */

    const [legendAnchor, setLegendAnchor] =
        useState<HTMLElement | null>(null);


    /* Keyboard shortcut preferences */

    const [
        shortcutsEnabled,
        setShortcutsEnabled,
    ] = useState(true);


    /* Enterprise interface colors */

    const colors = {
        primary: darkMode
            ? "#60A5FA"
            : "#2563EB",

        surface: darkMode
            ? "#111C30"
            : "#FFFFFF",

        background: darkMode
            ? "#0B1220"
            : "#F8FAFC",

        border: darkMode
            ? "#334155"
            : "#E2E8F0",

        text: darkMode
            ? "#F8FAFC"
            : "#0F172A",

        muted: darkMode
            ? "#94A3B8"
            : "#64748B",
    };


    /* =====================================================
       8. CURRENT WAREHOUSE ZOOM STATE
       ===================================================== */

    const currentZoomIndex = useMemo(() => {
        return getNearestZoomIndex(scale);
    }, [scale]);

    const zoomPercentage =
        formatZoom(scale);

    const canZoomIn =
        !Number.isFinite(scale) ||
        scale < ZOOM_LEVELS[MAX_ZOOM_INDEX];

    const canZoomOut =
        !Number.isFinite(scale) ||
        scale > ZOOM_LEVELS[MIN_ZOOM_INDEX];

    const isDefaultZoom =
        scale === DEFAULT_ZOOM;

    const legendOpen =
        Boolean(legendAnchor);


    /* =====================================================
       9. ZOOM IN

       Supports scales that do not exactly match one of
       the original predefined zoom levels.
       ===================================================== */

    const handleZoomIn = useCallback(() => {
        setScale((previousScale) => {
            if (!Number.isFinite(previousScale)) {
                return DEFAULT_ZOOM;
            }

            const nextLevel = ZOOM_LEVELS.find(
                (level) => level > previousScale + 0.000001
            );

            return nextLevel ?? previousScale;
        });
    }, [setScale]);


    /* =====================================================
       10. ZOOM OUT
       ===================================================== */

    const handleZoomOut = useCallback(() => {
        setScale((previousScale) => {
            if (!Number.isFinite(previousScale)) {
                return DEFAULT_ZOOM;
            }

            for (
                let index = MAX_ZOOM_INDEX;
                index >= MIN_ZOOM_INDEX;
                index--
            ) {
                if (
                    ZOOM_LEVELS[index] <
                    previousScale - 0.000001
                ) {
                    return ZOOM_LEVELS[index];
                }
            }

            return previousScale;
        });
    }, [setScale]);


    /* =====================================================
       11. RESET WAREHOUSE ZOOM
       ===================================================== */

    const handleResetZoom = useCallback(() => {
        setScale(DEFAULT_ZOOM);
    }, [setScale]);


    /* =====================================================
       12. SLIDER-BASED ZOOM
       ===================================================== */

    const handleSliderChange = (
        _event: Event,
        value: number | number[]
    ) => {
        const requestedIndex =
            Array.isArray(value)
                ? value[0]
                : value;

        const safeIndex = Math.max(
            MIN_ZOOM_INDEX,
            Math.min(
                MAX_ZOOM_INDEX,
                Math.round(requestedIndex)
            )
        );

        setScale(ZOOM_LEVELS[safeIndex]);
    };


    /* =====================================================
       13. PREDEFINED ZOOM PRESETS
       ===================================================== */

    const handleZoomPreset = (
        requestedScale: number
    ) => {
        const index =
            getNearestZoomIndex(
                requestedScale
            );

        setScale(ZOOM_LEVELS[index]);
    };


    /* =====================================================
       14. WAREHOUSE KEYBOARD SHORTCUTS

       + or = : Zoom in
       -      : Zoom out
       0      : Reset zoom

       Ignore shortcuts while typing or using dialogs.
       ===================================================== */

    useEffect(() => {
        if (!shortcutsEnabled) {
            return;
        }

        const handleKeyDown = (
            event: KeyboardEvent
        ) => {
            const target = event.target;

            if (
                event.defaultPrevented ||
                event.ctrlKey ||
                event.metaKey ||
                event.altKey ||
                event.isComposing
            ) {
                return;
            }

            if (
                target instanceof HTMLElement &&
                (
                    target.isContentEditable ||
                    target.closest(
                        "input, textarea, select, button, [contenteditable='true'], [role='textbox'], [role='dialog'], [role='slider'], [role='combobox']"
                    )
                )
            ) {
                return;
            }

            if (
                document.querySelector(
                    '[role="dialog"][aria-modal="true"]'
                )
            ) {
                return;
            }

            if (
                event.key === "+" ||
                event.key === "="
            ) {
                event.preventDefault();

                handleZoomIn();
            }

            if (event.key === "-") {
                event.preventDefault();

                handleZoomOut();
            }

            if (event.key === "0") {
                event.preventDefault();

                handleResetZoom();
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
    }, [
        shortcutsEnabled,
        handleZoomIn,
        handleZoomOut,
        handleResetZoom,
    ]);


    /* =====================================================
       15. RESPONSIVE WAREHOUSE CONTROL TOOLBAR
       ===================================================== */

    return (
        <Box
            component="section"

            aria-label="Warehouse map navigation"

            sx={{
                position: "relative",

                width: "100%",

                minWidth: 0,

                boxSizing: "border-box",
            }}
        >
            <Paper
                elevation={0}

                sx={{
                    p: {
                        xs: 1.5,
                        md: 2,
                    },

                    borderRadius: 3,

                    border:
                        `1px solid ${colors.border}`,

                    bgcolor: colors.surface,
                }}
            >
                <Stack spacing={1.75}>

                    {/* Warehouse navigation heading */}

                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={1.25}
                    >
                        <Box
                            sx={{
                                width: 40,
                                height: 40,

                                borderRadius: 2,

                                display: "grid",

                                placeItems: "center",

                                bgcolor: alpha(
                                    colors.primary,
                                    0.12
                                ),

                                color: colors.primary,

                                flexShrink: 0,
                            }}
                        >
                            <MapRounded />
                        </Box>

                        <Box
                            sx={{
                                flex: 1,
                                minWidth: 0,
                            }}
                        >
                            <Typography
                                variant="subtitle2"

                                sx={{
                                    fontWeight: 800,

                                    color: colors.text,
                                }}
                            >
                                Map Navigation
                            </Typography>

                            <Typography
                                variant="caption"

                                color="text.secondary"
                            >
                                Warehouse visualization controls
                            </Typography>
                        </Box>

                        <Chip
                            icon={
                                <CheckCircleOutlineRounded />
                            }

                            label="Map controls"

                            size="small"

                            sx={{
                                display: {
                                    xs: "none",
                                    md: "inline-flex",
                                },

                                fontWeight: 700,

                                color: colors.primary,

                                bgcolor: alpha(
                                    colors.primary,
                                    0.08
                                ),

                                "& .MuiChip-icon": {
                                    color: colors.primary,
                                },
                            }}
                        />
                    </Stack>


                    {/* Main navigation controls */}

                    <Stack
                        direction={{
                            xs: "column",
                            sm: "row",
                        }}

                        spacing={2}

                        alignItems={{
                            xs: "stretch",
                            sm: "center",
                        }}
                    >

                        {/* Warehouse map legend */}

                        <Button
                            variant="outlined"

                            startIcon={
                                <LayersRounded />
                            }

                            aria-haspopup="dialog"

                            aria-expanded={legendOpen}

                            onClick={(event) => {
                                setLegendAnchor(
                                    event.currentTarget
                                );
                            }}

                            sx={{
                                minHeight: 42,

                                borderRadius: 2,

                                borderColor: colors.border,

                                color: colors.primary,

                                bgcolor: legendOpen
                                    ? alpha(
                                        colors.primary,
                                        0.1
                                    )
                                    : "transparent",

                                textTransform: "none",

                                fontWeight: 750,

                                whiteSpace: "nowrap",

                                "&:hover": {
                                    borderColor:
                                        colors.primary,

                                    bgcolor: alpha(
                                        colors.primary,
                                        0.08
                                    ),
                                },
                            }}
                        >
                            Map Legend
                        </Button>


                        <Divider
                            orientation="vertical"

                            flexItem

                            sx={{
                                display: {
                                    xs: "none",
                                    sm: "block",
                                },
                            }}
                        />


                        {/* Zoom controls */}

                        <Stack
                            direction="row"

                            spacing={1.5}

                            alignItems="center"

                            sx={{
                                flex: 1,

                                minWidth: 0,
                            }}
                        >

                            <MapControlButton
                                label="Zoom out (-)"

                                icon={
                                    <ZoomOutRounded />
                                }

                                disabled={!canZoomOut}

                                onClick={
                                    handleZoomOut
                                }
                            />


                            {/* Interactive zoom slider */}

                            <Box
                                sx={{
                                    flex: 1,

                                    minWidth: 70,

                                    maxWidth: 320,

                                    px: 0.5,
                                }}
                            >
                                <Stack
                                    direction="row"

                                    alignItems="center"

                                    justifyContent="space-between"
                                >
                                    <Typography
                                        variant="caption"

                                        color="text.secondary"

                                        sx={{
                                            fontWeight: 600,
                                        }}
                                    >
                                        Zoom
                                    </Typography>

                                    <Typography
                                        variant="body2"

                                        aria-live="polite"

                                        sx={{
                                            color:
                                                colors.primary,

                                            fontWeight: 800,

                                            fontVariantNumeric:
                                                "tabular-nums",
                                        }}
                                    >
                                        {zoomPercentage}
                                    </Typography>
                                </Stack>

                                <Slider
                                    value={
                                        currentZoomIndex
                                    }

                                    min={
                                        MIN_ZOOM_INDEX
                                    }

                                    max={
                                        MAX_ZOOM_INDEX
                                    }

                                    step={1}

                                    onChange={
                                        handleSliderChange
                                    }

                                    aria-label="Warehouse map zoom"

                                    getAriaValueText={(
                                        value
                                    ) =>
                                        formatZoom(
                                            ZOOM_LEVELS[value]
                                        )
                                    }

                                    valueLabelDisplay="auto"

                                    valueLabelFormat={(
                                        value
                                    ) =>
                                        formatZoom(
                                            ZOOM_LEVELS[value]
                                        )
                                    }

                                    sx={{
                                        color:
                                            colors.primary,

                                        height: 5,

                                        py: 1,

                                        "& .MuiSlider-thumb": {
                                            width: 16,

                                            height: 16,

                                            border:
                                                `2px solid ${colors.surface}`,

                                            boxShadow:
                                                "0 2px 5px rgba(0,0,0,0.15)",
                                        },

                                        "& .MuiSlider-rail": {
                                            opacity: 0.18,
                                        },

                                        "& .MuiSlider-track": {
                                            border: "none",
                                        },
                                    }}
                                />
                            </Box>


                            <MapControlButton
                                label="Zoom in (+)"

                                icon={
                                    <ZoomInRounded />
                                }

                                disabled={!canZoomIn}

                                onClick={
                                    handleZoomIn
                                }
                            />


                            <MapControlButton
                                label="Reset zoom to 100% (0)"

                                icon={
                                    <RestartAltRounded />
                                }

                                disabled={
                                    isDefaultZoom
                                }

                                onClick={
                                    handleResetZoom
                                }
                            />
                        </Stack>
                    </Stack>


                    {/* Quick zoom presets */}

                    <Stack
                        direction="row"

                        spacing={0.75}

                        useFlexGap

                        flexWrap="wrap"

                        alignItems="center"
                    >
                        <Typography
                            variant="caption"

                            color="text.secondary"

                            sx={{
                                fontWeight: 650,

                                mr: 0.5,
                            }}
                        >
                            Quick zoom:
                        </Typography>

                        {[
                            {
                                label: "24%",
                                scale: 0.24,
                            },
                            {
                                label: "51%",
                                scale: 0.51,
                            },
                            {
                                label: "75%",
                                scale: 0.75,
                            },
                            {
                                label: "100%",
                                scale: 1,
                            },
                        ].map((preset) => {
                            const active =
                                Math.abs(
                                    scale -
                                    preset.scale
                                ) < 0.000001;

                            return (
                                <Chip
                                    key={
                                        preset.label
                                    }

                                    label={
                                        preset.label
                                    }

                                    clickable

                                    size="small"

                                    aria-pressed={
                                        active
                                    }

                                    onClick={() => {
                                        handleZoomPreset(
                                            preset.scale
                                        );
                                    }}

                                    sx={{
                                        minWidth: 52,

                                        fontWeight: 750,

                                        color: active
                                            ? "#FFFFFF"
                                            : colors.muted,

                                        bgcolor: active
                                            ? "#2563EB"
                                            : colors.background,

                                        border:
                                            `1px solid ${
                                                active
                                                    ? "#2563EB"
                                                    : colors.border
                                            }`,

                                        "&:hover": {
                                            bgcolor: active
                                                ? "#1D4ED8"
                                                : alpha(
                                                    colors.primary,
                                                    0.12
                                                ),
                                        },
                                    }}
                                />
                            );
                        })}
                    </Stack>


                    {/* Keyboard shortcut information */}

                    <Stack
                        direction="row"

                        alignItems="center"

                        spacing={1}

                        useFlexGap

                        flexWrap="wrap"
                    >
                        <KeyboardRounded
                            sx={{
                                fontSize: 17,

                                color: colors.muted,
                            }}
                        />

                        <Typography
                            variant="caption"

                            color="text.secondary"

                            sx={{
                                flex: 1,
                            }}
                        >
                            Keyboard shortcuts:
                            + Zoom in,
                            - Zoom out,
                            0 Reset
                        </Typography>

                        <Button
                            size="small"

                            aria-pressed={
                                shortcutsEnabled
                            }

                            onClick={() => {
                                setShortcutsEnabled(
                                    (previous) =>
                                        !previous
                                );
                            }}

                            sx={{
                                textTransform: "none",

                                fontSize: 11,

                                fontWeight: 700,
                            }}
                        >
                            {
                                shortcutsEnabled
                                    ? "Disable shortcuts"
                                    : "Enable shortcuts"
                            }
                        </Button>
                    </Stack>
                </Stack>
            </Paper>


            {/* =================================================
                16. WAREHOUSE MAP LEGEND POPOVER
               ================================================= */}

            <Popover
                open={legendOpen}

                anchorEl={legendAnchor}

                onClose={() => {
                    setLegendAnchor(null);
                }}

                anchorOrigin={{
                    vertical: "bottom",

                    horizontal: "left",
                }}

                transformOrigin={{
                    vertical: "top",

                    horizontal: "left",
                }}

                slotProps={{
                    paper: {
                        role: "dialog",

                        "aria-label":
                            "Warehouse map legend",

                        sx: {
                            mt: 1,

                            width: 340,

                            maxWidth:
                                "calc(100vw - 24px)",

                            maxHeight:
                                "min(650px, 80dvh)",

                            overflowY: "auto",

                            borderRadius: 3,

                            border:
                                `1px solid ${colors.border}`,

                            bgcolor: colors.surface,

                            boxShadow:
                                "0 12px 40px rgba(15,23,42,0.16)",
                        },
                    },
                }}
            >
                <Stack
                    spacing={2}

                    sx={{
                        p: 2.5,
                    }}
                >

                    {/* Legend heading */}

                    <Stack
                        direction="row"

                        alignItems="center"

                        spacing={1.25}
                    >
                        <Box
                            sx={{
                                width: 40,

                                height: 40,

                                display: "grid",

                                placeItems: "center",

                                borderRadius: 2,

                                bgcolor: alpha(
                                    colors.primary,
                                    0.12
                                ),

                                color: colors.primary,
                            }}
                        >
                            <LayersRounded />
                        </Box>

                        <Box>
                            <Typography
                                variant="subtitle1"

                                fontWeight={800}
                            >
                                Warehouse Map Legend
                            </Typography>

                            <Typography
                                variant="caption"

                                color="text.secondary"
                            >
                                Location and zone color reference
                            </Typography>
                        </Box>
                    </Stack>

                    <Divider />


                    {/* Location statuses */}

                    <Typography
                        variant="overline"

                        sx={{
                            fontWeight: 800,

                            color: colors.muted,

                            lineHeight: 1.5,
                        }}
                    >
                        Location Status
                    </Typography>

                    {WAREHOUSE_STATUSES.map(
                        (status) => (
                            <LegendItem
                                key={status.label}

                                status={status}
                            />
                        )
                    )}

                    <Divider />


                    {/* Warehouse operational zones */}

                    <Typography
                        variant="overline"

                        sx={{
                            fontWeight: 800,

                            color: colors.muted,

                            lineHeight: 1.5,
                        }}
                    >
                        Operational Zones
                    </Typography>

                    {WAREHOUSE_ZONES.map(
                        (zone) => (
                            <LegendItem
                                key={zone.label}

                                status={zone}
                            />
                        )
                    )}


                    {/* Selected warehouse location */}

                    <Stack
                        direction="row"

                        spacing={1.5}

                        alignItems="center"
                    >
                        <Box
                            sx={{
                                width: 30,

                                height: 30,

                                flexShrink: 0,

                                borderRadius: 1.5,

                                bgcolor: alpha(
                                    "#0891B2",
                                    0.12
                                ),

                                border:
                                    "3px solid #0891B2",
                            }}
                        />

                        <Box>
                            <Typography
                                variant="body2"

                                fontWeight={750}
                            >
                                Selected Location
                            </Typography>

                            <Typography
                                variant="caption"

                                color="text.secondary"
                            >
                                Highlighted warehouse location
                            </Typography>
                        </Box>
                    </Stack>


                    {/* Legend information */}

                    <Paper
                        elevation={0}

                        sx={{
                            p: 1.5,

                            borderRadius: 2,

                            bgcolor: alpha(
                                colors.primary,
                                0.06
                            ),

                            border:
                                `1px solid ${alpha(
                                    colors.primary,
                                    0.15
                                )}`,
                        }}
                    >
                        <Stack
                            direction="row"

                            spacing={1}

                            alignItems="flex-start"
                        >
                            <InfoOutlined
                                sx={{
                                    fontSize: 19,

                                    color: colors.primary,

                                    mt: 0.25,
                                }}
                            />

                            <Typography
                                variant="caption"

                                color="text.secondary"
                            >
                                This legend describes the
                                supported warehouse map
                                colors. Actual location
                                statuses depend on the
                                connected warehouse data
                                and map rendering components.
                            </Typography>
                        </Stack>
                    </Paper>


                    <Button
                        fullWidth

                        variant="contained"

                        onClick={() => {
                            setLegendAnchor(null);
                        }}

                        sx={{
                            borderRadius: 2,

                            textTransform: "none",

                            fontWeight: 750,

                            boxShadow: "none",
                        }}
                    >
                        Done
                    </Button>
                </Stack>
            </Popover>
        </Box>
    );
}