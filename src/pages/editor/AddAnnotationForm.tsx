import {
    Alert,
    Box,
    Button,
    Chip,
    Divider,
    Paper,
    Stack,
    TextField,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import {
    RectangleOutlined,
    WarehouseRounded,
    TextFieldsRounded,
    LocationOnRounded,
    Inventory2Rounded,
    LocalShippingRounded,
    WarningAmberRounded,
    FactCheckRounded,
    RouteRounded,
    CheckRounded,
    RestartAltRounded,
    PaletteRounded,
    GridViewRounded,
} from "@mui/icons-material";

import {
    useForm,
    FormProvider,
    useWatch,
    Controller,
} from "react-hook-form";

import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

import {
    useImperativeHandle,
    useRef,
    useState,
    type Ref,
    type ElementType,
} from "react";

import { useStore } from "jotai";
import { MuiColorInput } from "mui-color-input";
import { enqueueSnackbar } from "notistack";

import {
    polygonAnnotationsAtom,
    textAnnotationsAtom,
} from "../../store";

import { AreaAutocomplete } from "../../components/AreaAutocomplete";
import { textFieldSlotProps } from "../../components/props";
import { generateId } from "../../utils";


/* =========================================================
   WCM INTELLIGENCE
   SMART ANNOTATION BUILDER

   Features:
   - English localization
   - Warehouse annotation templates
   - Custom dimensions
   - Custom colors
   - Typography configuration
   - Live warehouse preview
   - Coordinate validation
   - Duplicate submission protection
   - Safe Jotai updates
   - Dark mode support
   ========================================================= */


/* =========================================================
   1. CONFIGURATION
   ========================================================= */

const MIN_DIMENSION = 20;
const MAX_DIMENSION = 10000;

const MIN_FONT_SIZE = 12;
const MAX_FONT_SIZE = 999;

const MAX_TEXT_LENGTH = 50;
const MAX_AREA_LENGTH = 50;

const DEFAULT_WIDTH = 100;
const DEFAULT_HEIGHT = 100;

const DEFAULT_BACKGROUND = "#DBEAFE";
const DEFAULT_TEXT_COLOR = "#334155";

const ANNOTATION_TYPES = [
    "polygon",
    "area",
    "text",
] as const;

type AnnotationType =
    typeof ANNOTATION_TYPES[number];


/* =========================================================
   2. FORM VALIDATION
   ========================================================= */

function isValidColor(value: string): boolean {
    return (
        value.trim().length > 0 &&
        CSS.supports("color", value)
    );
}

const schema = yup.object({
    typeCode: yup
        .string()
        .oneOf(
            [...ANNOTATION_TYPES],
            "Select a valid annotation type."
        )
        .required("Annotation type is required."),

    areaCode: yup
        .string()
        .trim()
        .max(
            MAX_AREA_LENGTH,
            `Area code cannot exceed ${MAX_AREA_LENGTH} characters.`
        )
        .default("")
        .when("typeCode", {
            is: "area",
            then: (field) =>
                field.required(
                    "Warehouse area is required."
                ),
        }),

    // Preserve the original field name for compatibility.
    textCotent: yup
        .string()
        .trim()
        .max(
            MAX_TEXT_LENGTH,
            `Annotation text cannot exceed ${MAX_TEXT_LENGTH} characters.`
        )
        .default("")
        .when("typeCode", {
            is: "text",
            then: (field) =>
                field.required(
                    "Annotation text is required."
                ),
        }),

    width: yup
        .number()
        .typeError("Enter a valid width.")
        .integer("Width must be a whole number.")
        .min(
            MIN_DIMENSION,
            `Minimum width is ${MIN_DIMENSION}px.`
        )
        .max(
            MAX_DIMENSION,
            `Maximum width is ${MAX_DIMENSION}px.`
        )
        .required("Width is required."),

    height: yup
        .number()
        .typeError("Enter a valid height.")
        .integer("Height must be a whole number.")
        .min(
            MIN_DIMENSION,
            `Minimum height is ${MIN_DIMENSION}px.`
        )
        .max(
            MAX_DIMENSION,
            `Maximum height is ${MAX_DIMENSION}px.`
        )
        .required("Height is required."),

    fontSize: yup
        .number()
        .typeError("Enter a valid font size.")
        .integer("Font size must be a whole number.")
        .min(
            MIN_FONT_SIZE,
            `Minimum font size is ${MIN_FONT_SIZE}px.`
        )
        .max(
            MAX_FONT_SIZE,
            `Maximum font size is ${MAX_FONT_SIZE}px.`
        )
        .required("Font size is required."),

    backgroundColor: yup
        .string()
        .required("Background color is required.")
        .test(
            "valid-background",
            "Enter a valid background color.",
            (value) =>
                typeof value === "string" &&
                isValidColor(value)
        ),

    textColor: yup
        .string()
        .required("Text color is required.")
        .test(
            "valid-text-color",
            "Enter a valid text color.",
            (value) =>
                typeof value === "string" &&
                isValidColor(value)
        ),

}).required();

type FormValues = yup.InferType<typeof schema>;


/* =========================================================
   3. COMPONENT TYPES
   ========================================================= */

interface AnnotationFormHandle {
    submit: () => Promise<boolean>;
}

interface Props {
    x: number;
    y: number;
    ref?: Ref<AnnotationFormHandle>;
}

interface AnnotationTypeOption {
    code: AnnotationType;
    name: string;
    description: string;
    icon: ElementType;
}

interface AnnotationTemplate {
    id: string;
    name: string;
    description: string;
    typeCode: AnnotationType;
    width: number;
    height: number;
    fontSize: number;
    backgroundColor: string;
    darkBackgroundColor: string;
    textColor: string;
    darkTextColor: string;
    content: string;
    icon: ElementType;
}


/* =========================================================
   4. ANNOTATION TYPE OPTIONS
   ========================================================= */

const TYPE_OPTIONS: AnnotationTypeOption[] = [
    {
        code: "polygon",
        name: "Geometric zone",
        description:
            "Create a rectangular warehouse map annotation.",
        icon: RectangleOutlined,
    },
    {
        code: "area",
        name: "Warehouse area",
        description:
            "Associate an annotation with a warehouse area code.",
        icon: WarehouseRounded,
    },
    {
        code: "text",
        name: "Text label",
        description:
            "Add signage, headings or operational instructions.",
        icon: TextFieldsRounded,
    },
];


/* =========================================================
   5. WAREHOUSE ANNOTATION TEMPLATES
   ========================================================= */

const ANNOTATION_TEMPLATES: AnnotationTemplate[] = [
    {
        id: "storage",
        name: "Storage zone",
        description: "General inventory storage",
        typeCode: "polygon",
        width: 300,
        height: 200,
        fontSize: 24,
        backgroundColor: "#DBEAFE",
        darkBackgroundColor: "#1E3A5F",
        textColor: "#2563EB",
        darkTextColor: "#60A5FA",
        content: "",
        icon: WarehouseRounded,
    },
    {
        id: "picking",
        name: "Picking zone",
        description: "Order picking and fulfillment",
        typeCode: "polygon",
        width: 250,
        height: 180,
        fontSize: 24,
        backgroundColor: "#D1FAE5",
        darkBackgroundColor: "#064E3B",
        textColor: "#059669",
        darkTextColor: "#34D399",
        content: "",
        icon: Inventory2Rounded,
    },
    {
        id: "staging",
        name: "Shipping and staging",
        description: "Inbound and outbound staging",
        typeCode: "polygon",
        width: 300,
        height: 150,
        fontSize: 24,
        backgroundColor: "#FFEDD5",
        darkBackgroundColor: "#7C2D12",
        textColor: "#EA580C",
        darkTextColor: "#FB923C",
        content: "",
        icon: LocalShippingRounded,
    },
    {
        id: "packing",
        name: "Packing station",
        description: "Packaging and preparation",
        typeCode: "polygon",
        width: 200,
        height: 150,
        fontSize: 20,
        backgroundColor: "#CCFBF1",
        darkBackgroundColor: "#134E4A",
        textColor: "#0D9488",
        darkTextColor: "#2DD4BF",
        content: "",
        icon: Inventory2Rounded,
    },
    {
        id: "quality",
        name: "Quality control",
        description: "Inspection and quality assurance",
        typeCode: "polygon",
        width: 220,
        height: 160,
        fontSize: 24,
        backgroundColor: "#FCE7F3",
        darkBackgroundColor: "#831843",
        textColor: "#DB2777",
        darkTextColor: "#F472B6",
        content: "",
        icon: FactCheckRounded,
    },
    {
        id: "restricted",
        name: "Restricted area",
        description: "Visual warning zone",
        typeCode: "polygon",
        width: 200,
        height: 150,
        fontSize: 28,
        backgroundColor: "#FEE2E2",
        darkBackgroundColor: "#7F1D1D",
        textColor: "#DC2626",
        darkTextColor: "#F87171",
        content: "",
        icon: WarningAmberRounded,
    },
    {
        id: "agv-route",
        name: "AGV transport route",
        description: "Automated transport corridor",
        typeCode: "polygon",
        width: 80,
        height: 400,
        fontSize: 20,
        backgroundColor: "#EDE9FE",
        darkBackgroundColor: "#4C1D95",
        textColor: "#7C3AED",
        darkTextColor: "#C4B5FD",
        content: "",
        icon: RouteRounded,
    },
    {
        id: "warehouse-area",
        name: "Mapped warehouse area",
        description: "Bind a zone to an existing area",
        typeCode: "area",
        width: 300,
        height: 200,
        fontSize: 24,
        backgroundColor: "#DBEAFE",
        darkBackgroundColor: "#1E3A5F",
        textColor: "#2563EB",
        darkTextColor: "#60A5FA",
        content: "",
        icon: LocationOnRounded,
    },
    {
        id: "zone-heading",
        name: "Zone heading",
        description: "Large warehouse section heading",
        typeCode: "text",
        width: 300,
        height: 60,
        fontSize: 36,
        backgroundColor: "#DBEAFE",
        darkBackgroundColor: "#1E3A5F",
        textColor: "#2563EB",
        darkTextColor: "#60A5FA",
        content: "STORAGE ZONE",
        icon: TextFieldsRounded,
    },
    {
        id: "location-label",
        name: "Location label",
        description: "Storage location identification",
        typeCode: "text",
        width: 200,
        height: 50,
        fontSize: 20,
        backgroundColor: "#E2E8F0",
        darkBackgroundColor: "#334155",
        textColor: "#334155",
        darkTextColor: "#CBD5E1",
        content: "LOCATION A-01",
        icon: LocationOnRounded,
    },
    {
        id: "safety-label",
        name: "Safety warning",
        description: "Restricted access signage",
        typeCode: "text",
        width: 300,
        height: 60,
        fontSize: 28,
        backgroundColor: "#FEE2E2",
        darkBackgroundColor: "#7F1D1D",
        textColor: "#DC2626",
        darkTextColor: "#F87171",
        content: "AUTHORIZED ACCESS ONLY",
        icon: WarningAmberRounded,
    },
    {
        id: "instructions",
        name: "Operational instructions",
        description: "Warehouse work instructions",
        typeCode: "text",
        width: 300,
        height: 80,
        fontSize: 16,
        backgroundColor: "#E2E8F0",
        darkBackgroundColor: "#334155",
        textColor: "#475569",
        darkTextColor: "#CBD5E1",
        content: "Scan inventory before moving",
        icon: TextFieldsRounded,
    },
];


/* =========================================================
   6. DEFAULT FORM VALUES
   ========================================================= */

function getDefaultValues(
    darkMode: boolean
): FormValues {
    return {
        typeCode: "polygon",
        areaCode: "",
        textCotent: "",
        width: DEFAULT_WIDTH,
        height: DEFAULT_HEIGHT,
        fontSize: 20,
        backgroundColor: darkMode
            ? "#1E3A5F"
            : DEFAULT_BACKGROUND,
        textColor: darkMode
            ? "#CBD5E1"
            : DEFAULT_TEXT_COLOR,
    };
}


/* =========================================================
   7. UTILITY FUNCTIONS
   ========================================================= */

function isValidCoordinate(value: number): boolean {
    return (
        Number.isFinite(value) &&
        value >= 0
    );
}

function getSafeNumber(
    value: unknown,
    fallback: number
): number {
    return (
        typeof value === "number" &&
        Number.isFinite(value) &&
        value > 0
    )
        ? value
        : fallback;
}

function getAnnotationTypeName(
    typeCode: string | undefined
): string {
    return TYPE_OPTIONS.find(
        (option) => option.code === typeCode
    )?.name ?? "Annotation";
}


/* =========================================================
   8. ANNOTATION TYPE CARD
   ========================================================= */

function AnnotationTypeCard({
    option,
    selected,
    disabled,
    onSelect,
}: {
    option: AnnotationTypeOption;
    selected: boolean;
    disabled: boolean;
    onSelect: () => void;
}) {
    const theme = useTheme();
    const Icon = option.icon;

    return (
        <Button
            fullWidth
            variant="outlined"
            disabled={disabled}
            aria-pressed={selected}
            onClick={onSelect}
            sx={{
                p: 1.5,
                minHeight: 108,
                minWidth: 0,
                textTransform: "none",
                textAlign: "left",
                alignItems: "flex-start",
                justifyContent: "flex-start",
                borderRadius: 2,
                borderWidth: selected ? 2 : 1,
                borderColor: selected
                    ? "primary.main"
                    : "divider",
                bgcolor: selected
                    ? alpha(
                        theme.palette.primary.main,
                        0.08
                    )
                    : "background.paper",
            }}
        >
            <Stack spacing={1} sx={{ width: "100%" }}>
                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                >
                    <Icon
                        color={
                            selected
                                ? "primary"
                                : "action"
                        }
                    />

                    {selected && (
                        <CheckRounded
                            color="primary"
                            fontSize="small"
                        />
                    )}
                </Stack>

                <Typography
                    variant="body2"
                    fontWeight={750}
                    color="text.primary"
                >
                    {option.name}
                </Typography>

                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    {option.description}
                </Typography>
            </Stack>
        </Button>
    );
}


/* =========================================================
   9. WAREHOUSE TEMPLATE CARD
   ========================================================= */

function TemplateCard({
    template,
    selected,
    disabled,
    darkMode,
    onSelect,
}: {
    template: AnnotationTemplate;
    selected: boolean;
    disabled: boolean;
    darkMode: boolean;
    onSelect: () => void;
}) {
    const Icon = template.icon;

    const backgroundColor = darkMode
        ? template.darkBackgroundColor
        : template.backgroundColor;

    const accentColor = darkMode
        ? template.darkTextColor
        : template.textColor;

    return (
        <Button
            fullWidth
            variant="outlined"
            disabled={disabled}
            aria-pressed={selected}
            onClick={onSelect}
            sx={{
                p: 1.25,
                minWidth: 0,
                minHeight: 88,
                textTransform: "none",
                textAlign: "left",
                justifyContent: "flex-start",
                alignItems: "flex-start",
                borderRadius: 2,
                borderWidth: selected ? 2 : 1,
                borderColor: selected
                    ? accentColor
                    : "divider",
                bgcolor: selected
                    ? alpha(accentColor, 0.07)
                    : "background.paper",
                "&:hover": {
                    borderColor: accentColor,
                    bgcolor: alpha(accentColor, 0.08),
                },
            }}
        >
            <Stack
                direction="row"
                spacing={1}
                sx={{ width: "100%", minWidth: 0 }}
            >
                <Box
                    sx={{
                        width: 38,
                        height: 38,
                        flexShrink: 0,
                        display: "grid",
                        placeItems: "center",
                        borderRadius: 1.5,
                        bgcolor: backgroundColor,
                        color: accentColor,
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
                            {template.name}
                        </Typography>

                        {selected && (
                            <CheckRounded
                                sx={{
                                    fontSize: 16,
                                    color: accentColor,
                                }}
                            />
                        )}
                    </Stack>

                    <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                    >
                        {template.description}
                    </Typography>

                    <Typography
                        variant="caption"
                        color={accentColor}
                        fontWeight={700}
                        display="block"
                        sx={{ mt: 0.5 }}
                    >
                        {template.typeCode === "text"
                            ? `${template.fontSize}px text`
                            : `${template.width} × ${template.height}px`}
                    </Typography>
                </Box>
            </Stack>
        </Button>
    );
}


/* =========================================================
   10. LIVE ANNOTATION PREVIEW
   ========================================================= */

function AnnotationPreview({
    typeCode,
    areaCode,
    content,
    width,
    height,
    fontSize,
    backgroundColor,
    textColor,
}: {
    typeCode: string;
    areaCode: string;
    content: string;
    width: number;
    height: number;
    fontSize: number;
    backgroundColor: string;
    textColor: string;
}) {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const canvasColor = darkMode
        ? "#0B1220"
        : "#F8FAFC";

    const gridColor = darkMode
        ? "#263449"
        : "#E2E8F0";

    const safeWidth = getSafeNumber(width, 100);
    const safeHeight = getSafeNumber(height, 100);

    const previewScale = Math.min(
        280 / safeWidth,
        130 / safeHeight,
        1
    );

    const previewWidth =
        safeWidth * previewScale;

    const previewHeight =
        safeHeight * previewScale;

    const previewFontSize = Math.min(
        Math.max(
            getSafeNumber(fontSize, 20) *
                previewScale,
            10
        ),
        42
    );

    const previewBackground =
        isValidColor(backgroundColor)
            ? backgroundColor
            : DEFAULT_BACKGROUND;

    const previewTextColor =
        isValidColor(textColor)
            ? textColor
            : DEFAULT_TEXT_COLOR;

    return (
        <Box
            sx={{
                minHeight: 210,
                p: 2,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 2,
                borderRadius: 2,
                border: "1px solid",
                borderColor: "divider",
                bgcolor: canvasColor,
                overflow: "hidden",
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
            {typeCode === "text" ? (
                <Box
                    sx={{
                        width: previewWidth,
                        height: previewHeight,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        border: "1px dashed",
                        borderColor: "primary.main",
                        overflow: "hidden",
                        p: 0.5,
                        boxSizing: "border-box",
                    }}
                >
                    <Typography
                        component="div"
                        sx={{
                            color: previewTextColor,
                            fontSize: `${previewFontSize}px`,
                            lineHeight: 1.2,
                            textAlign: "center",
                            overflowWrap: "anywhere",
                            whiteSpace: "pre-wrap",
                            maxWidth: "100%",
                        }}
                    >
                        {content || "Warehouse label"}
                    </Typography>
                </Box>
            ) : (
                <Box
                    sx={{
                        width: previewWidth,
                        height: previewHeight,
                        bgcolor: previewBackground,
                        border: "2px dashed",
                        borderColor: "primary.main",
                        borderRadius: 1,
                        display: "grid",
                        placeItems: "center",
                        boxSizing: "border-box",
                        overflow: "hidden",
                    }}
                >
                    <Typography
                        variant="caption"
                        fontWeight={800}
                        color="text.primary"
                        textAlign="center"
                        sx={{
                            px: 0.5,
                            overflowWrap: "anywhere",
                        }}
                    >
                        {typeCode === "area"
                            ? areaCode || "WAREHOUSE AREA"
                            : "ZONE"}
                    </Typography>
                </Box>
            )}

            <Chip
                size="small"
                variant="outlined"
                label={`${safeWidth} × ${safeHeight}px`}
                sx={{
                    bgcolor: "background.paper",
                    fontWeight: 700,
                }}
            />

            <Typography
                variant="caption"
                color="text.secondary"
                textAlign="center"
            >
                Scaled annotation preview
            </Typography>
        </Box>
    );
}


/* =========================================================
   11. MAIN ANNOTATION FORM
   ========================================================= */

export function AddAnnotationForm({
    x,
    y,
    ref,
}: Props) {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const store = useStore();

    const [selectedTemplate, setSelectedTemplate] =
        useState<string | null>(null);

    const [submitting, setSubmitting] =
        useState(false);

    const [created, setCreated] =
        useState(false);

    const submissionLock = useRef(false);
    const createdRef = useRef(false);

    const [initialValues] = useState(
        () => getDefaultValues(darkMode)
    );

    const methods = useForm<FormValues>({
        resolver: yupResolver(schema),
        mode: "onChange",
        defaultValues: initialValues,
    });

    const {
        control,
        register,
        handleSubmit,
        setValue,
        setError,
        clearErrors,
        reset,
        formState: {
            errors,
            isValid,
        },
    } = methods;

    const values = useWatch({ control });

    const typeCode =
        values.typeCode ?? "polygon";

    const isText =
        typeCode === "text";

    const isArea =
        typeCode === "area";

    const coordinatesValid =
        isValidCoordinate(x) &&
        isValidCoordinate(y);

    const controlsDisabled =
        submitting || created;

    const activeTemplate =
        ANNOTATION_TEMPLATES.find(
            (template) =>
                template.id === selectedTemplate
        );

    const primaryColor = darkMode
        ? "#60A5FA"
        : "#2563EB";


    /* =====================================================
       12. FIELD UPDATE HELPERS
       ===================================================== */

    const updateOptions = {
        shouldValidate: true,
        shouldDirty: true,
        shouldTouch: true,
    };

    const handleTypeChange = (
        nextType: AnnotationType
    ) => {
        if (controlsDisabled) {
            return;
        }

        setSelectedTemplate(null);

        setValue(
            "typeCode",
            nextType,
            updateOptions
        );

        clearErrors("root");
    };


    /* =====================================================
       13. APPLY WAREHOUSE TEMPLATE
       ===================================================== */

    const handleTemplateSelect = (
        template: AnnotationTemplate
    ) => {
        if (
            submissionLock.current ||
            createdRef.current
        ) {
            return;
        }

        setSelectedTemplate(template.id);

        setValue(
            "typeCode",
            template.typeCode,
            updateOptions
        );

        setValue(
            "width",
            template.width,
            updateOptions
        );

        setValue(
            "height",
            template.height,
            updateOptions
        );

        setValue(
            "fontSize",
            template.fontSize,
            updateOptions
        );

        setValue(
            "backgroundColor",
            darkMode
                ? template.darkBackgroundColor
                : template.backgroundColor,
            updateOptions
        );

        setValue(
            "textColor",
            darkMode
                ? template.darkTextColor
                : template.textColor,
            updateOptions
        );

        if (template.typeCode === "text") {
            setValue(
                "textCotent",
                template.content,
                updateOptions
            );
        }

        clearErrors("root");
    };


    /* =====================================================
       14. RESET FORM
       ===================================================== */

    const handleReset = () => {
        if (
            submissionLock.current ||
            createdRef.current
        ) {
            return;
        }

        reset(getDefaultValues(darkMode));

        setSelectedTemplate(null);
        clearErrors();
    };


    /* =====================================================
       15. CREATE UNIQUE ANNOTATION ID

       Check both annotation collections to prevent
       accidental identifier collisions.
       ===================================================== */

    const createUniqueId = () => {
        const polygons =
            store.get(polygonAnnotationsAtom);

        const texts =
            store.get(textAnnotationsAtom);

        const existingIds = new Set([
            ...polygons.map((item) => item.id),
            ...texts.map((item) => item.id),
        ]);

        for (let attempt = 0; attempt < 20; attempt++) {
            const id = generateId();

            if (!existingIds.has(id)) {
                return id;
            }
        }

        throw new Error(
            "Unable to generate a unique annotation ID."
        );
    };


    /* =====================================================
       16. CREATE ANNOTATION

       Preserve the existing annotation model:

       Polygon:
       - id
       - type
       - areaCode
       - x
       - y
       - w
       - h
       - backgroundColor

       Text:
       - id
       - content
       - x
       - y
       - size
       - w
       - h
       - color
       ===================================================== */

    const createAnnotation = (
        data: FormValues
    ): void => {
        if (!coordinatesValid) {
            throw new Error(
                "The selected map coordinates are invalid."
            );
        }

        const id = createUniqueId();

        const annotationX = Math.round(x);
        const annotationY = Math.round(y);

        if (
            data.typeCode === "polygon" ||
            data.typeCode === "area"
        ) {
            const areaAnnotation =
                data.typeCode === "area";

            store.set(
                polygonAnnotationsAtom,
                (current) => [
                    ...current,
                    {
                        id,
                        type: areaAnnotation
                            ? "area"
                            : null,
                        areaCode: areaAnnotation
                            ? data.areaCode
                            : null,
                        x: annotationX,
                        y: annotationY,
                        w: data.width,
                        h: data.height,
                        backgroundColor:
                            data.backgroundColor,
                    },
                ]
            );

            return;
        }

        if (data.typeCode === "text") {
            store.set(
                textAnnotationsAtom,
                (current) => [
                    ...current,
                    {
                        id,
                        content: data.textCotent,
                        x: annotationX,
                        y: annotationY,
                        size: data.fontSize,
                        w: data.width,
                        h: data.height,
                        color: data.textColor,
                    },
                ]
            );

            return;
        }

        throw new Error(
            "Unsupported annotation type."
        );
    };


    /* =====================================================
       17. SUBMISSION WORKFLOW

       Return true only after the annotation has
       actually been added to the Jotai store.

       Do not return stale formState.isValid.
       ===================================================== */

    const submitForm = async (): Promise<boolean> => {
        if (createdRef.current) {
            return true;
        }

        if (submissionLock.current) {
            return false;
        }

        submissionLock.current = true;
        setSubmitting(true);

        clearErrors("root");

        let success = false;

        try {
            await handleSubmit(
                (data) => {
                    if (!coordinatesValid) {
                        setError("root", {
                            type: "manual",
                            message:
                                "Select a valid position on the warehouse map.",
                        });

                        return;
                    }

                    createAnnotation(data);

                    createdRef.current = true;

                    setCreated(true);
                    success = true;
                },
                () => {
                    setError("root", {
                        type: "validation",
                        message:
                            "Review the highlighted fields before creating the annotation.",
                    });
                }
            )();

            if (success) {
                enqueueSnackbar(
                    "Annotation added to the warehouse map. Save the layout to retain your changes.",
                    {
                        variant: "success",
                    }
                );
            }

            return success;

        } catch (error) {
            console.error(
                "[WCM Intelligence] Annotation creation failed.",
                error
            );

            const message =
                error instanceof Error
                    ? error.message
                    : "Unable to create the annotation.";

            setError("root", {
                type: "manual",
                message,
            });

            enqueueSnackbar(message, {
                variant: "error",
            });

            return false;

        } finally {
            submissionLock.current = false;
            setSubmitting(false);
        }
    };


    /* =====================================================
       18. PARENT DIALOG INTERFACE
       ===================================================== */

    useImperativeHandle(ref, () => ({
        submit: submitForm,
    }));


    /* =====================================================
       19. MAIN FORM INTERFACE
       ===================================================== */

    return (
        <FormProvider {...methods}>
            <Box
                component="form"
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                }}
            >
                <Stack spacing={2}>


                    {/* ====================================
                        ANNOTATION BUILDER HEADER
                        ==================================== */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 2,
                            borderRadius: 2.5,
                            background: `linear-gradient(
                                135deg,
                                ${alpha(primaryColor, 0.1)},
                                ${alpha(primaryColor, 0.015)}
                            )`,
                        }}
                    >
                        <Stack spacing={1.5}>
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1.5}
                            >
                                <Box
                                    sx={{
                                        width: 46,
                                        height: 46,
                                        flexShrink: 0,
                                        display: "grid",
                                        placeItems: "center",
                                        borderRadius: 2,
                                        bgcolor: alpha(
                                            primaryColor,
                                            0.12
                                        ),
                                        color: primaryColor,
                                    }}
                                >
                                    <GridViewRounded />
                                </Box>

                                <Box sx={{ flex: 1 }}>
                                    <Typography
                                        variant="overline"
                                        color={primaryColor}
                                        fontWeight={800}
                                        sx={{
                                            letterSpacing: 1,
                                            lineHeight: 1.5,
                                        }}
                                    >
                                        WCM INTELLIGENCE
                                    </Typography>

                                    <Typography
                                        variant="h6"
                                        fontWeight={800}
                                    >
                                        Smart Annotation Builder
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Design warehouse zones
                                        and operational signage
                                    </Typography>
                                </Box>
                            </Stack>

                            <Divider />

                            <Stack
                                direction="row"
                                flexWrap="wrap"
                                gap={0.75}
                            >
                                <Chip
                                    size="small"
                                    icon={<LocationOnRounded />}
                                    label={
                                        coordinatesValid
                                            ? `X: ${Math.round(x)}`
                                            : "Invalid X"
                                    }
                                    variant="outlined"
                                />

                                <Chip
                                    size="small"
                                    label={
                                        coordinatesValid
                                            ? `Y: ${Math.round(y)}`
                                            : "Invalid Y"
                                    }
                                    variant="outlined"
                                />

                                <Chip
                                    size="small"
                                    label={
                                        getAnnotationTypeName(
                                            typeCode
                                        )
                                    }
                                    color="primary"
                                    variant="outlined"
                                />
                            </Stack>
                        </Stack>
                    </Paper>


                    {/* ====================================
                        ANNOTATION TYPE SELECTION
                        ==================================== */}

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
                                Annotation type
                            </Typography>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Choose what you want to add
                                to the warehouse map.
                            </Typography>

                            <Controller
                                name="typeCode"
                                control={control}
                                render={({ field }) => (
                                    <Box
                                        sx={{
                                            display: "grid",
                                            gridTemplateColumns: {
                                                xs: "1fr",
                                                sm: "repeat(3, minmax(0, 1fr))",
                                            },
                                            gap: 1,
                                        }}
                                    >
                                        {TYPE_OPTIONS.map(
                                            (option) => (
                                                <AnnotationTypeCard
                                                    key={option.code}
                                                    option={option}
                                                    selected={
                                                        field.value ===
                                                        option.code
                                                    }
                                                    disabled={
                                                        controlsDisabled
                                                    }
                                                    onSelect={() => {
                                                        handleTypeChange(
                                                            option.code
                                                        );
                                                    }}
                                                />
                                            )
                                        )}
                                    </Box>
                                )}
                            />

                            {errors.typeCode && (
                                <Typography
                                    variant="caption"
                                    color="error.main"
                                >
                                    {errors.typeCode.message}
                                </Typography>
                            )}
                        </Stack>
                    </Paper>


                    {/* ====================================
                        WAREHOUSE TEMPLATES
                        ==================================== */}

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
                                        color: primaryColor,
                                    }}
                                />

                                <Box sx={{ flex: 1 }}>
                                    <Typography
                                        variant="subtitle2"
                                        fontWeight={800}
                                    >
                                        Warehouse templates
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Preconfigured operational
                                        zones and signage
                                    </Typography>
                                </Box>

                                <Chip
                                    size="small"
                                    label={
                                        ANNOTATION_TEMPLATES.length
                                    }
                                    variant="outlined"
                                />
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
                                {ANNOTATION_TEMPLATES.map(
                                    (template) => (
                                        <TemplateCard
                                            key={template.id}
                                            template={template}
                                            selected={
                                                selectedTemplate ===
                                                template.id
                                            }
                                            disabled={
                                                controlsDisabled
                                            }
                                            darkMode={darkMode}
                                            onSelect={() => {
                                                handleTemplateSelect(
                                                    template
                                                );
                                            }}
                                        />
                                    )
                                )}
                            </Box>

                            {activeTemplate && (
                                <Alert
                                    severity="info"
                                    variant="outlined"
                                >
                                    Template selected:{" "}
                                    {activeTemplate.name}.
                                    You can customize its
                                    dimensions and appearance.
                                </Alert>
                            )}
                        </Stack>
                    </Paper>


                    {/* ====================================
                        AREA CONFIGURATION
                        ==================================== */}

                    {isArea && (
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
                                    <LocationOnRounded
                                        sx={{
                                            color: primaryColor,
                                        }}
                                    />

                                    <Typography
                                        variant="subtitle2"
                                        fontWeight={800}
                                    >
                                        Warehouse area assignment
                                    </Typography>
                                </Stack>

                                <Box
                                    component="fieldset"
                                    disabled={controlsDisabled}
                                    sx={{
                                        border: 0,
                                        p: 0,
                                        m: 0,
                                        minWidth: 0,
                                    }}
                                >
                                    <AreaAutocomplete
                                        label="Warehouse area"
                                        required
                                    />
                                </Box>

                                {errors.areaCode && (
                                    <Typography
                                        variant="caption"
                                        color="error.main"
                                    >
                                        {errors.areaCode.message}
                                    </Typography>
                                )}

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Associate this visual
                                    annotation with an existing
                                    warehouse area code.
                                </Typography>
                            </Stack>
                        </Paper>
                    )}


                    {/* ====================================
                        TEXT CONTENT CONFIGURATION
                        ==================================== */}

                    {isText && (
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
                                    <TextFieldsRounded
                                        sx={{
                                            color: primaryColor,
                                        }}
                                    />

                                    <Typography
                                        variant="subtitle2"
                                        fontWeight={800}
                                    >
                                        Annotation text
                                    </Typography>
                                </Stack>

                                <TextField
                                    label="Label content"
                                    variant="outlined"
                                    size="small"
                                    fullWidth
                                    required
                                    multiline
                                    minRows={2}
                                    maxRows={4}
                                    disabled={controlsDisabled}
                                    error={
                                        !!errors.textCotent
                                    }
                                    helperText={
                                        errors.textCotent
                                            ?.message ??
                                        `${(
                                            values.textCotent ??
                                            ""
                                        ).length}/${MAX_TEXT_LENGTH} characters`
                                    }
                                    slotProps={{
                                        ...textFieldSlotProps,
                                        htmlInput: {
                                            maxLength:
                                                MAX_TEXT_LENGTH,
                                        },
                                    }}
                                    {...register("textCotent")}
                                />

                                <TextField
                                    label="Font size (px)"
                                    type="number"
                                    size="small"
                                    fullWidth
                                    required
                                    disabled={controlsDisabled}
                                    error={
                                        !!errors.fontSize
                                    }
                                    helperText={
                                        errors.fontSize
                                            ?.message ??
                                        "Set the warehouse label size."
                                    }
                                    slotProps={{
                                        htmlInput: {
                                            min: MIN_FONT_SIZE,
                                            max: MAX_FONT_SIZE,
                                            step: 1,
                                        },
                                    }}
                                    {...register("fontSize", {
                                        valueAsNumber: true,
                                    })}
                                />

                                <Stack
                                    direction="row"
                                    flexWrap="wrap"
                                    gap={0.75}
                                >
                                    {[12, 16, 20, 24, 32, 48, 64].map(
                                        (size) => (
                                            <Button
                                                key={size}
                                                size="small"
                                                disabled={
                                                    controlsDisabled
                                                }
                                                variant={
                                                    values.fontSize ===
                                                    size
                                                        ? "contained"
                                                        : "outlined"
                                                }
                                                onClick={() => {
                                                    setValue(
                                                        "fontSize",
                                                        size,
                                                        updateOptions
                                                    );
                                                }}
                                                sx={{
                                                    textTransform:
                                                        "none",
                                                    minWidth: 48,
                                                }}
                                            >
                                                {size}px
                                            </Button>
                                        )
                                    )}
                                </Stack>
                            </Stack>
                        </Paper>
                    )}


                    {/* ====================================
                        DIMENSION CONFIGURATION
                        ==================================== */}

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
                                Annotation dimensions
                            </Typography>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Configure the annotation size
                                in warehouse map pixels.
                            </Typography>

                            <Box
                                sx={{
                                    display: "grid",
                                    gridTemplateColumns:
                                        "repeat(2, minmax(0, 1fr))",
                                    gap: 1.5,
                                }}
                            >
                                <TextField
                                    label="Width (px)"
                                    type="number"
                                    size="small"
                                    fullWidth
                                    required
                                    disabled={controlsDisabled}
                                    error={!!errors.width}
                                    helperText={
                                        errors.width?.message
                                    }
                                    slotProps={{
                                        htmlInput: {
                                            min: MIN_DIMENSION,
                                            max: MAX_DIMENSION,
                                            step: 1,
                                        },
                                    }}
                                    {...register("width", {
                                        valueAsNumber: true,
                                    })}
                                />

                                <TextField
                                    label="Height (px)"
                                    type="number"
                                    size="small"
                                    fullWidth
                                    required
                                    disabled={controlsDisabled}
                                    error={!!errors.height}
                                    helperText={
                                        errors.height?.message
                                    }
                                    slotProps={{
                                        htmlInput: {
                                            min: MIN_DIMENSION,
                                            max: MAX_DIMENSION,
                                            step: 1,
                                        },
                                    }}
                                    {...register("height", {
                                        valueAsNumber: true,
                                    })}
                                />
                            </Box>

                            <Typography
                                variant="caption"
                                fontWeight={700}
                                color="text.secondary"
                            >
                                Quick dimensions
                            </Typography>

                            <Stack
                                direction="row"
                                flexWrap="wrap"
                                gap={0.75}
                            >
                                {[
                                    [100, 100],
                                    [200, 100],
                                    [200, 200],
                                    [300, 200],
                                    [400, 300],
                                    [500, 500],
                                ].map(([width, height]) => (
                                    <Button
                                        key={`${width}-${height}`}
                                        size="small"
                                        variant={
                                            values.width === width &&
                                            values.height === height
                                                ? "contained"
                                                : "outlined"
                                        }
                                        disabled={
                                            controlsDisabled
                                        }
                                        onClick={() => {
                                            setValue(
                                                "width",
                                                width,
                                                updateOptions
                                            );

                                            setValue(
                                                "height",
                                                height,
                                                updateOptions
                                            );
                                        }}
                                        sx={{
                                            textTransform: "none",
                                        }}
                                    >
                                        {width} × {height}
                                    </Button>
                                ))}
                            </Stack>
                        </Stack>
                    </Paper>


                    {/* ====================================
                        COLOR CONFIGURATION
                        ==================================== */}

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
                                        Annotation appearance
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Customize warehouse
                                        map colors
                                    </Typography>
                                </Box>
                            </Stack>

                            {isText ? (
                                <Controller
                                    name="textColor"
                                    control={control}
                                    render={({
                                        field,
                                        fieldState,
                                    }) => (
                                        <MuiColorInput
                                            format="hex"
                                            size="small"
                                            fullWidth
                                            label="Text color"
                                            value={field.value}
                                            disabled={
                                                controlsDisabled
                                            }
                                            error={
                                                !!fieldState.error
                                            }
                                            helperText={
                                                fieldState.error
                                                    ?.message
                                            }
                                            onChange={
                                                field.onChange
                                            }
                                        />
                                    )}
                                />
                            ) : (
                                <Controller
                                    name="backgroundColor"
                                    control={control}
                                    render={({
                                        field,
                                        fieldState,
                                    }) => (
                                        <MuiColorInput
                                            format="hex"
                                            size="small"
                                            fullWidth
                                            label="Zone background"
                                            value={field.value}
                                            disabled={
                                                controlsDisabled
                                            }
                                            error={
                                                !!fieldState.error
                                            }
                                            helperText={
                                                fieldState.error
                                                    ?.message
                                            }
                                            onChange={
                                                field.onChange
                                            }
                                        />
                                    )}
                                />
                            )}

                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1.5}
                            >
                                <Box
                                    sx={{
                                        width: 44,
                                        height: 44,
                                        flexShrink: 0,
                                        borderRadius: 1.5,
                                        border: "1px solid",
                                        borderColor: "divider",
                                        bgcolor: isText
                                            ? values.textColor
                                            : values.backgroundColor,
                                    }}
                                />

                                <Box>
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Selected color
                                    </Typography>

                                    <Typography
                                        variant="body2"
                                        fontWeight={800}
                                    >
                                        {isText
                                            ? values.textColor
                                            : values.backgroundColor}
                                    </Typography>
                                </Box>
                            </Stack>
                        </Stack>
                    </Paper>


                    {/* ====================================
                        LIVE MAP PREVIEW
                        ==================================== */}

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
                            >
                                <Typography
                                    variant="subtitle2"
                                    fontWeight={800}
                                >
                                    Live annotation preview
                                </Typography>

                                <Chip
                                    size="small"
                                    label="Preview"
                                    color="primary"
                                    variant="outlined"
                                />
                            </Stack>

                            <AnnotationPreview
                                typeCode={typeCode}
                                areaCode={
                                    values.areaCode ?? ""
                                }
                                content={
                                    values.textCotent ?? ""
                                }
                                width={
                                    values.width ??
                                    DEFAULT_WIDTH
                                }
                                height={
                                    values.height ??
                                    DEFAULT_HEIGHT
                                }
                                fontSize={
                                    values.fontSize ?? 20
                                }
                                backgroundColor={
                                    values.backgroundColor ??
                                    DEFAULT_BACKGROUND
                                }
                                textColor={
                                    values.textColor ??
                                    DEFAULT_TEXT_COLOR
                                }
                            />

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                The preview is scaled to fit
                                this panel. The actual annotation
                                uses the configured dimensions.
                            </Typography>
                        </Stack>
                    </Paper>


                    {/* ====================================
                        ANNOTATION SUMMARY
                        ==================================== */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 2,
                            borderRadius: 2.5,
                        }}
                    >
                        <Stack spacing={1.25}>
                            <Typography
                                variant="subtitle2"
                                fontWeight={800}
                            >
                                Annotation summary
                            </Typography>

                            {[
                                {
                                    label: "Type",
                                    value:
                                        getAnnotationTypeName(
                                            typeCode
                                        ),
                                },
                                {
                                    label: "Template",
                                    value:
                                        activeTemplate?.name ??
                                        "Custom annotation",
                                },
                                {
                                    label: "Map position",
                                    value: coordinatesValid
                                        ? `${Math.round(x)}, ${Math.round(y)}`
                                        : "Invalid coordinates",
                                },
                                {
                                    label: "Dimensions",
                                    value: `${
                                        getSafeNumber(
                                            values.width,
                                            100
                                        )
                                    } × ${
                                        getSafeNumber(
                                            values.height,
                                            100
                                        )
                                    }px`,
                                },
                                {
                                    label: isText
                                        ? "Font size"
                                        : "Area assignment",
                                    value: isText
                                        ? `${values.fontSize ?? 20}px`
                                        : isArea
                                            ? values.areaCode ||
                                                "Not selected"
                                            : "Visual zone only",
                                },
                            ].map((item) => (
                                <Stack
                                    key={item.label}
                                    direction="row"
                                    justifyContent="space-between"
                                    alignItems="center"
                                    spacing={2}
                                >
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {item.label}
                                    </Typography>

                                    <Typography
                                        variant="body2"
                                        fontWeight={700}
                                        textAlign="right"
                                        sx={{
                                            overflowWrap:
                                                "anywhere",
                                        }}
                                    >
                                        {item.value}
                                    </Typography>
                                </Stack>
                            ))}

                            <Divider />

                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                            >
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Validation status
                                </Typography>

                                <Chip
                                    size="small"
                                    color={
                                        created ||
                                        (
                                            isValid &&
                                            coordinatesValid
                                        )
                                            ? "success"
                                            : "warning"
                                    }
                                    label={
                                        created
                                            ? "Created"
                                            : submitting
                                                ? "Creating..."
                                                : isValid &&
                                                  coordinatesValid
                                                    ? "Ready"
                                                    : "Review required"
                                    }
                                />
                            </Stack>
                        </Stack>
                    </Paper>


                    {/* ====================================
                        VALIDATION AND GUIDANCE
                        ==================================== */}

                    {!coordinatesValid && (
                        <Alert severity="error">
                            The selected map coordinates
                            are invalid. Close this dialog
                            and select a valid map position.
                        </Alert>
                    )}

                    {errors.root?.message && (
                        <Alert severity="error">
                            {errors.root.message}
                        </Alert>
                    )}

                    {(
                        selectedTemplate === "restricted" ||
                        selectedTemplate === "safety-label" ||
                        selectedTemplate === "agv-route"
                    ) && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                        >
                            These annotations provide visual
                            guidance only. They do not enforce
                            warehouse safety restrictions,
                            access controls or AGV routing rules.
                        </Alert>
                    )}

                    {created ? (
                        <Alert
                            severity="success"
                            variant="outlined"
                        >
                            Annotation successfully added.
                            Save the warehouse layout to
                            retain your changes.
                        </Alert>
                    ) : (
                        <Alert
                            severity="info"
                            variant="outlined"
                        >
                            Create the annotation, then use
                            Save Layout in the Warehouse
                            Design Studio to retain it.
                        </Alert>
                    )}


                    {/* ====================================
                        RESET ACTION

                        The parent AddAnnotationDialog
                        owns the final create button.
                        ==================================== */}

                    <Button
                        fullWidth
                        variant="outlined"
                        color="inherit"
                        startIcon={<RestartAltRounded />}
                        disabled={controlsDisabled}
                        onClick={handleReset}
                        sx={{
                            textTransform: "none",
                            borderRadius: 2,
                            py: 1,
                        }}
                    >
                        Reset annotation configuration
                    </Button>

                </Stack>
            </Box>
        </FormProvider>
    );
}