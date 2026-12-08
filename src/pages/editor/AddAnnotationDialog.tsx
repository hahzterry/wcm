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
    AddLocationAltRounded,
    AddRounded,
    WarehouseRounded,
    WarningAmberRounded,
    LocalShippingRounded,
    Inventory2Rounded,
    FactCheckRounded,
    SignpostRounded,
    LocationOnRounded,
    CheckCircleOutlineRounded,
    CloseRounded,
    InfoOutlined,
    GridViewRounded,
} from "@mui/icons-material";

import {
    useCallback,
    useId,
    useRef,
    useState,
} from "react";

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

import { dialogSlotProps } from "../../components/props";
import { AddAnnotationForm } from "./AddAnnotationForm";


/* =========================================================
   WCM INTELLIGENCE
   MAP ANNOTATION STUDIO

   - English interface
   - Warehouse annotation guidance
   - Coordinate validation
   - Visual placement preview
   - Safe submission workflow
   - Duplicate submission prevention
   - Dark mode support
   ========================================================= */

interface Payload extends OpenDialogOptions<void> {
    x: number;
    y: number;
}

type Props = DialogProps<Payload, void>;

interface AnnotationFormHandle {
    submit: () => Promise<boolean>;
}


/* =========================================================
   ANNOTATION APPLICATION GUIDANCE
   ========================================================= */

const ANNOTATION_APPLICATIONS = [
    {
        title: "Storage zones",
        description: "Identify storage areas and rack groups.",
        icon: WarehouseRounded,
        color: "#2563EB",
        darkColor: "#60A5FA",
    },
    {
        title: "Safety hazards",
        description: "Highlight restricted or hazardous areas.",
        icon: WarningAmberRounded,
        color: "#DC2626",
        darkColor: "#F87171",
    },
    {
        title: "Staging areas",
        description: "Identify receiving and shipping staging.",
        icon: LocalShippingRounded,
        color: "#EA580C",
        darkColor: "#FB923C",
    },
    {
        title: "Picking areas",
        description: "Identify picking and fulfillment zones.",
        icon: Inventory2Rounded,
        color: "#059669",
        darkColor: "#34D399",
    },
    {
        title: "Quality control",
        description: "Identify inspection and review areas.",
        icon: FactCheckRounded,
        color: "#DB2777",
        darkColor: "#F472B6",
    },
    {
        title: "Navigation labels",
        description: "Identify aisles, entrances and landmarks.",
        icon: SignpostRounded,
        color: "#0891B2",
        darkColor: "#67E8F9",
    },
] as const;


/* =========================================================
   COORDINATE UTILITIES
   ========================================================= */

function isValidCoordinate(value: number): boolean {
    return Number.isFinite(value) && value >= 0;
}

function formatCoordinate(value: number): string {
    if (!isValidCoordinate(value)) {
        return "Invalid";
    }

    return new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 2,
    }).format(value);
}


/* =========================================================
   SCHEMATIC PLACEMENT PREVIEW

   This is a visual reference, not a rendering of the
   actual warehouse layout.
   ========================================================= */

function AnnotationPlacementPreview({
    x,
    y,
}: {
    x: number;
    y: number;
}) {
    const theme = useTheme();

    const darkMode = theme.palette.mode === "dark";

    const colors = {
        background: darkMode ? "#0B1220" : "#F8FAFC",
        grid: darkMode ? "#263449" : "#E2E8F0",
        rack: darkMode ? "#1E3A8A" : "#DBEAFE",
        rackBorder: darkMode ? "#3B82F6" : "#93C5FD",
        annotation: darkMode ? "#C4B5FD" : "#7C3AED",
        annotationFill: darkMode ? "#4C1D95" : "#EDE9FE",
        text: darkMode ? "#CBD5E1" : "#475569",
    };

    const valid =
        isValidCoordinate(x) &&
        isValidCoordinate(y);

    return (
        <Paper
            variant="outlined"
            elevation={0}
            sx={{
                p: 2,
                borderRadius: 2.5,
                overflow: "hidden",
            }}
        >
            <Stack spacing={1.5}>
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                >
                    <LocationOnRounded color="primary" />

                    <Box sx={{ flex: 1 }}>
                        <Typography
                            variant="subtitle2"
                            fontWeight={800}
                        >
                            Annotation placement
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Selected warehouse map coordinates
                        </Typography>
                    </Box>

                    <Chip
                        size="small"
                        label={valid ? "Valid origin" : "Invalid origin"}
                        color={valid ? "success" : "error"}
                        variant="outlined"
                    />
                </Stack>

                <Box
                    sx={{
                        border: "1px solid",
                        borderColor: "divider",
                        borderRadius: 2,
                        overflow: "hidden",
                        bgcolor: colors.background,
                    }}
                >
                    <svg
                        viewBox="0 0 340 150"
                        width="100%"
                        role="img"
                        aria-label="Schematic warehouse annotation placement"
                        style={{ display: "block" }}
                    >
                        <rect
                            width="340"
                            height="150"
                            fill={colors.background}
                        />

                        {/* Warehouse grid */}

                        {Array.from(
                            { length: 18 },
                            (_, index) => (
                                <line
                                    key={`vertical-${index}`}
                                    x1={index * 20}
                                    y1={0}
                                    x2={index * 20}
                                    y2={150}
                                    stroke={colors.grid}
                                    strokeWidth={1}
                                />
                            )
                        )}

                        {Array.from(
                            { length: 9 },
                            (_, index) => (
                                <line
                                    key={`horizontal-${index}`}
                                    x1={0}
                                    y1={index * 20}
                                    x2={340}
                                    y2={index * 20}
                                    stroke={colors.grid}
                                    strokeWidth={1}
                                />
                            )
                        )}

                        {/* Illustrative warehouse racks */}

                        {Array.from(
                            { length: 4 },
                            (_, column) =>
                                Array.from(
                                    { length: 3 },
                                    (_, row) => (
                                        <rect
                                            key={`${column}-${row}`}
                                            x={15 + column * 42}
                                            y={15 + row * 40}
                                            width={30}
                                            height={28}
                                            rx={3}
                                            fill={colors.rack}
                                            stroke={colors.rackBorder}
                                        />
                                    )
                                )
                        )}

                        {/* Illustrative annotation area */}

                        <rect
                            x={205}
                            y={25}
                            width={110}
                            height={90}
                            rx={6}
                            fill={colors.annotationFill}
                            fillOpacity={0.7}
                            stroke={colors.annotation}
                            strokeWidth={2}
                            strokeDasharray="6 4"
                        />

                        <line
                            x1={260}
                            y1={38}
                            x2={260}
                            y2={102}
                            stroke={colors.annotation}
                            strokeDasharray="4 3"
                        />

                        <line
                            x1={222}
                            y1={70}
                            x2={298}
                            y2={70}
                            stroke={colors.annotation}
                            strokeDasharray="4 3"
                        />

                        <circle
                            cx={260}
                            cy={70}
                            r={8}
                            fill={colors.annotation}
                            stroke={colors.background}
                            strokeWidth={3}
                        />

                        <text
                            x={260}
                            y={135}
                            textAnchor="middle"
                            fontSize={10}
                            fill={colors.text}
                        >
                            Annotation origin
                        </text>
                    </svg>
                </Box>

                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns:
                            "repeat(2, minmax(0, 1fr))",
                        gap: 1.25,
                    }}
                >
                    {[
                        { label: "X coordinate", value: x },
                        { label: "Y coordinate", value: y },
                    ].map((coordinate) => (
                        <Paper
                            key={coordinate.label}
                            variant="outlined"
                            elevation={0}
                            sx={{
                                p: 1.5,
                                borderRadius: 2,
                                bgcolor: alpha(
                                    colors.annotation,
                                    0.045
                                ),
                            }}
                        >
                            <Typography
                                variant="caption"
                                color="text.secondary"
                                fontWeight={700}
                            >
                                {coordinate.label}
                            </Typography>

                            <Typography
                                variant="h5"
                                fontWeight={800}
                                color={
                                    isValidCoordinate(
                                        coordinate.value
                                    )
                                        ? colors.annotation
                                        : "error.main"
                                }
                                sx={{
                                    fontVariantNumeric:
                                        "tabular-nums",
                                    overflowWrap: "anywhere",
                                }}
                            >
                                {formatCoordinate(
                                    coordinate.value
                                )}
                            </Typography>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Map coordinate units
                            </Typography>
                        </Paper>
                    ))}
                </Box>

                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    Schematic preview only. The actual annotation
                    position is determined by the selected map
                    coordinates.
                </Typography>
            </Stack>
        </Paper>
    );
}


/* =========================================================
   ANNOTATION APPLICATIONS

   These cards provide guidance. They do not modify the
   underlying annotation form or create new annotation types.
   ========================================================= */

function AnnotationApplications() {
    const theme = useTheme();

    const darkMode = theme.palette.mode === "dark";

    return (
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
                    <GridViewRounded color="primary" />

                    <Box>
                        <Typography
                            variant="subtitle2"
                            fontWeight={800}
                        >
                            Annotation applications
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Recommended warehouse use cases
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
                    {ANNOTATION_APPLICATIONS.map(
                        (application) => {
                            const Icon = application.icon;

                            const color = darkMode
                                ? application.darkColor
                                : application.color;

                            return (
                                <Paper
                                    key={application.title}
                                    variant="outlined"
                                    elevation={0}
                                    sx={{
                                        p: 1.25,
                                        borderRadius: 2,
                                        borderColor: alpha(
                                            color,
                                            0.2
                                        ),
                                        bgcolor: alpha(
                                            color,
                                            0.035
                                        ),
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="flex-start"
                                        spacing={1}
                                    >
                                        <Box
                                            sx={{
                                                width: 34,
                                                height: 34,
                                                display: "grid",
                                                placeItems: "center",
                                                flexShrink: 0,
                                                borderRadius: 1.5,
                                                color,
                                                bgcolor: alpha(
                                                    color,
                                                    0.1
                                                ),
                                            }}
                                        >
                                            <Icon fontSize="small" />
                                        </Box>

                                        <Box sx={{ minWidth: 0 }}>
                                            <Typography
                                                variant="body2"
                                                fontWeight={750}
                                            >
                                                {application.title}
                                            </Typography>

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                {
                                                    application
                                                        .description
                                                }
                                            </Typography>
                                        </Box>
                                    </Stack>
                                </Paper>
                            );
                        }
                    )}
                </Box>

                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    These examples are guidance for designing
                    annotations. Available annotation properties
                    are controlled by the configuration form.
                </Typography>
            </Stack>
        </Paper>
    );
}


/* =========================================================
   DIALOG LIFECYCLE

   Reset local state when the dialog closes or the selected
   annotation origin changes.
   ========================================================= */

export function AddAnnotationDialog(props: Props) {
    if (!props.open) {
        return null;
    }

    const scopeKey = JSON.stringify([
        props.payload.x,
        props.payload.y,
    ]);

    return (
        <AddAnnotationDialogContent
            key={scopeKey}
            {...props}
        />
    );
}


/* =========================================================
   MAIN ANNOTATION STUDIO
   ========================================================= */

function AddAnnotationDialogContent(props: Props) {
    const { open, payload, onClose } = props;

    const theme = useTheme();
    const titleId = useId();

    const darkMode = theme.palette.mode === "dark";

    const formRef = useRef<AnnotationFormHandle | null>(
        null
    );

    const submissionLock = useRef(false);
    const createdRef = useRef(false);

    const [submitting, setSubmitting] = useState(false);
    const [created, setCreated] = useState(false);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);

    const coordinatesValid =
        isValidCoordinate(payload.x) &&
        isValidCoordinate(payload.y);

    const colors = {
        primary: darkMode ? "#60A5FA" : "#2563EB",
        annotation: darkMode ? "#C4B5FD" : "#7C3AED",
        success: darkMode ? "#34D399" : "#059669",
        warning: darkMode ? "#FBBF24" : "#B45309",
        background: darkMode ? "#0B1220" : "#F8FAFC",
    };


    /* =====================================================
       SAFE DIALOG CLOSE

       Preserve the asynchronous DialogCloseButton contract.
       ===================================================== */

    const handleClose = useCallback(
        async (): Promise<void> => {
            if (submissionLock.current) {
                return;
            }

            try {
                await onClose();
            } catch (error) {
                console.error(
                    "[WCM Intelligence] Annotation dialog close failed.",
                    error
                );

                enqueueSnackbar(
                    "Unable to close the annotation dialog.",
                    { variant: "error" }
                );
            }
        },
        [onClose]
    );


    /* =====================================================
       SAFE ANNOTATION SUBMISSION

       Prevent duplicate submissions and distinguish a
       successful form submission from a dialog close failure.
       ===================================================== */

    const handleSubmit = useCallback(
        async (): Promise<void> => {
            if (
                submissionLock.current ||
                createdRef.current
            ) {
                return;
            }

            if (!coordinatesValid) {
                setErrorMessage(
                    "The selected map coordinates are invalid. Close this dialog and select another annotation position."
                );

                return;
            }

            if (!formRef.current) {
                setErrorMessage(
                    "The annotation configuration form is not ready."
                );

                return;
            }

            submissionLock.current = true;

            setSubmitting(true);
            setErrorMessage(null);

            try {
                const success =
                    await formRef.current.submit();

                if (!success) {
                    setErrorMessage(
                        "Annotation creation was not confirmed. Review the configuration fields and validation messages."
                    );

                    return;
                }

                createdRef.current = true;
                setCreated(true);

                enqueueSnackbar(
                    "Annotation accepted by the map editor.",
                    { variant: "success" }
                );

                await onClose();

            } catch (error) {
                console.error(
                    "[WCM Intelligence] Annotation creation failed.",
                    error
                );

                if (createdRef.current) {
                    setErrorMessage(
                        "The annotation form reported success, but the dialog could not close. Use Close to exit without creating another annotation."
                    );
                } else {
                    setErrorMessage(
                        "Annotation creation could not be confirmed. Check the warehouse map before submitting again."
                    );

                    enqueueSnackbar(
                        "Annotation creation could not be confirmed.",
                        { variant: "error" }
                    );
                }

            } finally {
                submissionLock.current = false;
                setSubmitting(false);
            }
        },
        [coordinatesValid, onClose]
    );


    /* =====================================================
       MAIN DIALOG
       ===================================================== */

    return (
        <Dialog
            maxWidth="sm"
            fullWidth
            open={open}
            PaperComponent={DraggableDialogPaperComponent}
            hideBackdrop
            disableEscapeKeyDown
            disableEnforceFocus
            slotProps={dialogSlotProps}
            aria-labelledby={titleId}
            onKeyDown={(event) => {
                if (
                    (event.ctrlKey || event.metaKey) &&
                    event.key === "Enter" &&
                    !event.repeat &&
                    !event.defaultPrevented
                ) {
                    event.preventDefault();

                    if (
                        !submitting &&
                        !created &&
                        coordinatesValid
                    ) {
                        void handleSubmit();
                    }
                }
            }}
        >

            {/* ANNOTATION STUDIO HEADER */}

            <DialogTitle
                id={titleId}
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
                        ${alpha(colors.annotation, 0.12)},
                        ${alpha(colors.primary, 0.035)}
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
                            color: colors.annotation,
                            bgcolor: alpha(
                                colors.annotation,
                                0.12
                            ),
                        }}
                    >
                        <AddLocationAltRounded
                            sx={{ fontSize: 30 }}
                        />
                    </Box>

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                            variant="overline"
                            color={colors.annotation}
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
                            Map Annotation Studio
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Add visual intelligence to your
                            warehouse layout.
                        </Typography>
                    </Box>
                </Stack>
            </DialogTitle>

            <DialogCloseButton close={handleClose} />


            {/* DIALOG CONTENT */}

            <DialogContent
                sx={{
                    p: 2.5,
                    bgcolor: colors.background,
                }}
            >
                <Stack spacing={2}>

                    {/* WORKSPACE STATUS */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 1.5,
                            borderRadius: 2,
                            bgcolor: alpha(
                                colors.annotation,
                                0.045
                            ),
                            borderColor: alpha(
                                colors.annotation,
                                0.2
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
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1}
                            >
                                <WarehouseRounded
                                    sx={{
                                        color: colors.annotation,
                                    }}
                                />

                                <Box>
                                    <Typography
                                        variant="body2"
                                        fontWeight={750}
                                    >
                                        Warehouse Design Studio
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Map annotation workspace
                                    </Typography>
                                </Box>
                            </Stack>

                            <Chip
                                size="small"
                                label="Creation mode"
                                sx={{
                                    color: colors.annotation,
                                    bgcolor: alpha(
                                        colors.annotation,
                                        0.1
                                    ),
                                    fontWeight: 750,
                                }}
                            />
                        </Stack>
                    </Paper>


                    {/* MAP PLACEMENT */}

                    <AnnotationPlacementPreview
                        x={payload.x}
                        y={payload.y}
                    />


                    {/* COORDINATE VALIDATION */}

                    {!coordinatesValid && (
                        <Alert
                            severity="error"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            The annotation origin must contain
                            finite, nonnegative map coordinates.
                            Select another position on the
                            warehouse map.
                        </Alert>
                    )}


                    {/* EXISTING ANNOTATION FORM */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 2,
                            borderRadius: 2.5,
                            borderColor: alpha(
                                colors.annotation,
                                0.22
                            ),
                        }}
                    >
                        <Stack spacing={1.75}>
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
                                        color: colors.annotation,
                                        bgcolor: alpha(
                                            colors.annotation,
                                            0.1
                                        ),
                                    }}
                                >
                                    <AddRounded />
                                </Box>

                                <Box>
                                    <Typography
                                        variant="subtitle2"
                                        fontWeight={800}
                                    >
                                        Annotation configuration
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Define the properties of
                                        your warehouse annotation.
                                    </Typography>
                                </Box>
                            </Stack>

                            <Divider />

                            {coordinatesValid ? (
                                <Box
                                    component="fieldset"
                                    disabled={
                                        submitting ||
                                        created
                                    }
                                    sx={{
                                        border: 0,
                                        p: 0,
                                        m: 0,
                                        minWidth: 0,
                                    }}
                                >
                                    <AddAnnotationForm
                                        ref={formRef}
                                        x={payload.x}
                                        y={payload.y}
                                    />
                                </Box>
                            ) : (
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    Annotation configuration is
                                    unavailable until a valid
                                    map position is selected.
                                </Typography>
                            )}
                        </Stack>
                    </Paper>


                    {/* RECOMMENDED APPLICATIONS */}

                    <AnnotationApplications />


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
                            Warehouse map design guidance
                        </Typography>

                        <Typography
                            variant="caption"
                            component="div"
                        >
                            Use concise labels, consistent colors
                            and clearly defined operational areas.
                            Avoid covering important rack identifiers
                            or storage location information.
                        </Typography>
                    </Alert>

                    <Alert
                        severity="warning"
                        variant="outlined"
                        sx={{ borderRadius: 2 }}
                    >
                        Annotations provide visual guidance.
                        They do not automatically create WMS
                        restrictions, safety controls or
                        transportation routing rules.
                    </Alert>


                    {/* SUBMISSION ERROR */}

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


                    {/* SUBMISSION PROGRESS */}

                    {submitting && (
                        <Paper
                            variant="outlined"
                            elevation={0}
                            role="status"
                            sx={{
                                p: 1.75,
                                borderRadius: 2,
                                bgcolor: alpha(
                                    colors.primary,
                                    0.045
                                ),
                            }}
                        >
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1.5}
                            >
                                <CircularProgress size={24} />

                                <Box>
                                    <Typography
                                        variant="body2"
                                        fontWeight={750}
                                    >
                                        Creating annotation
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Waiting for the annotation
                                        form submission.
                                    </Typography>
                                </Box>
                            </Stack>
                        </Paper>
                    )}


                    {/* CREATION SUCCESS */}

                    {created && (
                        <Alert
                            severity="success"
                            variant="outlined"
                        >
                            The annotation form reported success.
                            No additional submission is required.
                        </Alert>
                    )}


                    {/* READINESS STATUS */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 1.5,
                            borderRadius: 2,
                        }}
                    >
                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1}
                        >
                            {coordinatesValid ? (
                                <CheckCircleOutlineRounded
                                    sx={{
                                        color: colors.success,
                                    }}
                                />
                            ) : (
                                <WarningAmberRounded
                                    sx={{
                                        color: colors.warning,
                                    }}
                                />
                            )}

                            <Box>
                                <Typography
                                    variant="body2"
                                    fontWeight={750}
                                >
                                    {created
                                        ? "Annotation accepted"
                                        : coordinatesValid
                                            ? "Map origin validated"
                                            : "Invalid map origin"}
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {created
                                        ? "Review the annotation in the warehouse editor."
                                        : coordinatesValid
                                            ? "Complete the annotation configuration before submitting."
                                            : "Select a valid warehouse map position."}
                                </Typography>
                            </Box>
                        </Stack>
                    </Paper>

                </Stack>
            </DialogContent>


            {/* DIALOG ACTIONS */}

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
                    <Box>
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            display="block"
                        >
                            X: {formatCoordinate(payload.x)}
                            {" | "}
                            Y: {formatCoordinate(payload.y)}
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Ctrl / Cmd + Enter to add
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
                            disabled={submitting}
                            startIcon={<CloseRounded />}
                            onClick={() => {
                                void handleClose();
                            }}
                            sx={{
                                textTransform: "none",
                                borderRadius: 2,
                            }}
                        >
                            {created ? "Close" : "Cancel"}
                        </Button>

                        <Button
                            variant="contained"
                            color="primary"
                            disabled={
                                submitting ||
                                created ||
                                !coordinatesValid
                            }
                            startIcon={
                                submitting ? (
                                    <CircularProgress
                                        size={17}
                                        color="inherit"
                                    />
                                ) : created ? (
                                    <CheckCircleOutlineRounded />
                                ) : (
                                    <AddRounded />
                                )
                            }
                            onClick={() => {
                                void handleSubmit();
                            }}
                            sx={{
                                textTransform: "none",
                                borderRadius: 2,
                                fontWeight: 750,
                                px: 2,
                            }}
                        >
                            {submitting
                                ? "Adding..."
                                : created
                                    ? "Added"
                                    : "Add annotation"}
                        </Button>
                    </Stack>
                </Stack>
            </DialogActions>
        </Dialog>
    );
}