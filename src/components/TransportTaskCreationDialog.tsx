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
    LocalShippingRounded,
    Inventory2Rounded,
    LocationOnRounded,
    ArrowForwardRounded,
    AddTaskRounded,
    CloseRounded,
    InfoOutlined,
    ShieldRounded,
    KeyboardRounded,
    RouteRounded,
} from "@mui/icons-material";

import {
    useCallback,
    useRef,
    useState,
} from "react";

import { enqueueSnackbar } from "notistack";

import type {
    DialogProps,
    OpenDialogOptions,
} from "../types/dialog";

import {
    DraggableDialogPaperComponent,
} from "./DraggableDialogPaperComponent";

import { dialogSlotProps } from "./props";

import {
    TransportTaskCreationForm,
} from "./TransportTaskCreationForm";

import {
    DialogCloseButton,
} from "./DialogCloseButton";


/* =========================================================
   WCM INTELLIGENCE
   TRANSPORT DISPATCH STUDIO

   Warehouse movement creation
   Rack transportation
   Destination assignment
   Submission protection
   Operational visibility
   ========================================================= */


/* =========================================================
   1. COMPONENT TYPES
   ========================================================= */

interface Payload extends OpenDialogOptions<void> {
    shelfCode?: string;
    toLocationCode?: string;
}

type Props = DialogProps<Payload, void>;

interface TransportFormHandle {
    submit: () => Promise<boolean>;
}

type MovementMode =
    | "configured"
    | "rack"
    | "destination"
    | "manual";


/* =========================================================
   2. MOVEMENT UTILITIES
   ========================================================= */

function normalizeCode(
    value: unknown
): string {
    if (
        value === null ||
        value === undefined
    ) {
        return "";
    }

    return String(value).trim();
}


function getMovementMode(
    shelfCode: string,
    destinationCode: string
): MovementMode {
    if (shelfCode && destinationCode) {
        return "configured";
    }

    if (shelfCode) {
        return "rack";
    }

    if (destinationCode) {
        return "destination";
    }

    return "manual";
}


function getMovementLabel(
    mode: MovementMode
): string {
    switch (mode) {
        case "configured":
            return "Preconfigured movement";

        case "rack":
            return "Rack relocation";

        case "destination":
            return "Destination assignment";

        default:
            return "Manual movement";
    }
}


function getMovementDescription(
    mode: MovementMode
): string {
    switch (mode) {
        case "configured":
            return (
                "A source rack and destination have been " +
                "provided. Review the movement details " +
                "before creating the task."
            );

        case "rack":
            return (
                "A source rack has been provided. " +
                "Select its destination in the transport form."
            );

        case "destination":
            return (
                "A destination location has been provided. " +
                "Select the rack that needs to be transported."
            );

        default:
            return (
                "Configure the source rack and destination " +
                "using the transport task form."
            );
    }
}


/* =========================================================
   3. DIALOG LIFECYCLE

   Reset local state when the dialog closes or when
   the supplied movement context changes.

   No synchronous state-reset effects are required.
   ========================================================= */

export function TransportTaskCreationDialog(
    props: Props
) {
    if (!props.open) {
        return null;
    }

    const scopeKey = JSON.stringify([
        props.payload.shelfCode ?? null,
        props.payload.toLocationCode ?? null,
    ]);

    return (
        <TransportTaskCreationDialogContent
            key={scopeKey}
            {...props}
        />
    );
}


/* =========================================================
   4. MAIN TRANSPORT DISPATCH COMPONENT
   ========================================================= */

function TransportTaskCreationDialogContent(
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

    const formRef =
        useRef<TransportFormHandle | null>(null);

    const submissionLock = useRef(false);

    const taskCreatedRef = useRef(false);

    const [submitting, setSubmitting] =
        useState(false);

    const [taskCreated, setTaskCreated] =
        useState(false);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);


    /* =====================================================
       5. MOVEMENT CONTEXT
       ===================================================== */

    const shelfCode = normalizeCode(
        payload.shelfCode
    );

    const destinationCode = normalizeCode(
        payload.toLocationCode
    );

    const movementMode = getMovementMode(
        shelfCode,
        destinationCode
    );

    const movementLabel = getMovementLabel(
        movementMode
    );

    const movementDescription =
        getMovementDescription(movementMode);


    /* =====================================================
       6. ENTERPRISE THEME
       ===================================================== */

    const colors = {
        background: darkMode
            ? "#0B1220"
            : "#F8FAFC",

        surface: darkMode
            ? "#111C30"
            : "#FFFFFF",

        border: darkMode
            ? "#334155"
            : "#E2E8F0",

        text: darkMode
            ? "#F8FAFC"
            : "#0F172A",

        muted: darkMode
            ? "#94A3B8"
            : "#64748B",

        primary: darkMode
            ? "#60A5FA"
            : "#2563EB",

        transport: darkMode
            ? "#C4B5FD"
            : "#7C3AED",

        success: darkMode
            ? "#34D399"
            : "#059669",

        warning: darkMode
            ? "#FBBF24"
            : "#B45309",
    };


    /* =====================================================
       7. SAFE DIALOG CLOSING

       DialogCloseButton requires Promise<void>.
       Preserve the existing asynchronous contract.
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
                    "[WCM Intelligence] Unable to close transport dialog.",
                    error
                );

                setErrorMessage(
                    "Unable to close the dialog. Please try again."
                );
            }
        },
        [onClose]
    );


    /* =====================================================
       8. TRANSPORT TASK SUBMISSION

       Preserve the existing form submission contract.

       submit() returns Promise<boolean>.

       The dialog closes only after the form reports
       a successful operation.
       ===================================================== */

    const handleSubmit = useCallback(
        async (): Promise<void> => {
            if (
                submissionLock.current ||
                taskCreatedRef.current
            ) {
                return;
            }

            const form = formRef.current;

            if (!form) {
                setErrorMessage(
                    "The transport form is not ready. Please try again."
                );

                return;
            }

            submissionLock.current = true;

            setSubmitting(true);

            setErrorMessage(null);

            try {
                const success = await form.submit();

                if (!success) {
                    setErrorMessage(
                        "The transport task was not created. " +
                        "Review the form fields and correct " +
                        "any validation errors."
                    );

                    return;
                }

                taskCreatedRef.current = true;

                setTaskCreated(true);

                enqueueSnackbar(
                    "Transport task created successfully.",
                    {
                        variant: "success",
                    }
                );

                await onClose();

            } catch (error) {
                console.error(
                    "[WCM Intelligence] Transport operation failed.",
                    error
                );

                const message =
                    taskCreatedRef.current
                        ? (
                            "The form reported that the task " +
                            "was created, but the dialog could " +
                            "not close. Close the dialog without " +
                            "submitting again."
                        )
                        : (
                            "Unable to create the transport task. " +
                            "Check the current task list before " +
                            "attempting another submission."
                        );

                setErrorMessage(message);

                enqueueSnackbar(message, {
                    variant: "error",
                });

            } finally {
                submissionLock.current = false;

                setSubmitting(false);
            }
        },
        [onClose]
    );


    /* =====================================================
       9. MAIN DIALOG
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
            aria-labelledby="transport-creation-title"

            onKeyDown={(event) => {
                const isSubmitShortcut =
                    (event.metaKey || event.ctrlKey) &&
                    event.key === "Enter";

                if (
                    !isSubmitShortcut ||
                    event.repeat ||
                    event.defaultPrevented
                ) {
                    return;
                }

                if (
                    event.target instanceof Element &&
                    event.target.closest('[role="dialog"]') !==
                        event.currentTarget.querySelector(
                            '[role="dialog"]'
                        )
                ) {
                    return;
                }

                event.preventDefault();

                void handleSubmit();
            }}
        >

            {/* =============================================
                10. TRANSPORT DISPATCH HEADER
               ============================================= */}

            <DialogTitle
                id="transport-creation-title"
                sx={{
                    cursor: "move",
                    pr: 6,
                    pb: 2.5,

                    borderBottom: "1px solid",
                    borderColor: "divider",

                    background: darkMode
                        ? (
                            "linear-gradient(" +
                            "135deg, #111C30, #312E81)"
                        )
                        : (
                            "linear-gradient(" +
                            "135deg, #FFFFFF, #F5F3FF)"
                        ),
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

                            color: colors.transport,

                            bgcolor: alpha(
                                colors.transport,
                                0.12
                            ),
                        }}
                    >
                        <LocalShippingRounded
                            sx={{
                                fontSize: 29,
                            }}
                        />
                    </Box>

                    <Box
                        sx={{
                            flex: 1,
                            minWidth: 0,
                        }}
                    >
                        <Typography
                            component="div"
                            variant="caption"
                            fontWeight={800}
                            color={colors.transport}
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
                            color={colors.text}
                            sx={{
                                lineHeight: 1.35,
                            }}
                        >
                            Create Transport Task
                        </Typography>

                        <Typography
                            component="div"
                            variant="caption"
                            color="text.secondary"
                        >
                            Transport Dispatch Studio
                        </Typography>
                    </Box>
                </Stack>
            </DialogTitle>

            {!submitting && (
                <DialogCloseButton
                    close={handleClose}
                />
            )}


            {/* =============================================
                11. DIALOG CONTENT
               ============================================= */}

            <DialogContent
                dividers
                aria-busy={submitting}
                sx={{
                    p: {
                        xs: 1.5,
                        sm: 2.5,
                    },

                    bgcolor: colors.background,
                }}
            >
                <Stack spacing={2.25}>

                    {/* =====================================
                        12. MOVEMENT TYPE
                       ===================================== */}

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
                            Movement configuration
                        </Typography>

                        <Chip
                            size="small"

                            icon={<RouteRounded />}

                            label={movementLabel}

                            sx={{
                                fontWeight: 750,

                                color: colors.transport,

                                bgcolor: alpha(
                                    colors.transport,
                                    0.1
                                ),

                                "& .MuiChip-icon": {
                                    color: "inherit",
                                    fontSize: 17,
                                },
                            }}
                        />
                    </Stack>


                    {/* =====================================
                        13. MOVEMENT VISUALIZATION
                       ===================================== */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: {
                                xs: 1.5,
                                sm: 2,
                            },

                            borderRadius: 3,

                            borderColor: colors.border,

                            bgcolor: colors.surface,
                        }}
                    >
                        <Stack spacing={2}>

                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1}
                            >
                                <RouteRounded
                                    sx={{
                                        color: colors.transport,
                                        fontSize: 22,
                                    }}
                                />

                                <Typography
                                    variant="subtitle2"
                                    fontWeight={800}
                                >
                                    Initial movement context
                                </Typography>
                            </Stack>

                            <Divider />

                            <Box
                                sx={{
                                    display: "grid",

                                    gridTemplateColumns: {
                                        xs: "1fr",
                                        sm: "minmax(0, 1fr) 36px minmax(0, 1fr)",
                                    },

                                    alignItems: "center",

                                    gap: 1,
                                }}
                            >

                                {/* SOURCE RACK */}

                                <Paper
                                    variant="outlined"
                                    elevation={0}
                                    sx={{
                                        p: 2,

                                        minWidth: 0,

                                        borderRadius: 2.5,

                                        borderColor: alpha(
                                            colors.primary,
                                            0.25
                                        ),

                                        bgcolor: alpha(
                                            colors.primary,
                                            0.055
                                        ),
                                    }}
                                >
                                    <Stack
                                        spacing={1}
                                        alignItems="center"
                                        textAlign="center"
                                    >
                                        <Box
                                            sx={{
                                                width: 44,
                                                height: 44,

                                                borderRadius: 2,

                                                display: "grid",
                                                placeItems: "center",

                                                color: colors.primary,

                                                bgcolor: alpha(
                                                    colors.primary,
                                                    0.12
                                                ),
                                            }}
                                        >
                                            <Inventory2Rounded
                                                sx={{
                                                    fontSize: 25,
                                                }}
                                            />
                                        </Box>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            fontWeight={700}
                                        >
                                            Source rack
                                        </Typography>

                                        <Typography
                                            variant="subtitle1"
                                            fontWeight={850}
                                            color={colors.primary}
                                            sx={{
                                                maxWidth: "100%",
                                                overflowWrap:
                                                    "anywhere",
                                            }}
                                        >
                                            {
                                                shelfCode ||
                                                "Select rack"
                                            }
                                        </Typography>

                                        <Chip
                                            size="small"

                                            label={
                                                shelfCode
                                                    ? "Preselected"
                                                    : "Selection required"
                                            }

                                            sx={{
                                                fontSize: 11,

                                                fontWeight: 700,

                                                color: shelfCode
                                                    ? colors.success
                                                    : colors.warning,

                                                bgcolor: alpha(
                                                    shelfCode
                                                        ? colors.success
                                                        : colors.warning,
                                                    0.1
                                                ),
                                            }}
                                        />
                                    </Stack>
                                </Paper>


                                {/* MOVEMENT DIRECTION */}

                                <Box
                                    sx={{
                                        display: "grid",
                                        placeItems: "center",

                                        color: colors.transport,
                                    }}
                                >
                                    <ArrowForwardRounded
                                        sx={{
                                            fontSize: 29,

                                            transform: {
                                                xs: "rotate(90deg)",
                                                sm: "none",
                                            },
                                        }}
                                    />
                                </Box>


                                {/* DESTINATION LOCATION */}

                                <Paper
                                    variant="outlined"
                                    elevation={0}
                                    sx={{
                                        p: 2,

                                        minWidth: 0,

                                        borderRadius: 2.5,

                                        borderColor: alpha(
                                            colors.transport,
                                            0.25
                                        ),

                                        bgcolor: alpha(
                                            colors.transport,
                                            0.055
                                        ),
                                    }}
                                >
                                    <Stack
                                        spacing={1}
                                        alignItems="center"
                                        textAlign="center"
                                    >
                                        <Box
                                            sx={{
                                                width: 44,
                                                height: 44,

                                                borderRadius: 2,

                                                display: "grid",
                                                placeItems: "center",

                                                color: colors.transport,

                                                bgcolor: alpha(
                                                    colors.transport,
                                                    0.12
                                                ),
                                            }}
                                        >
                                            <LocationOnRounded
                                                sx={{
                                                    fontSize: 26,
                                                }}
                                            />
                                        </Box>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            fontWeight={700}
                                        >
                                            Destination location
                                        </Typography>

                                        <Typography
                                            variant="subtitle1"
                                            fontWeight={850}
                                            color={colors.transport}
                                            sx={{
                                                maxWidth: "100%",
                                                overflowWrap:
                                                    "anywhere",
                                            }}
                                        >
                                            {
                                                destinationCode ||
                                                "Select location"
                                            }
                                        </Typography>

                                        <Chip
                                            size="small"

                                            label={
                                                destinationCode
                                                    ? "Preselected"
                                                    : "Selection required"
                                            }

                                            sx={{
                                                fontSize: 11,

                                                fontWeight: 700,

                                                color: destinationCode
                                                    ? colors.success
                                                    : colors.warning,

                                                bgcolor: alpha(
                                                    destinationCode
                                                        ? colors.success
                                                        : colors.warning,
                                                    0.1
                                                ),
                                            }}
                                        />
                                    </Stack>
                                </Paper>
                            </Box>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                This preview shows the initial
                                movement context. Confirm the
                                final rack and destination in
                                the transport form below.
                            </Typography>
                        </Stack>
                    </Paper>


                    {/* =====================================
                        14. MOVEMENT GUIDANCE
                       ===================================== */}

                    <Alert
                        severity="info"
                        variant="outlined"
                        icon={<InfoOutlined />}
                        sx={{
                            borderRadius: 2.5,

                            bgcolor: alpha(
                                colors.primary,
                                0.035
                            ),
                        }}
                    >
                        <Typography
                            variant="body2"
                            fontWeight={750}
                        >
                            {movementLabel}
                        </Typography>

                        <Typography variant="caption">
                            {movementDescription}
                        </Typography>
                    </Alert>


                    {/* =====================================
                        15. SUBMISSION ERROR
                       ===================================== */}

                    {errorMessage && (
                        <Alert
                            severity="error"
                            variant="outlined"

                            onClose={
                                submitting
                                    ? undefined
                                    : () => {
                                        setErrorMessage(null);
                                    }
                            }

                            sx={{
                                borderRadius: 2.5,
                            }}
                        >
                            {errorMessage}
                        </Alert>
                    )}


                    {/* =====================================
                        16. SUCCESS STATE
                       ===================================== */}

                    {taskCreated && (
                        <Alert
                            severity="success"
                            variant="outlined"
                            sx={{
                                borderRadius: 2.5,
                            }}
                        >
                            The transport form reported a
                            successful task creation.
                            Additional submissions are disabled.
                        </Alert>
                    )}


                    {/* =====================================
                        17. TRANSPORT TASK FORM

                        Preserve the original form props.
                        Business validation remains inside
                        TransportTaskCreationForm.
                       ===================================== */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: {
                                xs: 1.5,
                                sm: 2,
                            },

                            borderRadius: 2.5,

                            borderColor: colors.border,

                            bgcolor: colors.surface,
                        }}
                    >
                        <Stack spacing={2}>

                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1}
                            >
                                <LocalShippingRounded
                                    sx={{
                                        color: colors.transport,
                                        fontSize: 23,
                                    }}
                                />

                                <Box>
                                    <Typography
                                        variant="subtitle1"
                                        fontWeight={800}
                                    >
                                        Transport task information
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Configure the warehouse
                                        movement requirements.
                                    </Typography>
                                </Box>
                            </Stack>

                            <Divider />

                            <Box
                                component="fieldset"

                                disabled={
                                    submitting ||
                                    taskCreated
                                }

                                sx={{
                                    border: 0,
                                    m: 0,
                                    p: 0,

                                    minWidth: 0,

                                    opacity:
                                        submitting ||
                                        taskCreated
                                            ? 0.65
                                            : 1,

                                    "& .MuiTextField-root": {
                                        maxWidth: "100%",
                                    },

                                    "& .MuiOutlinedInput-root": {
                                        borderRadius: 2,
                                    },

                                    "& .MuiFormLabel-root": {
                                        fontWeight: 600,
                                    },
                                }}
                            >
                                <TransportTaskCreationForm
                                    ref={formRef}
                                    shelfCode={
                                        payload.shelfCode
                                    }
                                    toLocationCode={
                                        payload.toLocationCode
                                    }
                                />
                            </Box>
                        </Stack>
                    </Paper>


                    {/* =====================================
                        18. SUBMISSION PROGRESS
                       ===================================== */}

                    {submitting && (
                        <Paper
                            variant="outlined"
                            elevation={0}
                            role="status"
                            aria-live="polite"

                            sx={{
                                p: 1.75,

                                borderRadius: 2.5,

                                bgcolor: alpha(
                                    colors.transport,
                                    0.05
                                ),

                                borderColor: alpha(
                                    colors.transport,
                                    0.25
                                ),
                            }}
                        >
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1.5}
                            >
                                <CircularProgress
                                    size={25}
                                    sx={{
                                        color: colors.transport,
                                    }}
                                />

                                <Box>
                                    <Typography
                                        variant="body2"
                                        fontWeight={750}
                                    >
                                        Creating transport task...
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Please wait for the
                                        transport operation
                                        to complete.
                                    </Typography>
                                </Box>
                            </Stack>
                        </Paper>
                    )}


                    {/* =====================================
                        19. MOVEMENT VERIFICATION
                       ===================================== */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 1.75,

                            borderRadius: 2.5,

                            borderColor: alpha(
                                colors.success,
                                0.2
                            ),

                            bgcolor: alpha(
                                colors.success,
                                0.035
                            ),
                        }}
                    >
                        <Stack
                            direction="row"
                            alignItems="flex-start"
                            spacing={1.25}
                        >
                            <ShieldRounded
                                sx={{
                                    color: colors.success,
                                    fontSize: 24,
                                    mt: 0.15,
                                }}
                            />

                            <Box>
                                <Typography
                                    variant="subtitle2"
                                    fontWeight={800}
                                >
                                    Movement verification
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Before creating a transport
                                    task, verify that:
                                </Typography>

                                <Box
                                    component="ul"
                                    sx={{
                                        pl: 2.5,
                                        mb: 0,
                                        mt: 0.75,

                                        color: "text.secondary",

                                        "& li": {
                                            fontSize: 12,
                                            mb: 0.5,
                                        },
                                    }}
                                >
                                    <li>
                                        The correct rack has
                                        been selected.
                                    </li>

                                    <li>
                                        The destination is
                                        appropriate for the
                                        intended movement.
                                    </li>

                                    <li>
                                        The movement does not
                                        conflict with another
                                        warehouse operation.
                                    </li>

                                    <li>
                                        The transport path is
                                        safe and accessible.
                                    </li>
                                </Box>
                            </Box>
                        </Stack>
                    </Paper>
                </Stack>
            </DialogContent>


            {/* =============================================
                20. TRANSPORT ACTION FOOTER
               ============================================= */}

            <DialogActions
                sx={{
                    p: {
                        xs: 1.5,
                        sm: 2,
                    },

                    gap: 1,

                    flexWrap: "wrap",

                    justifyContent: "flex-end",

                    bgcolor: colors.surface,
                }}
            >
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.75}
                    sx={{
                        mr: "auto",

                        display: {
                            xs: "none",
                            sm: "flex",
                        },
                    }}
                >
                    <KeyboardRounded
                        sx={{
                            color: colors.muted,
                            fontSize: 18,
                        }}
                    />

                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        Ctrl / ⌘ + Enter
                    </Typography>
                </Stack>


                {/* CANCEL OR CLOSE */}

                <Button
                    size="medium"
                    variant="outlined"
                    color="inherit"

                    disabled={submitting}

                    startIcon={<CloseRounded />}

                    onClick={() => {
                        void handleClose();
                    }}

                    sx={{
                        borderRadius: 2,

                        textTransform: "none",

                        fontWeight: 700,

                        borderColor: colors.border,
                    }}
                >
                    {
                        taskCreated
                            ? "Close"
                            : "Cancel"
                    }
                </Button>


                {/* CREATE TRANSPORT TASK */}

                <Button
                    size="medium"
                    variant="contained"

                    disabled={
                        submitting ||
                        taskCreated
                    }

                    startIcon={
                        submitting
                            ? (
                                <CircularProgress
                                    size={18}
                                    color="inherit"
                                />
                            )
                            : <AddTaskRounded />
                    }

                    onClick={() => {
                        void handleSubmit();
                    }}

                    sx={{
                        minWidth: 150,

                        borderRadius: 2,

                        textTransform: "none",

                        fontWeight: 750,

                        bgcolor: "#7C3AED",

                        boxShadow: "none",

                        "&:hover": {
                            bgcolor: "#6D28D9",
                            boxShadow: "none",
                        },
                    }}
                >
                    {
                        submitting
                            ? "Creating..."
                            : taskCreated
                                ? "Task created"
                                : "Create task"
                    }
                </Button>
            </DialogActions>
        </Dialog>
    );
}