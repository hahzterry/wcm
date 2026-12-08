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
    LayersRounded,
    WarehouseRounded,
    Inventory2Rounded,
    LocalShippingRounded,
    FactCheckRounded,
    WarningAmberRounded,
    RouteRounded,
    GridViewRounded,
    PaletteRounded,
    RestartAltRounded,
    CheckRounded,
    SaveRounded,
    CloseRounded,
    ContentCopyRounded,
    InfoOutlined,
} from "@mui/icons-material";

import {
    useCallback,
    useRef,
    useState,
    type ElementType,
} from "react";

import { MuiColorInput } from "mui-color-input";
import { enqueueSnackbar } from "notistack";

import type {
    DialogProps,
    OpenDialogOptions,
} from "../../types/dialog";

import {
    DraggableDialogPaperComponent,
} from "../../components/DraggableDialogPaperComponent";

import {
    DialogCloseButton,
} from "../../components/DialogCloseButton";

import {
    dialogSlotProps,
} from "../../components/props";


/* =========================================================
   WCM INTELLIGENCE
   WAREHOUSE ZONE DESIGN STUDIO

   Features:
   - English localization
   - Warehouse-specific color presets
   - Custom background colors
   - Live annotation preview
   - Original color restoration
   - Apply and cancel workflow
   - Dark mode support
   - Safe DOM style updates
   - Duplicate action protection
   ========================================================= */


/* =========================================================
   1. COMPONENT TYPES
   ========================================================= */

interface Payload extends OpenDialogOptions<void> {
    element: HTMLDivElement;
    areaCode: string | null;
}

type Props = DialogProps<Payload, void>;

interface ZonePreset {
    id: string;
    name: string;
    description: string;
    color: string;
    darkColor: string;
    accent: string;
    darkAccent: string;
    icon: ElementType;
}

interface OriginalStyle {
    inlineColor: string;
    priority: string;
    displayColor: string;
}


/* =========================================================
   2. WAREHOUSE COLOR PRESETS
   ========================================================= */

const ZONE_PRESETS: ZonePreset[] = [
    {
        id: "storage",
        name: "Storage",
        description: "General inventory storage areas",
        color: "#DBEAFE",
        darkColor: "#1E3A5F",
        accent: "#2563EB",
        darkAccent: "#60A5FA",
        icon: WarehouseRounded,
    },
    {
        id: "picking",
        name: "Picking",
        description: "Order picking and fulfillment",
        color: "#D1FAE5",
        darkColor: "#064E3B",
        accent: "#059669",
        darkAccent: "#34D399",
        icon: Inventory2Rounded,
    },
    {
        id: "staging",
        name: "Staging",
        description: "Receiving and shipping staging",
        color: "#FFEDD5",
        darkColor: "#7C2D12",
        accent: "#EA580C",
        darkAccent: "#FB923C",
        icon: LocalShippingRounded,
    },
    {
        id: "packing",
        name: "Packing",
        description: "Packaging and order preparation",
        color: "#CCFBF1",
        darkColor: "#134E4A",
        accent: "#0D9488",
        darkAccent: "#2DD4BF",
        icon: Inventory2Rounded,
    },
    {
        id: "quality",
        name: "Quality control",
        description: "Inspection and quality assurance",
        color: "#FCE7F3",
        darkColor: "#831843",
        accent: "#DB2777",
        darkAccent: "#F472B6",
        icon: FactCheckRounded,
    },
    {
        id: "restricted",
        name: "Restricted",
        description: "Restricted or hazardous areas",
        color: "#FEE2E2",
        darkColor: "#7F1D1D",
        accent: "#DC2626",
        darkAccent: "#F87171",
        icon: WarningAmberRounded,
    },
    {
        id: "transport",
        name: "AGV routes",
        description: "Automated transport areas",
        color: "#EDE9FE",
        darkColor: "#4C1D95",
        accent: "#7C3AED",
        darkAccent: "#C4B5FD",
        icon: RouteRounded,
    },
    {
        id: "general",
        name: "General area",
        description: "General warehouse annotations",
        color: "#E2E8F0",
        darkColor: "#334155",
        accent: "#64748B",
        darkAccent: "#CBD5E1",
        icon: GridViewRounded,
    },
];

const DEFAULT_COLOR = "#E2E8F0";


/* =========================================================
   3. COLOR UTILITIES
   ========================================================= */

function isValidColor(color: string): boolean {
    if (!color.trim()) {
        return false;
    }

    return CSS.supports("background-color", color);
}

function normalizeColor(color: string): string {
    return color.trim().toLowerCase();
}

function readOriginalStyle(
    element: HTMLDivElement
): OriginalStyle {
    const inlineColor =
        element.style.getPropertyValue(
            "background-color"
        );

    const priority =
        element.style.getPropertyPriority(
            "background-color"
        );

    const computedColor = element.isConnected
        ? window.getComputedStyle(element).backgroundColor
        : "";

    const displayColor =
        inlineColor || computedColor || DEFAULT_COLOR;

    return {
        inlineColor,
        priority,
        displayColor,
    };
}


/* =========================================================
   4. SAFE DOM STYLE MANAGEMENT

   Update only the background-color property.

   Preserve:
   - Position
   - Width and height
   - Transform
   - Translation
   - Moveable properties
   - Other inline CSS
   ========================================================= */

function setElementBgColor(
    element: HTMLDivElement,
    color: string,
    priority = ""
): boolean {
    if (!isValidColor(color)) {
        return false;
    }

    element.style.setProperty(
        "background-color",
        color,
        priority
    );

    return true;
}

function restoreElementBgColor(
    element: HTMLDivElement,
    original: OriginalStyle
): void {
    if (original.inlineColor) {
        element.style.setProperty(
            "background-color",
            original.inlineColor,
            original.priority
        );
    } else {
        element.style.removeProperty(
            "background-color"
        );
    }
}


/* =========================================================
   5. ZONE PRESET CARD
   ========================================================= */

function ZonePresetCard({
    preset,
    selected,
    darkMode,
    disabled,
    onSelect,
}: {
    preset: ZonePreset;
    selected: boolean;
    darkMode: boolean;
    disabled: boolean;
    onSelect: () => void;
}) {
    const Icon = preset.icon;

    const color = darkMode
        ? preset.darkColor
        : preset.color;

    const accent = darkMode
        ? preset.darkAccent
        : preset.accent;

    return (
        <Button
            fullWidth
            variant="outlined"
            disabled={disabled}
            onClick={onSelect}
            aria-pressed={selected}
            sx={{
                p: 1.25,
                minWidth: 0,
                minHeight: 92,
                textAlign: "left",
                textTransform: "none",
                justifyContent: "flex-start",
                alignItems: "flex-start",
                borderRadius: 2,
                borderWidth: selected ? 2 : 1,
                borderColor: selected
                    ? accent
                    : "divider",
                bgcolor: selected
                    ? alpha(accent, 0.07)
                    : "background.paper",

                "&:hover": {
                    borderColor: accent,
                    bgcolor: alpha(accent, 0.08),
                },
            }}
        >
            <Stack
                direction="row"
                spacing={1}
                sx={{
                    width: "100%",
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
                        borderRadius: 1.5,
                        bgcolor: color,
                        color: accent,
                        border: "1px solid",
                        borderColor: alpha(accent, 0.4),
                    }}
                >
                    <Icon fontSize="small" />
                </Box>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={0.5}
                    >
                        <Typography
                            variant="body2"
                            fontWeight={750}
                            color="text.primary"
                            sx={{
                                overflowWrap: "anywhere",
                            }}
                        >
                            {preset.name}
                        </Typography>

                        {selected && (
                            <CheckRounded
                                sx={{
                                    fontSize: 17,
                                    color: accent,
                                    flexShrink: 0,
                                }}
                            />
                        )}
                    </Stack>

                    <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                        sx={{ mt: 0.5 }}
                    >
                        {preset.description}
                    </Typography>

                    <Typography
                        variant="caption"
                        color={accent}
                        fontWeight={700}
                        display="block"
                        sx={{ mt: 0.5 }}
                    >
                        {color}
                    </Typography>
                </Box>
            </Stack>
        </Button>
    );
}


/* =========================================================
   6. LIVE WAREHOUSE ZONE PREVIEW

   Schematic visualization only.
   This does not render actual warehouse inventory.
   ========================================================= */

function ZonePreview({
    color,
    accent,
    label,
}: {
    color: string;
    accent: string;
    label: string;
}) {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const background = darkMode
        ? "#0B1220"
        : "#F8FAFC";

    const gridColor = darkMode
        ? "#263449"
        : "#E2E8F0";

    const rackBackground = darkMode
        ? "#111C30"
        : "#FFFFFF";

    const textColor = darkMode
        ? "#F8FAFC"
        : "#334155";

    return (
        <Box
            sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 2,
                overflow: "hidden",
                bgcolor: background,
            }}
        >
            <svg
                viewBox="0 0 340 185"
                width="100%"
                role="img"
                aria-label={`Warehouse zone preview: ${label}`}
                style={{
                    display: "block",
                }}
            >
                <rect
                    width={340}
                    height={185}
                    fill={background}
                />

                {/* Vertical map grid */}

                {Array.from(
                    { length: 18 },
                    (_, index) => (
                        <line
                            key={`v-${index}`}
                            x1={index * 20}
                            y1={0}
                            x2={index * 20}
                            y2={185}
                            stroke={gridColor}
                            strokeWidth={1}
                        />
                    )
                )}

                {/* Horizontal map grid */}

                {Array.from(
                    { length: 10 },
                    (_, index) => (
                        <line
                            key={`h-${index}`}
                            x1={0}
                            y1={index * 20}
                            x2={340}
                            y2={index * 20}
                            stroke={gridColor}
                            strokeWidth={1}
                        />
                    )
                )}

                {/* Annotation background */}

                <rect
                    x={20}
                    y={15}
                    width={300}
                    height={155}
                    rx={8}
                    fill={color}
                    stroke={accent}
                    strokeWidth={2}
                    strokeDasharray="6 4"
                />

                {/* Annotation label */}

                <rect
                    x={45}
                    y={22}
                    width={250}
                    height={24}
                    rx={5}
                    fill={rackBackground}
                    fillOpacity={0.9}
                />

                <text
                    x={170}
                    y={38}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={700}
                    fill={textColor}
                >
                    {label.length > 32
                        ? `${label.slice(0, 29)}...`
                        : label}
                </text>

                {/* Illustrative storage locations */}

                {Array.from(
                    { length: 6 },
                    (_, column) =>
                        Array.from(
                            { length: 2 },
                            (_, row) => (
                                <g
                                    key={`${column}-${row}`}
                                >
                                    <rect
                                        x={34 + column * 46}
                                        y={57 + row * 55}
                                        width={36}
                                        height={42}
                                        rx={4}
                                        fill={rackBackground}
                                        fillOpacity={0.9}
                                        stroke={accent}
                                        strokeOpacity={0.65}
                                    />

                                    <text
                                        x={52 + column * 46}
                                        y={81 + row * 55}
                                        textAnchor="middle"
                                        fontSize={8}
                                        fill={textColor}
                                    >
                                        {`A${column + 1}-0${row + 1}`}
                                    </text>
                                </g>
                            )
                        )
                )}
            </svg>
        </Box>
    );
}


/* =========================================================
   7. DIALOG LIFECYCLE

   Unmount the editor when closed so the next session
   reads the current annotation color.
   ========================================================= */

export function PolygonAnnotationPropDialog(
    props: Props
) {
    if (!props.open) {
        return null;
    }

    const scopeKey =
        props.payload.element.getAttribute(
            "data-annotation-id"
        ) ??
        props.payload.areaCode ??
        "polygon-annotation";

    return (
        <PolygonAnnotationEditor
            key={scopeKey}
            {...props}
        />
    );
}


/* =========================================================
   8. MAIN ZONE DESIGN STUDIO
   ========================================================= */

function PolygonAnnotationEditor(props: Props) {
    const {
        open,
        payload,
        onClose,
    } = props;

    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const element = payload.element;

    const [original] = useState<OriginalStyle>(
        () => readOriginalStyle(element)
    );

    const [bgColor, setBgColor] = useState(
        original.displayColor
    );

    const [appliedColor, setAppliedColor] = useState(
        original.displayColor
    );

    const [selectedPreset, setSelectedPreset] =
        useState<string | null>(null);

    const [busy, setBusy] = useState(false);

    const [committed, setCommitted] =
        useState(false);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);

    const actionLock = useRef(false);
    const committedRef = useRef(false);

    const primaryColor = darkMode
        ? "#C4B5FD"
        : "#7C3AED";

    const backgroundColor = darkMode
        ? "#0B1220"
        : "#F8FAFC";

    const areaCode = payload.areaCode;

    const annotationType = areaCode
        ? "Warehouse area annotation"
        : "Geometric annotation";

    const annotationTitle = areaCode
        ? `Area: ${areaCode}`
        : "Geometric annotation";

    const colorValid = isValidColor(bgColor);

    const hasChanges =
        normalizeColor(appliedColor) !==
        normalizeColor(original.displayColor);

    const activePreset = ZONE_PRESETS.find(
        (preset) => preset.id === selectedPreset
    );

    const previewAccent = activePreset
        ? darkMode
            ? activePreset.darkAccent
            : activePreset.accent
        : primaryColor;

    const previewLabel = areaCode
        ? areaCode
        : activePreset
            ? activePreset.name
            : "Custom warehouse zone";


    /* =====================================================
       9. LIVE COLOR UPDATES
       ===================================================== */

    const handleColorChange = useCallback(
        (
            color: string,
            presetId: string | null = null
        ) => {
            if (
                actionLock.current ||
                committedRef.current
            ) {
                return;
            }

            setBgColor(color);
            setSelectedPreset(presetId);

            if (!isValidColor(color)) {
                setErrorMessage(
                    "Enter a valid background color."
                );

                return;
            }

            if (!element.isConnected) {
                setErrorMessage(
                    "The annotation is no longer available on the warehouse map."
                );

                return;
            }

            const updated = setElementBgColor(
                element,
                color,
                original.priority
            );

            if (!updated) {
                setErrorMessage(
                    "The annotation color could not be updated."
                );

                return;
            }

            setAppliedColor(color);
            setErrorMessage(null);
        },
        [element, original.priority]
    );


    /* =====================================================
       10. PRESET SELECTION
       ===================================================== */

    const handlePresetSelect = (
        preset: ZonePreset
    ) => {
        const color = darkMode
            ? preset.darkColor
            : preset.color;

        handleColorChange(
            color,
            preset.id
        );
    };


    /* =====================================================
       11. RESTORE ORIGINAL COLOR
       ===================================================== */

    const handleReset = useCallback(() => {
        if (
            actionLock.current ||
            committedRef.current
        ) {
            return;
        }

        if (!element.isConnected) {
            setErrorMessage(
                "The annotation is no longer available."
            );

            return;
        }

        restoreElementBgColor(
            element,
            original
        );

        setBgColor(original.displayColor);
        setAppliedColor(original.displayColor);
        setSelectedPreset(null);
        setErrorMessage(null);
    }, [element, original]);


    /* =====================================================
       12. COPY COLOR
       ===================================================== */

    const handleCopyColor = async () => {
        if (!colorValid) {
            return;
        }

        try {
            await navigator.clipboard.writeText(
                bgColor
            );

            enqueueSnackbar(
                "Annotation color copied.",
                {
                    variant: "success",
                }
            );
        } catch {
            enqueueSnackbar(
                "Unable to copy the annotation color.",
                {
                    variant: "error",
                }
            );
        }
    };


    /* =====================================================
       13. CANCEL AND RESTORE

       Closing without applying restores the original
       inline background-color declaration.

       Other annotation styles remain unchanged.
       ===================================================== */

    const handleClose = useCallback(
        async (): Promise<void> => {
            if (actionLock.current) {
                return;
            }

            actionLock.current = true;
            setBusy(true);

            try {
                if (!committedRef.current) {
                    restoreElementBgColor(
                        element,
                        original
                    );

                    setBgColor(
                        original.displayColor
                    );

                    setAppliedColor(
                        original.displayColor
                    );

                    setSelectedPreset(null);
                }

                setErrorMessage(null);

                await onClose();

            } catch (error) {
                console.error(
                    "[WCM Intelligence] Annotation close failed.",
                    error
                );

                setErrorMessage(
                    "Unable to close the annotation editor. Please try again."
                );

            } finally {
                actionLock.current = false;
                setBusy(false);
            }
        },
        [element, original, onClose]
    );


    /* =====================================================
       14. APPLY ANNOTATION COLOR

       Apply retains the color on the map element.

       Permanent layout persistence remains the
       responsibility of the warehouse map editor.
       ===================================================== */

    const handleApply = useCallback(
        async (): Promise<void> => {
            if (
                actionLock.current ||
                committedRef.current
            ) {
                return;
            }

            if (!isValidColor(bgColor)) {
                setErrorMessage(
                    "Choose a valid annotation color before applying."
                );

                return;
            }

            if (!element.isConnected) {
                setErrorMessage(
                    "The annotation is no longer available on the map."
                );

                return;
            }

            actionLock.current = true;
            setBusy(true);
            setErrorMessage(null);

            try {
                const updated = setElementBgColor(
                    element,
                    bgColor,
                    original.priority
                );

                if (!updated) {
                    setErrorMessage(
                        "The annotation color could not be applied."
                    );

                    return;
                }

                committedRef.current = true;

                setCommitted(true);
                setAppliedColor(bgColor);

                enqueueSnackbar(
                    "Annotation color applied. Save the warehouse layout to retain your changes.",
                    {
                        variant: "success",
                    }
                );

                await onClose();

            } catch (error) {
                console.error(
                    "[WCM Intelligence] Annotation apply failed.",
                    error
                );

                setErrorMessage(
                    committedRef.current
                        ? "The color was applied, but the dialog could not close. Use Close to exit."
                        : "The annotation color could not be applied."
                );

            } finally {
                actionLock.current = false;
                setBusy(false);
            }
        },
        [
            bgColor,
            element,
            original.priority,
            onClose,
        ]
    );


    /* =====================================================
       15. MAIN DIALOG INTERFACE
       ===================================================== */

    return (
        <Dialog
            maxWidth="sm"
            fullWidth
            open={open}
            PaperComponent={
                DraggableDialogPaperComponent
            }
            hideBackdrop
            disableEscapeKeyDown
            disableEnforceFocus
            slotProps={dialogSlotProps}
            aria-label="Warehouse zone design studio"
            onKeyDown={(event) => {
                if (
                    (event.ctrlKey || event.metaKey) &&
                    event.key === "Enter" &&
                    !event.repeat &&
                    !event.defaultPrevented
                ) {
                    event.preventDefault();

                    if (
                        !busy &&
                        !committed &&
                        colorValid
                    ) {
                        void handleApply();
                    }
                }
            }}
        >

            {/* ============================================
                STUDIO HEADER
                ============================================ */}

            <DialogTitle
                component="div"
                sx={{
                    cursor: "move",
                    px: 2.5,
                    py: 2.25,
                    pr: 6,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                    background: `linear-gradient(
                        135deg,
                        ${alpha(primaryColor, 0.12)},
                        ${alpha(primaryColor, 0.025)}
                    )`,
                }}
            >
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1.5}
                >
                    <Box
                        sx={{
                            width: 50,
                            height: 50,
                            display: "grid",
                            placeItems: "center",
                            flexShrink: 0,
                            borderRadius: 2.5,
                            color: primaryColor,
                            bgcolor: alpha(
                                primaryColor,
                                0.12
                            ),
                        }}
                    >
                        <LayersRounded
                            sx={{ fontSize: 30 }}
                        />
                    </Box>

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                            variant="overline"
                            color={primaryColor}
                            fontWeight={800}
                            sx={{
                                letterSpacing: 1.1,
                                lineHeight: 1.5,
                            }}
                        >
                            WCM INTELLIGENCE
                        </Typography>

                        <Typography
                            variant="h6"
                            fontWeight={850}
                            sx={{ lineHeight: 1.3 }}
                        >
                            Zone Design Studio
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Warehouse annotation appearance
                        </Typography>
                    </Box>
                </Stack>
            </DialogTitle>

            <DialogCloseButton
                close={handleClose}
            />


            {/* ============================================
                MAIN CONTENT
                ============================================ */}

            <DialogContent
                sx={{
                    p: 2.5,
                    bgcolor: backgroundColor,
                }}
            >
                <Stack spacing={2}>


                    {/* ANNOTATION IDENTIFICATION */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 1.75,
                            borderRadius: 2.5,
                        }}
                    >
                        <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            flexWrap="wrap"
                            gap={1}
                        >
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1}
                            >
                                <WarehouseRounded
                                    sx={{
                                        color: primaryColor,
                                    }}
                                />

                                <Box sx={{ minWidth: 0 }}>
                                    <Typography
                                        variant="subtitle2"
                                        fontWeight={800}
                                        sx={{
                                            overflowWrap:
                                                "anywhere",
                                        }}
                                    >
                                        {annotationTitle}
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {annotationType}
                                    </Typography>
                                </Box>
                            </Stack>

                            <Chip
                                size="small"
                                label={
                                    committed
                                        ? "Applied"
                                        : hasChanges
                                            ? "Preview changes"
                                            : "Editing"
                                }
                                color={
                                    committed
                                        ? "success"
                                        : hasChanges
                                            ? "warning"
                                            : "default"
                                }
                                variant="outlined"
                            />
                        </Stack>
                    </Paper>


                    {/* LIVE PREVIEW */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 2,
                            borderRadius: 2.5,
                        }}
                    >
                        <Stack spacing={1.5}>
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1}
                            >
                                <GridViewRounded
                                    sx={{
                                        color: primaryColor,
                                    }}
                                />

                                <Box sx={{ flex: 1 }}>
                                    <Typography
                                        variant="subtitle2"
                                        fontWeight={800}
                                    >
                                        Live zone preview
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Preview annotation colors
                                        before applying
                                    </Typography>
                                </Box>
                            </Stack>

                            <ZonePreview
                                color={appliedColor}
                                accent={previewAccent}
                                label={previewLabel}
                            />

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Illustrative warehouse layout.
                                Valid color changes also preview
                                directly on the selected map
                                annotation.
                            </Typography>
                        </Stack>
                    </Paper>


                    {/* WAREHOUSE COLOR PRESETS */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 2,
                            borderRadius: 2.5,
                        }}
                    >
                        <Stack spacing={1.5}>
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1}
                            >
                                <PaletteRounded
                                    sx={{
                                        color: primaryColor,
                                    }}
                                />

                                <Box>
                                    <Typography
                                        variant="subtitle2"
                                        fontWeight={800}
                                    >
                                        Warehouse color presets
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Consistent visual standards
                                        for operational areas
                                    </Typography>
                                </Box>
                            </Stack>

                            <Box
                                sx={{
                                    display: "grid",
                                    gridTemplateColumns: {
                                        xs: "1fr",
                                        sm: "repeat(2, minmax(0, 1fr))",
                                    },
                                    gap: 1,
                                }}
                            >
                                {ZONE_PRESETS.map(
                                    (preset) => (
                                        <ZonePresetCard
                                            key={preset.id}
                                            preset={preset}
                                            selected={
                                                selectedPreset ===
                                                preset.id
                                            }
                                            darkMode={darkMode}
                                            disabled={
                                                busy ||
                                                committed
                                            }
                                            onSelect={() => {
                                                handlePresetSelect(
                                                    preset
                                                );
                                            }}
                                        />
                                    )
                                )}
                            </Box>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Presets change annotation colors
                                only. They do not modify warehouse
                                area classifications or WMS rules.
                            </Typography>
                        </Stack>
                    </Paper>


                    {/* CUSTOM COLOR CONFIGURATION */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 2,
                            borderRadius: 2.5,
                        }}
                    >
                        <Stack spacing={1.75}>
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1}
                            >
                                <PaletteRounded
                                    sx={{
                                        color: primaryColor,
                                    }}
                                />

                                <Box>
                                    <Typography
                                        variant="subtitle2"
                                        fontWeight={800}
                                    >
                                        Custom annotation color
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Fine-tune the zone
                                        background appearance
                                    </Typography>
                                </Box>
                            </Stack>

                            <MuiColorInput
                                format="hex"
                                size="small"
                                fullWidth
                                label="Background color"
                                value={bgColor}
                                disabled={
                                    busy ||
                                    committed
                                }
                                error={!colorValid}
                                helperText={
                                    !colorValid
                                        ? "Enter a valid color."
                                        : "Select or enter a custom color."
                                }
                                onChange={(color) => {
                                    handleColorChange(color);
                                }}
                            />

                            <Divider />

                            {/* ORIGINAL VS CURRENT COLOR */}

                            <Box
                                sx={{
                                    display: "grid",
                                    gridTemplateColumns:
                                        "repeat(2, minmax(0, 1fr))",
                                    gap: 1.25,
                                }}
                            >
                                {[
                                    {
                                        label: "Original color",
                                        color:
                                            original.displayColor,
                                    },
                                    {
                                        label: "Current preview",
                                        color: appliedColor,
                                    },
                                ].map((item) => (
                                    <Paper
                                        key={item.label}
                                        variant="outlined"
                                        elevation={0}
                                        sx={{
                                            p: 1.25,
                                            borderRadius: 2,
                                            minWidth: 0,
                                        }}
                                    >
                                        <Stack spacing={1}>
                                            <Box
                                                sx={{
                                                    height: 48,
                                                    borderRadius: 1.5,
                                                    bgcolor: item.color,
                                                    border: "1px solid",
                                                    borderColor: "divider",
                                                }}
                                            />

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                                fontWeight={700}
                                            >
                                                {item.label}
                                            </Typography>

                                            <Typography
                                                variant="caption"
                                                fontWeight={750}
                                                sx={{
                                                    overflowWrap:
                                                        "anywhere",
                                                }}
                                            >
                                                {item.color}
                                            </Typography>
                                        </Stack>
                                    </Paper>
                                ))}
                            </Box>

                            <Stack
                                direction={{
                                    xs: "column",
                                    sm: "row",
                                }}
                                spacing={1}
                            >
                                <Button
                                    fullWidth
                                    variant="outlined"
                                    color="inherit"
                                    startIcon={
                                        <RestartAltRounded />
                                    }
                                    disabled={
                                        busy ||
                                        committed ||
                                        (
                                            !hasChanges &&
                                            colorValid &&
                                            !selectedPreset
                                        )
                                    }
                                    onClick={handleReset}
                                    sx={{
                                        textTransform: "none",
                                        borderRadius: 2,
                                    }}
                                >
                                    Restore original
                                </Button>

                                <Button
                                    fullWidth
                                    variant="outlined"
                                    color="inherit"
                                    startIcon={
                                        <ContentCopyRounded />
                                    }
                                    disabled={
                                        busy ||
                                        !colorValid
                                    }
                                    onClick={() => {
                                        void handleCopyColor();
                                    }}
                                    sx={{
                                        textTransform: "none",
                                        borderRadius: 2,
                                    }}
                                >
                                    Copy color
                                </Button>
                            </Stack>
                        </Stack>
                    </Paper>


                    {/* OPERATIONAL GUIDANCE */}

                    <Alert
                        severity="info"
                        variant="outlined"
                        icon={<InfoOutlined />}
                        sx={{ borderRadius: 2 }}
                    >
                        <Typography
                            variant="body2"
                            fontWeight={750}
                        >
                            Warehouse visualization guidance
                        </Typography>

                        <Typography
                            variant="caption"
                            component="div"
                        >
                            Use consistent zone colors throughout
                            your warehouse. Choose backgrounds
                            that preserve the readability of
                            storage locations, inventory labels
                            and transportation routes.
                        </Typography>
                    </Alert>

                    <Alert
                        severity="warning"
                        variant="outlined"
                        sx={{ borderRadius: 2 }}
                    >
                        Annotation colors provide visual
                        guidance only. Restricted area colors
                        do not enforce access restrictions,
                        safety controls or AGV routing rules.
                    </Alert>


                    {/* SAVE REMINDER */}

                    {hasChanges && !committed && (
                        <Alert
                            severity="info"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            Your changes are being previewed
                            on the warehouse map. Apply the
                            color, then save the warehouse
                            layout to retain it.
                        </Alert>
                    )}


                    {/* ERROR STATE */}

                    {errorMessage && (
                        <Alert
                            severity="error"
                            variant="outlined"
                            onClose={() => {
                                setErrorMessage(null);
                            }}
                            sx={{ borderRadius: 2 }}
                        >
                            {errorMessage}
                        </Alert>
                    )}


                    {/* SUCCESS STATE */}

                    {committed && (
                        <Alert
                            severity="success"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            Annotation color applied to the
                            warehouse map. Save the layout
                            to retain the change.
                        </Alert>
                    )}

                </Stack>
            </DialogContent>


            {/* ============================================
                DIALOG ACTIONS
                ============================================ */}

            <DialogActions
                sx={{
                    px: 2.5,
                    py: 1.75,
                    borderTop: "1px solid",
                    borderColor: "divider",
                    bgcolor: "background.paper",
                }}
            >
                <Stack
                    direction={{
                        xs: "column",
                        sm: "row",
                    }}
                    alignItems={{
                        xs: "stretch",
                        sm: "center",
                    }}
                    justifyContent="space-between"
                    spacing={1.5}
                    sx={{ width: "100%" }}
                >
                    <Box sx={{ minWidth: 0 }}>
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            display="block"
                        >
                            {activePreset
                                ? activePreset.name
                                : "Custom annotation"}
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Ctrl / Cmd + Enter to apply
                        </Typography>
                    </Box>

                    <Stack
                        direction="row"
                        justifyContent="flex-end"
                        spacing={1}
                    >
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
                            }}
                        >
                            {committed
                                ? "Close"
                                : "Cancel"}
                        </Button>

                        <Button
                            variant="contained"
                            disabled={
                                busy ||
                                committed ||
                                !colorValid
                            }
                            startIcon={
                                busy ? (
                                    <CircularProgress
                                        size={17}
                                        color="inherit"
                                    />
                                ) : committed ? (
                                    <CheckRounded />
                                ) : (
                                    <SaveRounded />
                                )
                            }
                            onClick={() => {
                                void handleApply();
                            }}
                            sx={{
                                textTransform: "none",
                                borderRadius: 2,
                                fontWeight: 750,
                                px: 2,
                            }}
                        >
                            {busy
                                ? "Processing..."
                                : committed
                                    ? "Applied"
                                    : "Apply color"}
                        </Button>
                    </Stack>
                </Stack>
            </DialogActions>
        </Dialog>
    );
}