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
    Slider,
    Stack,
    TextField,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import {
    TextFieldsRounded,
    FormatSizeRounded,
    PaletteRounded,
    WarehouseRounded,
    Inventory2Rounded,
    LocalShippingRounded,
    WarningAmberRounded,
    RouteRounded,
    FactCheckRounded,
    LocationOnRounded,
    AssignmentRounded,
    RestartAltRounded,
    ContentCopyRounded,
    CheckRounded,
    SaveRounded,
    CloseRounded,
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
   WAREHOUSE LABEL DESIGN STUDIO

   Features:
   - English localization
   - Warehouse signage presets
   - Custom font sizes
   - Custom text colors
   - Live warehouse map preview
   - Light and dark preview backgrounds
   - Original style restoration
   - Explicit apply and cancel workflow
   - Safe DOM style management
   - Duplicate action protection
   - Keyboard shortcuts
   ========================================================= */


/* =========================================================
   1. COMPONENT TYPES
   ========================================================= */

interface Payload extends OpenDialogOptions<void> {
    element: HTMLParagraphElement;
}

type Props = DialogProps<Payload, void>;

interface TextPreset {
    id: string;
    name: string;
    description: string;
    size: number;
    color: string;
    darkColor: string;
    icon: ElementType;
}

interface InlineStyleValue {
    value: string;
    priority: string;
}

interface OriginalTextStyle {
    fontSize: InlineStyleValue;
    color: InlineStyleValue;
    displaySize: number;
    displayColor: string;
}

type PreviewMode = "light" | "dark";


/* =========================================================
   2. CONFIGURATION
   ========================================================= */

const MIN_FONT_SIZE = 12;
const MAX_FONT_SIZE = 999;

const DEFAULT_FONT_SIZE = 20;
const DEFAULT_TEXT_COLOR = "#334155";

const FONT_SIZE_OPTIONS = [
    12,
    16,
    20,
    24,
    32,
    48,
    64,
    96,
];

const TEXT_PRESETS: TextPreset[] = [
    {
        id: "zone-heading",
        name: "Zone heading",
        description: "Major warehouse area identification",
        size: 36,
        color: "#2563EB",
        darkColor: "#60A5FA",
        icon: WarehouseRounded,
    },
    {
        id: "location-label",
        name: "Location label",
        description: "Storage location identification",
        size: 20,
        color: "#334155",
        darkColor: "#CBD5E1",
        icon: LocationOnRounded,
    },
    {
        id: "picking",
        name: "Picking station",
        description: "Order picking and fulfillment areas",
        size: 24,
        color: "#059669",
        darkColor: "#34D399",
        icon: Inventory2Rounded,
    },
    {
        id: "shipping",
        name: "Shipping and staging",
        description: "Receiving and outbound operations",
        size: 28,
        color: "#EA580C",
        darkColor: "#FB923C",
        icon: LocalShippingRounded,
    },
    {
        id: "safety",
        name: "Safety warning",
        description: "Restricted area and warning labels",
        size: 32,
        color: "#DC2626",
        darkColor: "#F87171",
        icon: WarningAmberRounded,
    },
    {
        id: "agv",
        name: "AGV route",
        description: "Automated transportation signage",
        size: 24,
        color: "#7C3AED",
        darkColor: "#C4B5FD",
        icon: RouteRounded,
    },
    {
        id: "quality",
        name: "Quality control",
        description: "Inspection and quality assurance",
        size: 24,
        color: "#DB2777",
        darkColor: "#F472B6",
        icon: FactCheckRounded,
    },
    {
        id: "instructions",
        name: "Instructions",
        description: "Operational notes and work instructions",
        size: 16,
        color: "#475569",
        darkColor: "#CBD5E1",
        icon: AssignmentRounded,
    },
];


/* =========================================================
   3. VALIDATION UTILITIES
   ========================================================= */

function isValidFontSize(value: number): boolean {
    return (
        Number.isFinite(value) &&
        Number.isInteger(value) &&
        value >= MIN_FONT_SIZE &&
        value <= MAX_FONT_SIZE
    );
}

function isValidColor(value: string): boolean {
    return (
        value.trim().length > 0 &&
        CSS.supports("color", value)
    );
}

function normalizeColor(value: string): string {
    return value.trim().toLowerCase();
}

function getReadableFontSize(value: number): string {
    if (value <= 16) {
        return "Compact text";
    }

    if (value <= 24) {
        return "Standard location label";
    }

    if (value <= 36) {
        return "Operational heading";
    }

    if (value <= 64) {
        return "Large warehouse signage";
    }

    return "Oversized signage";
}


/* =========================================================
   4. ORIGINAL STYLE CAPTURE
   ========================================================= */

function readInlineStyle(
    element: HTMLParagraphElement,
    property: string
): InlineStyleValue {
    return {
        value: element.style.getPropertyValue(property),
        priority: element.style.getPropertyPriority(property),
    };
}

function readOriginalStyle(
    element: HTMLParagraphElement
): OriginalTextStyle {
    const fontSize = readInlineStyle(
        element,
        "font-size"
    );

    const color = readInlineStyle(
        element,
        "color"
    );

    const computedStyle = element.isConnected
        ? window.getComputedStyle(element)
        : null;

    const rawSize = Number.parseFloat(
        computedStyle?.fontSize ||
        fontSize.value ||
        String(DEFAULT_FONT_SIZE)
    );

    const displaySize =
        Number.isFinite(rawSize) && rawSize > 0
            ? Math.round(rawSize)
            : DEFAULT_FONT_SIZE;

    const displayColor =
        computedStyle?.color ||
        color.value ||
        DEFAULT_TEXT_COLOR;

    return {
        fontSize,
        color,
        displaySize,
        displayColor,
    };
}


/* =========================================================
   5. SAFE DOM STYLE MANAGEMENT

   Modify only the requested CSS property.

   Preserve:
   - Element position
   - Width and height
   - Transform
   - Background color
   - Border color
   - Moveable transformations
   - Other annotation styles
   ========================================================= */

function setFontSize(
    element: HTMLParagraphElement,
    size: number,
    priority = ""
): boolean {
    if (!isValidFontSize(size)) {
        return false;
    }

    element.style.setProperty(
        "font-size",
        `${size}px`,
        priority
    );

    return true;
}

function setElementColor(
    element: HTMLParagraphElement,
    color: string,
    priority = ""
): boolean {
    if (!isValidColor(color)) {
        return false;
    }

    element.style.setProperty(
        "color",
        color,
        priority
    );

    return true;
}

function restoreStyleProperty(
    element: HTMLParagraphElement,
    property: string,
    original: InlineStyleValue
): void {
    if (original.value) {
        element.style.setProperty(
            property,
            original.value,
            original.priority
        );
    } else {
        element.style.removeProperty(property);
    }
}

function restoreOriginalStyle(
    element: HTMLParagraphElement,
    original: OriginalTextStyle
): void {
    restoreStyleProperty(
        element,
        "font-size",
        original.fontSize
    );

    restoreStyleProperty(
        element,
        "color",
        original.color
    );
}


/* =========================================================
   6. REUSABLE SIGNAGE PRESET CARD
   ========================================================= */

function TextPresetCard({
    preset,
    selected,
    darkMode,
    disabled,
    onSelect,
}: {
    preset: TextPreset;
    selected: boolean;
    darkMode: boolean;
    disabled: boolean;
    onSelect: () => void;
}) {
    const Icon = preset.icon;

    const color = darkMode
        ? preset.darkColor
        : preset.color;

    return (
        <Button
            fullWidth
            variant="outlined"
            disabled={disabled}
            aria-pressed={selected}
            onClick={onSelect}
            sx={{
                p: 1.25,
                minHeight: 100,
                minWidth: 0,
                textAlign: "left",
                textTransform: "none",
                alignItems: "flex-start",
                justifyContent: "flex-start",
                borderRadius: 2,
                borderWidth: selected ? 2 : 1,
                borderColor: selected
                    ? color
                    : "divider",
                bgcolor: selected
                    ? alpha(color, 0.07)
                    : "background.paper",

                "&:hover": {
                    borderColor: color,
                    bgcolor: alpha(color, 0.08),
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
                        width: 38,
                        height: 38,
                        flexShrink: 0,
                        display: "grid",
                        placeItems: "center",
                        borderRadius: 1.5,
                        color,
                        bgcolor: alpha(color, 0.12),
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
                        >
                            {preset.name}
                        </Typography>

                        {selected && (
                            <CheckRounded
                                sx={{
                                    fontSize: 17,
                                    color,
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
                        color={color}
                        fontWeight={800}
                        display="block"
                        sx={{ mt: 0.5 }}
                    >
                        {preset.size}px
                    </Typography>
                </Box>
            </Stack>
        </Button>
    );
}


/* =========================================================
   7. LIVE TEXT PREVIEW
   ========================================================= */

function TextPreview({
    text,
    size,
    color,
    mode,
}: {
    text: string;
    size: number;
    color: string;
    mode: PreviewMode;
}) {
    const darkMode = mode === "dark";

    const background = darkMode
        ? "#0B1220"
        : "#F8FAFC";

    const gridColor = darkMode
        ? "#263449"
        : "#E2E8F0";

    const rackBackground = darkMode
        ? "#111C30"
        : "#FFFFFF";

    const rackTextColor = darkMode
        ? "#CBD5E1"
        : "#475569";

    const rackBorder = darkMode
        ? "#475569"
        : "#CBD5E1";

    const previewSize = Math.min(
        Math.max(size, MIN_FONT_SIZE),
        64
    );

    return (
        <Box
            sx={{
                minHeight: 190,
                p: 2,
                borderRadius: 2,
                border: "1px solid",
                borderColor: "divider",
                overflow: "hidden",
                bgcolor: background,
                backgroundImage: `
                    linear-gradient(
                        ${gridColor} 1px,
                        transparent 1px
                    ),
                    linear-gradient(
                        90deg,
                        ${gridColor} 1px,
                        transparent 1px
                    )
                `,
                backgroundSize: "20px 20px",
            }}
        >
            <Stack spacing={2}>
                <Box
                    sx={{
                        minHeight: 60,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                    }}
                >
                    <Typography
                        component="div"
                        sx={{
                            fontSize: `${previewSize}px`,
                            color,
                            lineHeight: 1.2,
                            textAlign: "center",
                            overflowWrap: "anywhere",
                            whiteSpace: "pre-wrap",
                            maxWidth: "100%",
                        }}
                    >
                        {text || "Warehouse annotation"}
                    </Typography>
                </Box>

                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns:
                            "repeat(6, minmax(0, 1fr))",
                        gap: 0.75,
                    }}
                >
                    {Array.from(
                        { length: 12 },
                        (_, index) => (
                            <Box
                                key={index}
                                sx={{
                                    minHeight: 32,
                                    display: "grid",
                                    placeItems: "center",
                                    borderRadius: 1,
                                    border: "1px solid",
                                    borderColor: rackBorder,
                                    bgcolor: rackBackground,
                                }}
                            >
                                <Typography
                                    sx={{
                                        fontSize: 9,
                                        color: rackTextColor,
                                        fontWeight: 650,
                                    }}
                                >
                                    {`A${String(index + 1).padStart(2, "0")}`}
                                </Typography>
                            </Box>
                        )
                    )}
                </Box>

                {size > 64 && (
                    <Typography
                        variant="caption"
                        textAlign="center"
                        sx={{
                            color: rackTextColor,
                        }}
                    >
                        Preview capped at 64px.
                        Actual annotation size: {size}px.
                    </Typography>
                )}
            </Stack>
        </Box>
    );
}


/* =========================================================
   8. DIALOG LIFECYCLE

   Reinitialize the editor whenever a new annotation
   editing session begins.
   ========================================================= */

export function TextAnnotationPropDialog(
    props: Props
) {
    if (!props.open) {
        return null;
    }

    const scopeKey =
        props.payload.element.getAttribute(
            "data-annotation-id"
        ) ??
        "text-annotation";

    return (
        <TextAnnotationEditor
            key={scopeKey}
            {...props}
        />
    );
}


/* =========================================================
   9. MAIN LABEL DESIGN STUDIO
   ========================================================= */

function TextAnnotationEditor(props: Props) {
    const {
        open,
        payload,
        onClose,
    } = props;

    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const element = payload.element;

    const annotationText =
        element.textContent ?? "";

    const [original] =
        useState<OriginalTextStyle>(
            () => readOriginalStyle(element)
        );

    const [sizeInput, setSizeInput] =
        useState(
            String(original.displaySize)
        );

    const [appliedSize, setAppliedSize] =
        useState(original.displaySize);

    const [color, setColor] =
        useState(original.displayColor);

    const [appliedColor, setAppliedColor] =
        useState(original.displayColor);

    const [selectedPreset, setSelectedPreset] =
        useState<string | null>(null);

    const [previewMode, setPreviewMode] =
        useState<PreviewMode>(
            darkMode ? "dark" : "light"
        );

    const [busy, setBusy] =
        useState(false);

    const [committed, setCommitted] =
        useState(false);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);

    const actionLock = useRef(false);
    const committedRef = useRef(false);

    const primaryColor = darkMode
        ? "#60A5FA"
        : "#2563EB";

    const backgroundColor = darkMode
        ? "#0B1220"
        : "#F8FAFC";

    const parsedSize =
        sizeInput.trim() === ""
            ? Number.NaN
            : Number(sizeInput);

    const sizeValid =
        isValidFontSize(parsedSize);

    const colorValid =
        isValidColor(color);

    const formValid =
        sizeValid && colorValid;

    const hasChanges =
        appliedSize !== original.displaySize ||
        normalizeColor(appliedColor) !==
            normalizeColor(original.displayColor);

    const activePreset = TEXT_PRESETS.find(
        (preset) =>
            preset.id === selectedPreset
    );

    const controlsDisabled =
        busy || committed;


    /* =====================================================
       10. LIVE FONT SIZE UPDATE
       ===================================================== */

    const handleSizeChange = useCallback(
        (value: string) => {
            if (
                actionLock.current ||
                committedRef.current
            ) {
                return;
            }

            setSizeInput(value);
            setSelectedPreset(null);

            const nextSize =
                value.trim() === ""
                    ? Number.NaN
                    : Number(value);

            if (!isValidFontSize(nextSize)) {
                return;
            }

            if (!element.isConnected) {
                setErrorMessage(
                    "The annotation is no longer available on the warehouse map."
                );

                return;
            }

            const updated = setFontSize(
                element,
                nextSize,
                original.fontSize.priority
            );

            if (updated) {
                setAppliedSize(nextSize);
                setErrorMessage(null);
            }
        },
        [
            element,
            original.fontSize.priority,
        ]
    );


    /* =====================================================
       11. LIVE TEXT COLOR UPDATE
       ===================================================== */

    const handleColorChange = useCallback(
        (value: string) => {
            if (
                actionLock.current ||
                committedRef.current
            ) {
                return;
            }

            setColor(value);
            setSelectedPreset(null);

            if (!isValidColor(value)) {
                return;
            }

            if (!element.isConnected) {
                setErrorMessage(
                    "The annotation is no longer available on the warehouse map."
                );

                return;
            }

            const updated = setElementColor(
                element,
                value,
                original.color.priority
            );

            if (updated) {
                setAppliedColor(value);
                setErrorMessage(null);
            }
        },
        [
            element,
            original.color.priority,
        ]
    );


    /* =====================================================
       12. APPLY SIGNAGE PRESET
       ===================================================== */

    const handlePresetSelect = (
        preset: TextPreset
    ) => {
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

        const nextColor = darkMode
            ? preset.darkColor
            : preset.color;

        const sizeUpdated = setFontSize(
            element,
            preset.size,
            original.fontSize.priority
        );

        const colorUpdated = setElementColor(
            element,
            nextColor,
            original.color.priority
        );

        if (!sizeUpdated || !colorUpdated) {
            setErrorMessage(
                "Unable to apply the selected signage preset."
            );

            return;
        }

        setSizeInput(String(preset.size));
        setAppliedSize(preset.size);

        setColor(nextColor);
        setAppliedColor(nextColor);

        setSelectedPreset(preset.id);
        setErrorMessage(null);
    };


    /* =====================================================
       13. RESTORE ORIGINAL APPEARANCE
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

        restoreOriginalStyle(
            element,
            original
        );

        setSizeInput(
            String(original.displaySize)
        );

        setAppliedSize(
            original.displaySize
        );

        setColor(
            original.displayColor
        );

        setAppliedColor(
            original.displayColor
        );

        setSelectedPreset(null);
        setErrorMessage(null);
    }, [
        element,
        original,
    ]);


    /* =====================================================
       14. COPY COLOR
       ===================================================== */

    const handleCopyColor = async () => {
        if (!colorValid) {
            return;
        }

        try {
            await navigator.clipboard.writeText(
                color
            );

            enqueueSnackbar(
                "Text color copied.",
                {
                    variant: "success",
                }
            );
        } catch {
            enqueueSnackbar(
                "Unable to copy the text color.",
                {
                    variant: "error",
                }
            );
        }
    };


    /* =====================================================
       15. CANCEL AND RESTORE ORIGINAL STYLES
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
                    restoreOriginalStyle(
                        element,
                        original
                    );

                    setSizeInput(
                        String(original.displaySize)
                    );

                    setAppliedSize(
                        original.displaySize
                    );

                    setColor(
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
                    "[WCM Intelligence] Text annotation close failed.",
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
        [
            element,
            original,
            onClose,
        ]
    );


    /* =====================================================
       16. APPLY TEXT APPEARANCE

       Preserve the original font-size and color
       declarations when their values have not changed.

       Permanent persistence is handled by MapCanvas.
       ===================================================== */

    const handleApply = useCallback(
        async (): Promise<void> => {
            if (
                actionLock.current ||
                committedRef.current
            ) {
                return;
            }

            if (!isValidFontSize(parsedSize)) {
                setErrorMessage(
                    `Font size must be a whole number between ${MIN_FONT_SIZE} and ${MAX_FONT_SIZE}px.`
                );

                return;
            }

            if (!isValidColor(color)) {
                setErrorMessage(
                    "Choose a valid text color."
                );

                return;
            }

            if (!element.isConnected) {
                setErrorMessage(
                    "The annotation is no longer available on the warehouse map."
                );

                return;
            }

            actionLock.current = true;

            setBusy(true);
            setErrorMessage(null);

            try {
                if (
                    parsedSize === original.displaySize
                ) {
                    restoreStyleProperty(
                        element,
                        "font-size",
                        original.fontSize
                    );
                } else {
                    setFontSize(
                        element,
                        parsedSize,
                        original.fontSize.priority
                    );
                }

                if (
                    normalizeColor(color) ===
                    normalizeColor(original.displayColor)
                ) {
                    restoreStyleProperty(
                        element,
                        "color",
                        original.color
                    );
                } else {
                    setElementColor(
                        element,
                        color,
                        original.color.priority
                    );
                }

                committedRef.current = true;

                setCommitted(true);
                setAppliedSize(parsedSize);
                setAppliedColor(color);

                enqueueSnackbar(
                    "Annotation appearance applied. Save the warehouse layout to retain your changes.",
                    {
                        variant: "success",
                    }
                );

                await onClose();

            } catch (error) {
                console.error(
                    "[WCM Intelligence] Text annotation apply failed.",
                    error
                );

                setErrorMessage(
                    committedRef.current
                        ? "The appearance was applied, but the dialog could not close. Use Close to exit."
                        : "Unable to apply the annotation appearance."
                );

            } finally {
                actionLock.current = false;
                setBusy(false);
            }
        },
        [
            parsedSize,
            color,
            element,
            original,
            onClose,
        ]
    );


    /* =====================================================
       17. MAIN DIALOG INTERFACE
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
            aria-label="Warehouse label design studio"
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
                        formValid
                    ) {
                        void handleApply();
                    }
                }
            }}
        >

            {/* ============================================
                HEADER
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
                            flexShrink: 0,
                            display: "grid",
                            placeItems: "center",
                            borderRadius: 2.5,
                            color: primaryColor,
                            bgcolor: alpha(
                                primaryColor,
                                0.12
                            ),
                        }}
                    >
                        <TextFieldsRounded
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
                            Label Design Studio
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Warehouse signage and typography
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
                        <Stack spacing={1.25}>
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                flexWrap="wrap"
                                gap={1}
                            >
                                <Typography
                                    variant="subtitle2"
                                    fontWeight={800}
                                >
                                    Selected annotation
                                </Typography>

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

                            <Typography
                                variant="h6"
                                fontWeight={750}
                                sx={{
                                    overflowWrap:
                                        "anywhere",
                                    whiteSpace: "pre-wrap",
                                }}
                            >
                                {
                                    annotationText ||
                                    "Empty text annotation"
                                }
                            </Typography>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                {annotationText.length} characters.
                                Appearance editing only.
                            </Typography>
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
                                justifyContent="space-between"
                                flexWrap="wrap"
                                gap={1}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={1}
                                >
                                    <TextFieldsRounded
                                        sx={{
                                            color:
                                                primaryColor,
                                        }}
                                    />

                                    <Box>
                                        <Typography
                                            variant="subtitle2"
                                            fontWeight={800}
                                        >
                                            Live label preview
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            Warehouse map appearance
                                        </Typography>
                                    </Box>
                                </Stack>

                                <Stack
                                    direction="row"
                                    spacing={0.5}
                                >
                                    <Button
                                        size="small"
                                        variant={
                                            previewMode === "light"
                                                ? "contained"
                                                : "outlined"
                                        }
                                        onClick={() => {
                                            setPreviewMode(
                                                "light"
                                            );
                                        }}
                                        aria-pressed={
                                            previewMode === "light"
                                        }
                                        sx={{
                                            textTransform:
                                                "none",
                                        }}
                                    >
                                        Light
                                    </Button>

                                    <Button
                                        size="small"
                                        variant={
                                            previewMode === "dark"
                                                ? "contained"
                                                : "outlined"
                                        }
                                        onClick={() => {
                                            setPreviewMode(
                                                "dark"
                                            );
                                        }}
                                        aria-pressed={
                                            previewMode === "dark"
                                        }
                                        sx={{
                                            textTransform:
                                                "none",
                                        }}
                                    >
                                        Dark
                                    </Button>
                                </Stack>
                            </Stack>

                            <TextPreview
                                text={annotationText}
                                size={appliedSize}
                                color={appliedColor}
                                mode={previewMode}
                            />

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Illustrative map preview.
                                Valid appearance changes also
                                update the selected annotation
                                on the warehouse map.
                            </Typography>
                        </Stack>
                    </Paper>


                    {/* FONT SIZE CONFIGURATION */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 2,
                            borderRadius: 2.5,
                        }}
                    >
                        <Stack spacing={2}>
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1}
                            >
                                <FormatSizeRounded
                                    sx={{
                                        color:
                                            primaryColor,
                                    }}
                                />

                                <Box sx={{ flex: 1 }}>
                                    <Typography
                                        variant="subtitle2"
                                        fontWeight={800}
                                    >
                                        Font size
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {
                                            getReadableFontSize(
                                                appliedSize
                                            )
                                        }
                                    </Typography>
                                </Box>

                                <Typography
                                    variant="h5"
                                    fontWeight={850}
                                    color={primaryColor}
                                >
                                    {appliedSize}px
                                </Typography>
                            </Stack>

                            <TextField
                                label="Font size (px)"
                                type="number"
                                size="small"
                                fullWidth
                                required
                                value={sizeInput}
                                disabled={controlsDisabled}
                                error={!sizeValid}
                                helperText={
                                    sizeValid
                                        ? "Set the actual warehouse annotation size."
                                        : `Enter a whole number from ${MIN_FONT_SIZE} to ${MAX_FONT_SIZE}.`
                                }
                                slotProps={{
                                    htmlInput: {
                                        min: MIN_FONT_SIZE,
                                        max: MAX_FONT_SIZE,
                                        step: 1,
                                    },
                                }}
                                onChange={(event) => {
                                    handleSizeChange(
                                        event.target.value
                                    );
                                }}
                            />

                            <Box sx={{ px: 1 }}>
                                <Slider
                                    min={MIN_FONT_SIZE}
                                    max={96}
                                    step={1}
                                    value={
                                        Math.min(
                                            Math.max(
                                                appliedSize,
                                                MIN_FONT_SIZE
                                            ),
                                            96
                                        )
                                    }
                                    disabled={
                                        controlsDisabled
                                    }
                                    valueLabelDisplay="auto"
                                    aria-label="Quick font size adjustment"
                                    marks={[
                                        {
                                            value: 12,
                                            label: "12",
                                        },
                                        {
                                            value: 32,
                                            label: "32",
                                        },
                                        {
                                            value: 64,
                                            label: "64",
                                        },
                                        {
                                            value: 96,
                                            label: "96",
                                        },
                                    ]}
                                    onChange={(_, value) => {
                                        if (
                                            typeof value ===
                                            "number"
                                        ) {
                                            handleSizeChange(
                                                String(value)
                                            );
                                        }
                                    }}
                                />
                            </Box>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Quick slider: 12–96px.
                                Enter a custom value above
                                for larger signage.
                            </Typography>

                            <Divider />

                            <Typography
                                variant="caption"
                                fontWeight={750}
                                color="text.secondary"
                            >
                                Quick font sizes
                            </Typography>

                            <Stack
                                direction="row"
                                flexWrap="wrap"
                                gap={0.75}
                            >
                                {
                                    FONT_SIZE_OPTIONS.map(
                                        (fontSize) => (
                                            <Button
                                                key={fontSize}
                                                size="small"
                                                variant={
                                                    appliedSize ===
                                                    fontSize
                                                        ? "contained"
                                                        : "outlined"
                                                }
                                                disabled={
                                                    controlsDisabled
                                                }
                                                onClick={() => {
                                                    handleSizeChange(
                                                        String(
                                                            fontSize
                                                        )
                                                    );
                                                }}
                                                sx={{
                                                    minWidth: 48,
                                                    textTransform:
                                                        "none",
                                                    borderRadius: 1.5,
                                                }}
                                            >
                                                {fontSize}px
                                            </Button>
                                        )
                                    )
                                }
                            </Stack>
                        </Stack>
                    </Paper>


                    {/* TEXT COLOR CONFIGURATION */}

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
                                        color:
                                            primaryColor,
                                    }}
                                />

                                <Box>
                                    <Typography
                                        variant="subtitle2"
                                        fontWeight={800}
                                    >
                                        Text color
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Customize annotation appearance
                                    </Typography>
                                </Box>
                            </Stack>

                            <MuiColorInput
                                format="hex"
                                size="small"
                                fullWidth
                                label="Annotation text color"
                                value={color}
                                disabled={controlsDisabled}
                                error={!colorValid}
                                helperText={
                                    colorValid
                                        ? "Choose a readable text color."
                                        : "Enter a valid color."
                                }
                                onChange={(value) => {
                                    handleColorChange(value);
                                }}
                            />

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
                                        borderRadius: 2,
                                        bgcolor: appliedColor,
                                        border: "1px solid",
                                        borderColor: "divider",
                                    }}
                                />

                                <Box sx={{ flex: 1 }}>
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Current preview color
                                    </Typography>

                                    <Typography
                                        variant="body2"
                                        fontWeight={800}
                                        sx={{
                                            overflowWrap:
                                                "anywhere",
                                        }}
                                    >
                                        {appliedColor}
                                    </Typography>
                                </Box>

                                <Button
                                    size="small"
                                    variant="outlined"
                                    color="inherit"
                                    disabled={
                                        busy ||
                                        !colorValid
                                    }
                                    startIcon={
                                        <ContentCopyRounded />
                                    }
                                    onClick={() => {
                                        void handleCopyColor();
                                    }}
                                    sx={{
                                        textTransform:
                                            "none",
                                    }}
                                >
                                    Copy
                                </Button>
                            </Stack>
                        </Stack>
                    </Paper>


                    {/* WAREHOUSE SIGNAGE PRESETS */}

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
                                <WarehouseRounded
                                    sx={{
                                        color:
                                            primaryColor,
                                    }}
                                />

                                <Box>
                                    <Typography
                                        variant="subtitle2"
                                        fontWeight={800}
                                    >
                                        Warehouse signage presets
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Consistent operational
                                        typography standards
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
                                {
                                    TEXT_PRESETS.map(
                                        (preset) => (
                                            <TextPresetCard
                                                key={preset.id}
                                                preset={preset}
                                                selected={
                                                    selectedPreset ===
                                                    preset.id
                                                }
                                                darkMode={
                                                    darkMode
                                                }
                                                disabled={
                                                    controlsDisabled
                                                }
                                                onSelect={() => {
                                                    handlePresetSelect(
                                                        preset
                                                    );
                                                }}
                                            />
                                        )
                                    )
                                }
                            </Box>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Presets update font size and
                                text color only. Existing
                                annotation content is preserved.
                            </Typography>
                        </Stack>
                    </Paper>


                    {/* ORIGINAL VS CURRENT APPEARANCE */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 2,
                            borderRadius: 2.5,
                        }}
                    >
                        <Stack spacing={1.5}>
                            <Typography
                                variant="subtitle2"
                                fontWeight={800}
                            >
                                Appearance comparison
                            </Typography>

                            <Box
                                sx={{
                                    display: "grid",
                                    gridTemplateColumns:
                                        "repeat(2, minmax(0, 1fr))",
                                    gap: 1,
                                }}
                            >
                                {
                                    [
                                        {
                                            label: "Original",
                                            size:
                                                original.displaySize,
                                            color:
                                                original.displayColor,
                                        },
                                        {
                                            label: "Current preview",
                                            size: appliedSize,
                                            color: appliedColor,
                                        },
                                    ].map((item) => (
                                        <Paper
                                            key={item.label}
                                            variant="outlined"
                                            elevation={0}
                                            sx={{
                                                p: 1.5,
                                                borderRadius: 2,
                                                minWidth: 0,
                                            }}
                                        >
                                            <Stack spacing={1}>
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                    fontWeight={750}
                                                >
                                                    {item.label}
                                                </Typography>

                                                <Box
                                                    sx={{
                                                        minHeight: 65,
                                                        display: "grid",
                                                        placeItems:
                                                            "center",
                                                        borderRadius: 1.5,
                                                        bgcolor:
                                                            previewMode ===
                                                            "dark"
                                                                ? "#0B1220"
                                                                : "#F8FAFC",
                                                    }}
                                                >
                                                    <Typography
                                                        sx={{
                                                            fontSize: `${Math.min(
                                                                Math.max(
                                                                    item.size,
                                                                    12
                                                                ),
                                                                48
                                                            )}px`,
                                                            color:
                                                                item.color,
                                                        }}
                                                    >
                                                        Aa
                                                    </Typography>
                                                </Box>

                                                <Typography
                                                    variant="body2"
                                                    fontWeight={800}
                                                >
                                                    {item.size}px
                                                </Typography>

                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                    sx={{
                                                        overflowWrap:
                                                            "anywhere",
                                                    }}
                                                >
                                                    {item.color}
                                                </Typography>
                                            </Stack>
                                        </Paper>
                                    ))
                                }
                            </Box>

                            <Button
                                fullWidth
                                variant="outlined"
                                color="inherit"
                                disabled={
                                    controlsDisabled ||
                                    (
                                        !hasChanges &&
                                        formValid &&
                                        !selectedPreset
                                    )
                                }
                                startIcon={
                                    <RestartAltRounded />
                                }
                                onClick={handleReset}
                                sx={{
                                    textTransform: "none",
                                    borderRadius: 2,
                                }}
                            >
                                Restore original appearance
                            </Button>
                        </Stack>
                    </Paper>


                    {/* LARGE FONT SIZE GUIDANCE */}

                    {appliedSize > 96 && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            Large text annotations may overlap
                            storage locations, transport routes
                            or other map elements. Verify the
                            warehouse layout before saving.
                        </Alert>
                    )}


                    {/* READABILITY GUIDANCE */}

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
                            Warehouse signage guidance
                        </Typography>

                        <Typography
                            variant="caption"
                            component="div"
                        >
                            Use consistent typography for
                            warehouse zones, storage locations
                            and operational instructions.
                            Verify text readability against
                            the actual map background at
                            different zoom levels.
                        </Typography>
                    </Alert>


                    {/* SAFETY NOTICE */}

                    {selectedPreset === "safety" && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            Safety-colored annotations provide
                            visual guidance only. They do not
                            enforce access restrictions or
                            replace required physical signage.
                        </Alert>
                    )}


                    {/* UNSAVED PREVIEW NOTICE */}

                    {hasChanges && !committed && (
                        <Alert
                            severity="info"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            Appearance changes are being
                            previewed on the warehouse map.
                            Apply the changes and save the
                            warehouse layout to retain them.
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
                            Annotation appearance applied.
                            Save the warehouse layout to
                            retain your changes.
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
                            {
                                activePreset?.name ||
                                "Custom typography"
                            }
                            {" · "}
                            {appliedSize}px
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
                            {
                                committed
                                    ? "Close"
                                    : "Cancel"
                            }
                        </Button>

                        <Button
                            variant="contained"
                            disabled={
                                busy ||
                                committed ||
                                !formValid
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
                            {
                                busy
                                    ? "Processing..."
                                    : committed
                                        ? "Applied"
                                        : "Apply appearance"
                            }
                        </Button>
                    </Stack>
                </Stack>
            </DialogActions>
        </Dialog>
    );
}