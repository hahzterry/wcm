import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Divider,
    Paper,
    Stack,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import {
    Inventory2Rounded,
    AddBoxRounded,
    EditRounded,
    WarehouseRounded,
    SaveRounded,
    CloseRounded,
    InfoOutlined,
    CheckCircleOutlineRounded,
    KeyboardRounded,
    QrCode2Rounded,
} from "@mui/icons-material";

import {
    useRef,
    useState,
    useCallback,
    useEffect,
} from "react";

import { enqueueSnackbar } from "notistack";

import type {
    DialogProps,
    OpenDialogOptions,
} from "../types/dialog";

import type {
    InventoryMapModel,
} from "../types/inventory";

import {
    DraggableDialogPaperComponent,
} from "./DraggableDialogPaperComponent";

import { dialogSlotProps } from "./props";

import { DialogCloseButton } from "./DialogCloseButton";

import { InventoryEditForm } from "./InventoryEditForm";


/* =========================================================
   WCM INTELLIGENCE
   Inventory Management Studio

   Inventory creation
   Inventory editing
   Rack assignment visibility
   Submission protection
   Enterprise inventory workflows
   ========================================================= */


/* =========================================================
   1. COMPONENT TYPES
   ========================================================= */

interface Payload extends OpenDialogOptions<void> {
    inventory?: InventoryMapModel;
    shelfCode: string;
}

type Props = DialogProps<Payload, void>;

interface InventoryFormHandle {
    submit: () => Promise<boolean>;
}


/* =========================================================
   2. DISPLAY UTILITIES
   ========================================================= */

function displayValue(
    value: unknown,
    fallback = "Not assigned"
): string {
    if (
        value === null ||
        value === undefined ||
        String(value).trim() === ""
    ) {
        return fallback;
    }

    return String(value);
}


/* =========================================================
   3. DIALOG LIFECYCLE

   Mount the form only when the dialog is open.

   This resets local submission state when reopening
   without using state-reset effects.
   ========================================================= */

export function InventoryEditDialog(props: Props) {
    if (!props.open) {
        return null;
    }

    const scopeKey = JSON.stringify([
        props.payload.shelfCode,
        props.payload.inventory?.code ?? null,
    ]);

    return (
        <InventoryEditDialogContent
            key={scopeKey}
            {...props}
        />
    );
}


/* =========================================================
   4. MAIN INVENTORY DIALOG
   ========================================================= */

function InventoryEditDialogContent(props: Props) {
    const {
        open,
        payload,
        onClose,
    } = props;

    const theme = useTheme();

    const darkMode = theme.palette.mode === "dark";

    const formRef = useRef<InventoryFormHandle | null>(
        null
    );

    const submissionLock = useRef(false);

    const [submitting, setSubmitting] = useState(false);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);

    const isEditing = Boolean(payload.inventory);

    const hasRackCode =
        String(payload.shelfCode ?? "").trim() !== "";

    const title = isEditing
        ? "Edit Inventory"
        : "Add Inventory";

    const submitLabel = isEditing
        ? "Save changes"
        : "Add inventory";

    const operationLabel = isEditing
        ? "Update existing record"
        : "Create inventory record";


    /* =====================================================
       5. ENTERPRISE THEME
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

        primary: darkMode
            ? "#60A5FA"
            : "#2563EB",

        success: darkMode
            ? "#34D399"
            : "#059669",

        warning: darkMode
            ? "#FBBF24"
            : "#B45309",

        text: darkMode
            ? "#F8FAFC"
            : "#0F172A",

        muted: darkMode
            ? "#94A3B8"
            : "#64748B",
    };


    /* =====================================================
       6. SAFE DIALOG CLOSING

       DialogCloseButton requires Promise<void>.
       Preserve that contract.
       ===================================================== */

    const handleClose = useCallback(
        async (): Promise<void> => {
            if (submissionLock.current) {
                return;
            }

            await onClose();
        },
        [onClose]
    );


    /* =====================================================
       7. INVENTORY SUBMISSION

       Preserve the existing InventoryEditForm contract:

       submit() returns Promise<boolean>.

       Only close the dialog when the form reports success.
       ===================================================== */

    const handleSubmit = useCallback(
        async (): Promise<void> => {
            if (submissionLock.current) {
                return;
            }

            if (!hasRackCode) {
                setErrorMessage(
                    "A valid rack code is required before saving inventory."
                );

                return;
            }

            const form = formRef.current;

            if (!form) {
                setErrorMessage(
                    "The inventory form is not ready. Please try again."
                );

                return;
            }

            submissionLock.current = true;

            setSubmitting(true);

            setErrorMessage(null);

            let saved = false;

            try {
                const success = await form.submit();

                if (!success) {
                    setErrorMessage(
                        "Inventory was not saved. Review the form fields and correct any validation errors."
                    );

                    return;
                }

                saved = true;

                enqueueSnackbar(
                    isEditing
                        ? "Inventory changes saved."
                        : "Inventory record added.",
                    {
                        variant: "success",
                    }
                );

                await onClose();

            } catch (error) {
                console.error(
                    "[WCM Intelligence] Inventory operation failed.",
                    error
                );

                const message = saved
                    ? "The inventory form reported success, but the dialog could not close. Verify the record before submitting again."
                    : "Unable to save inventory. Please review the information and try again.";

                setErrorMessage(message);

                enqueueSnackbar(
                    message,
                    {
                        variant: "error",
                    }
                );

            } finally {
                submissionLock.current = false;

                setSubmitting(false);
            }
        },
        [
            hasRackCode,
            isEditing,
            onClose,
        ]
    );


    /* =====================================================
       8. KEYBOARD SHORTCUT

       Command + Enter on macOS
       Control + Enter on Windows
       ===================================================== */

    useEffect(() => {
        if (!open) {
            return;
        }

        const handleKeyDown = (
            event: KeyboardEvent
        ) => {
            const isSaveShortcut =
                (event.metaKey || event.ctrlKey) &&
                event.key === "Enter";

            if (
                !isSaveShortcut ||
                event.repeat ||
                event.defaultPrevented
            ) {
                return;
            }

            const target = event.target;

            if (!(target instanceof Element)) {
                return;
            }

            const activeDialog = target.closest(
                '[role="dialog"]'
            );

            if (
                activeDialog?.getAttribute(
                    "data-wcm-inventory-editor"
                ) !== "true"
            ) {
                return;
            }

            event.preventDefault();

            if (!submissionLock.current) {
                void handleSubmit();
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
    }, [open, handleSubmit]);


    /* =====================================================
       9. INVENTORY RECORD INFORMATION
       ===================================================== */

    const inventoryCode = displayValue(
        payload.inventory?.code,
        "New record"
    );

    const materialCode = displayValue(
        payload.inventory?.materialCode
    );

    const materialName = displayValue(
        payload.inventory?.materialName,
        materialCode
    );

    const rackCode = displayValue(
        payload.shelfCode
    );


    /* =====================================================
       10. MAIN INTERFACE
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
        >

            {/* =============================================
                INVENTORY MANAGEMENT HEADER
               ============================================= */}

            <DialogTitle
                sx={{
                    cursor: "move",
                    pr: 6,
                    pb: 2.5,

                    borderBottom: "1px solid",
                    borderColor: "divider",

                    background: darkMode
                        ? "linear-gradient(135deg, #111C30, #172554)"
                        : "linear-gradient(135deg, #FFFFFF, #EFF6FF)",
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

                            color: colors.primary,

                            bgcolor: alpha(
                                colors.primary,
                                0.12
                            ),
                        }}
                    >
                        {isEditing ? (
                            <EditRounded
                                sx={{ fontSize: 28 }}
                            />
                        ) : (
                            <AddBoxRounded
                                sx={{ fontSize: 28 }}
                            />
                        )}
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
                            color={colors.primary}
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
                            {title}
                        </Typography>

                        <Typography
                            component="div"
                            variant="caption"
                            color="text.secondary"
                        >
                            Inventory Management Studio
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
                INVENTORY CONTENT
               ============================================= */}

            <DialogContent
                dividers
                sx={{
                    p: {
                        xs: 1.5,
                        sm: 2.5,
                    },

                    bgcolor: colors.background,
                }}
            >
                <Box
                    role="dialog"
                    aria-label={title}
                    data-wcm-inventory-editor="true"
                    aria-busy={submitting}
                >
                    <Stack spacing={2.25}>

                        {/* =============================
                            OPERATION STATUS
                           ============================= */}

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
                                Inventory operation
                            </Typography>

                            <Chip
                                size="small"

                                icon={
                                    isEditing
                                        ? <EditRounded />
                                        : <AddBoxRounded />
                                }

                                label={
                                    isEditing
                                        ? "Edit mode"
                                        : "Create mode"
                                }

                                sx={{
                                    fontWeight: 750,

                                    color: isEditing
                                        ? colors.primary
                                        : colors.success,

                                    bgcolor: alpha(
                                        isEditing
                                            ? colors.primary
                                            : colors.success,
                                        0.1
                                    ),

                                    "& .MuiChip-icon": {
                                        color: "inherit",
                                        fontSize: 17,
                                    },
                                }}
                            />
                        </Stack>


                        {/* =============================
                            RACK AND OPERATION CARDS
                           ============================= */}

                        <Box
                            sx={{
                                display: "grid",

                                gridTemplateColumns: {
                                    xs: "1fr",
                                    sm: "repeat(2, minmax(0, 1fr))",
                                },

                                gap: 1.25,
                            }}
                        >
                            <Paper
                                variant="outlined"
                                elevation={0}
                                sx={{
                                    p: 1.75,
                                    borderRadius: 2.5,
                                    borderColor: colors.border,
                                    bgcolor: colors.surface,
                                }}
                            >
                                <Stack spacing={1}>
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={0.75}
                                    >
                                        <WarehouseRounded
                                            sx={{
                                                fontSize: 19,
                                                color: colors.primary,
                                            }}
                                        />

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            fontWeight={700}
                                        >
                                            Assigned rack
                                        </Typography>
                                    </Stack>

                                    <Typography
                                        variant="h6"
                                        fontWeight={850}
                                        color={colors.primary}
                                        sx={{
                                            overflowWrap:
                                                "anywhere",
                                        }}
                                    >
                                        {rackCode}
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Inventory destination
                                    </Typography>
                                </Stack>
                            </Paper>

                            <Paper
                                variant="outlined"
                                elevation={0}
                                sx={{
                                    p: 1.75,
                                    borderRadius: 2.5,
                                    borderColor: colors.border,
                                    bgcolor: colors.surface,
                                }}
                            >
                                <Stack spacing={1}>
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={0.75}
                                    >
                                        <Inventory2Rounded
                                            sx={{
                                                fontSize: 19,

                                                color: isEditing
                                                    ? colors.primary
                                                    : colors.success,
                                            }}
                                        />

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            fontWeight={700}
                                        >
                                            Operation
                                        </Typography>
                                    </Stack>

                                    <Typography
                                        variant="subtitle1"
                                        fontWeight={800}
                                        color={
                                            isEditing
                                                ? colors.primary
                                                : colors.success
                                        }
                                    >
                                        {isEditing
                                            ? "Edit inventory"
                                            : "New inventory"}
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {operationLabel}
                                    </Typography>
                                </Stack>
                            </Paper>
                        </Box>


                        {/* =============================
                            EXISTING INVENTORY SUMMARY
                           ============================= */}

                        {isEditing && (
                            <Paper
                                variant="outlined"
                                elevation={0}
                                sx={{
                                    p: 1.75,
                                    borderRadius: 2.5,
                                    borderColor: colors.border,
                                    bgcolor: colors.surface,
                                }}
                            >
                                <Stack spacing={1.5}>
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={1}
                                    >
                                        <QrCode2Rounded
                                            sx={{
                                                color: colors.primary,
                                                fontSize: 21,
                                            }}
                                        />

                                        <Typography
                                            variant="subtitle2"
                                            fontWeight={800}
                                        >
                                            Existing inventory
                                        </Typography>
                                    </Stack>

                                    <Divider />

                                    <Box
                                        sx={{
                                            display: "grid",

                                            gridTemplateColumns:
                                                "repeat(2, minmax(0, 1fr))",

                                            gap: 1.5,
                                        }}
                                    >
                                        <Box>
                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                Inventory code
                                            </Typography>

                                            <Typography
                                                variant="body2"
                                                fontWeight={750}
                                                sx={{
                                                    overflowWrap:
                                                        "anywhere",
                                                }}
                                            >
                                                {inventoryCode}
                                            </Typography>
                                        </Box>

                                        <Box>
                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                Material code
                                            </Typography>

                                            <Typography
                                                variant="body2"
                                                fontWeight={750}
                                                sx={{
                                                    overflowWrap:
                                                        "anywhere",
                                                }}
                                            >
                                                {materialCode}
                                            </Typography>
                                        </Box>

                                        <Box
                                            sx={{
                                                gridColumn: "1 / -1",
                                            }}
                                        >
                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                Material description
                                            </Typography>

                                            <Typography
                                                variant="body2"
                                                fontWeight={650}
                                                sx={{
                                                    overflowWrap:
                                                        "anywhere",
                                                }}
                                            >
                                                {materialName}
                                            </Typography>
                                        </Box>
                                    </Box>
                                </Stack>
                            </Paper>
                        )}


                        {/* =============================
                            OPERATION GUIDANCE
                           ============================= */}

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
                                {isEditing
                                    ? "Update inventory information"
                                    : "Register inventory on this rack"}
                            </Typography>

                            <Typography variant="caption">
                                {isEditing
                                    ? "Verify the existing inventory record and update the required fields before saving."
                                    : "Verify the physical inventory and enter the required information before creating the record."}
                            </Typography>
                        </Alert>


                        {/* =============================
                            MISSING RACK VALIDATION
                           ============================= */}

                        {!hasRackCode && (
                            <Alert
                                severity="error"
                                variant="outlined"
                                sx={{
                                    borderRadius: 2.5,
                                }}
                            >
                                No valid rack code was
                                provided. Inventory cannot
                                be saved until a rack is
                                selected.
                            </Alert>
                        )}


                        {/* =============================
                            SUBMISSION ERROR
                           ============================= */}

                        {errorMessage && (
                            <Alert
                                severity="error"
                                variant="outlined"

                                onClose={
                                    submitting
                                        ? undefined
                                        : () =>
                                            setErrorMessage(null)
                                }

                                sx={{
                                    borderRadius: 2.5,
                                }}
                            >
                                {errorMessage}
                            </Alert>
                        )}


                        {/* =============================
                            INVENTORY EDIT FORM
                           ============================= */}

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
                                    <Inventory2Rounded
                                        sx={{
                                            fontSize: 22,
                                            color: colors.primary,
                                        }}
                                    />

                                    <Box>
                                        <Typography
                                            variant="subtitle1"
                                            fontWeight={800}
                                        >
                                            Inventory information
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            Complete the required
                                            inventory fields.
                                        </Typography>
                                    </Box>
                                </Stack>

                                <Divider />

                                <Box
                                    component="fieldset"
                                    disabled={
                                        submitting ||
                                        !hasRackCode
                                    }
                                    sx={{
                                        border: 0,
                                        m: 0,
                                        p: 0,
                                        minWidth: 0,

                                        opacity: submitting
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
                                    <InventoryEditForm
                                        ref={formRef}
                                        shelfCode={
                                            payload.shelfCode
                                        }
                                        inventory={
                                            payload.inventory
                                        }
                                    />
                                </Box>
                            </Stack>
                        </Paper>


                        {/* =============================
                            SUBMISSION PROGRESS
                           ============================= */}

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
                                        colors.primary,
                                        0.05
                                    ),

                                    borderColor: alpha(
                                        colors.primary,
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
                                        size={24}
                                    />

                                    <Box>
                                        <Typography
                                            variant="body2"
                                            fontWeight={750}
                                        >
                                            Saving inventory...
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            Please wait for the
                                            inventory operation
                                            to complete.
                                        </Typography>
                                    </Box>
                                </Stack>
                            </Paper>
                        )}


                        {/* =============================
                            DATA ACCURACY GUIDANCE
                           ============================= */}

                        <Stack
                            direction="row"
                            alignItems="flex-start"
                            spacing={1}
                            sx={{
                                px: 0.5,
                            }}
                        >
                            <CheckCircleOutlineRounded
                                sx={{
                                    fontSize: 20,
                                    color: colors.success,
                                    mt: 0.15,
                                }}
                            />

                            <Box>
                                <Typography
                                    variant="body2"
                                    fontWeight={750}
                                >
                                    Inventory accuracy
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Confirm that material codes,
                                    quantities and inventory
                                    assignments match the
                                    physical warehouse inventory.
                                </Typography>
                            </Box>
                        </Stack>
                    </Stack>
                </Box>
            </DialogContent>


            {/* =============================================
                INVENTORY ACTION FOOTER
               ============================================= */}

            <DialogActions
                sx={{
                    p: {
                        xs: 1.5,
                        sm: 2,
                    },

                    gap: 1,

                    flexWrap: "wrap",

                    justifyContent: "space-between",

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
                            fontSize: 18,
                            color: colors.muted,
                        }}
                    />

                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        Ctrl / ⌘ + Enter
                    </Typography>
                </Stack>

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
                    Cancel
                </Button>

                <Button
                    size="medium"
                    variant="contained"

                    disabled={
                        submitting ||
                        !hasRackCode
                    }

                    startIcon={
                        submitting
                            ? (
                                <CircularProgress
                                    size={18}
                                    color="inherit"
                                />
                            )
                            : <SaveRounded />
                    }

                    onClick={() => {
                        void handleSubmit();
                    }}

                    sx={{
                        minWidth: 145,

                        borderRadius: 2,

                        textTransform: "none",

                        fontWeight: 750,

                        boxShadow: "none",

                        "&:hover": {
                            boxShadow: "none",
                        },
                    }}
                >
                    {submitting
                        ? "Saving..."
                        : submitLabel}
                </Button>
            </DialogActions>
        </Dialog>
    );
}