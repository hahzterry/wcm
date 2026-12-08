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
    WarehouseRounded,
    Inventory2Rounded,
    LocationOnRounded,
    CategoryRounded,
    CheckCircleOutlineRounded,
    WarningAmberRounded,
    BlockRounded,
    SaveRounded,
    CloseRounded,
    ShieldRounded,
    LocalShippingRounded,
    InfoOutlined,
    QrCode2Rounded,
} from "@mui/icons-material";

import {
    useCallback,
    useId,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import { useAtomValue } from "jotai";
import { enqueueSnackbar } from "notistack";

import type {
    DialogProps,
    OpenDialogOptions,
} from "../types/dialog";

import type {
    ShelfMapElementModel,
} from "../types/shelf";

import {
    inventoriesAtom,
    transportTasksAtom,
    shelvesAtom,
    mapLocationsAtom,
} from "../store";

import {
    DraggableDialogPaperComponent,
} from "./DraggableDialogPaperComponent";

import { dialogSlotProps } from "./props";
import { DialogCloseButton } from "./DialogCloseButton";
import { ShelfEditionForm } from "./ShelfEditionForm";


/* =========================================================
   WCM INTELLIGENCE
   RACK MANAGEMENT CENTER

   - English interface
   - Live warehouse rack information
   - Inventory exposure
   - Transport task visibility
   - Safe submission workflow
   - Duplicate submission prevention
   - Dark mode support
   ========================================================= */


/* =========================================================
   1. COMPONENT TYPES
   ========================================================= */

interface Payload extends OpenDialogOptions<void> {
    shelf: ShelfMapElementModel;
}

type Props = DialogProps<Payload, void>;

interface ShelfFormHandle {
    submit: () => Promise<boolean>;
}

interface RackMetricProps {
    label: string;
    value: string | number;
    description?: string;
    icon: ReactNode;
    color: string;
}

interface RackSectionProps {
    title: string;
    description?: string;
    icon: ReactNode;
    color: string;
    children: ReactNode;
}


/* =========================================================
   2. DISPLAY UTILITIES
   ========================================================= */

function displayValue(
    value: unknown,
    fallback = "Not recorded"
): string {
    if (value === null || value === undefined) {
        return fallback;
    }

    const normalized = String(value).trim();

    return normalized || fallback;
}

function formatQuantity(value: number): string {
    if (!Number.isFinite(value)) {
        return "Not available";
    }

    return new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 6,
    }).format(value);
}


/* =========================================================
   3. REUSABLE RACK METRIC CARD
   ========================================================= */

function RackMetric({
    label,
    value,
    description,
    icon,
    color,
}: RackMetricProps) {
    return (
        <Paper
            variant="outlined"
            elevation={0}
            sx={{
                p: 1.75,
                minWidth: 0,
                height: "100%",
                boxSizing: "border-box",
                borderRadius: 2.5,
                borderColor: alpha(color, 0.22),
                bgcolor: alpha(color, 0.035),
            }}
        >
            <Stack spacing={1}>
                <Box
                    sx={{
                        width: 36,
                        height: 36,
                        display: "grid",
                        placeItems: "center",
                        borderRadius: 2,
                        color,
                        bgcolor: alpha(color, 0.1),
                    }}
                >
                    {icon}
                </Box>

                <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={700}
                >
                    {label}
                </Typography>

                <Typography
                    variant="subtitle1"
                    fontWeight={800}
                    color={color}
                    sx={{
                        lineHeight: 1.3,
                        overflowWrap: "anywhere",
                        fontVariantNumeric: "tabular-nums",
                    }}
                >
                    {value}
                </Typography>

                {description && (
                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        {description}
                    </Typography>
                )}
            </Stack>
        </Paper>
    );
}


/* =========================================================
   4. REUSABLE CONFIGURATION SECTION
   ========================================================= */

function RackSection({
    title,
    description,
    icon,
    color,
    children,
}: RackSectionProps) {
    return (
        <Paper
            variant="outlined"
            elevation={0}
            sx={{
                p: 2,
                borderRadius: 2.5,
                borderColor: alpha(color, 0.22),
                bgcolor: "background.paper",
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
                            flexShrink: 0,
                            borderRadius: 2,
                            color,
                            bgcolor: alpha(color, 0.1),
                        }}
                    >
                        {icon}
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                        <Typography
                            variant="subtitle2"
                            fontWeight={800}
                        >
                            {title}
                        </Typography>

                        {description && (
                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                {description}
                            </Typography>
                        )}
                    </Box>
                </Stack>

                <Divider />

                {children}
            </Stack>
        </Paper>
    );
}


/* =========================================================
   5. DIALOG LIFECYCLE

   Reset local state when the dialog closes or another
   rack is selected.

   This avoids synchronous state updates inside effects.
   ========================================================= */

export function ShelfEditionDialog(props: Props) {
    if (!props.open) {
        return null;
    }

    return (
        <ShelfEditionDialogContent
            key={props.payload.shelf.code}
            {...props}
        />
    );
}


/* =========================================================
   6. MAIN RACK MANAGEMENT DIALOG
   ========================================================= */

function ShelfEditionDialogContent(props: Props) {
    const { open, payload, onClose } = props;

    const theme = useTheme();
    const titleId = useId();

    const darkMode = theme.palette.mode === "dark";

    const formRef = useRef<ShelfFormHandle | null>(null);

    const submissionLock = useRef(false);
    const savedRef = useRef(false);

    const [submitting, setSubmitting] = useState(false);
    const [saved, setSaved] = useState(false);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);


    /* =====================================================
       7. LIVE WAREHOUSE DATA
       ===================================================== */

    const shelves = useAtomValue(shelvesAtom);
    const locations = useAtomValue(mapLocationsAtom);
    const inventories = useAtomValue(inventoriesAtom);
    const transportTasks = useAtomValue(transportTasksAtom);

    const originalShelf = payload.shelf;

    const currentShelf = useMemo(
        () =>
            shelves.find(
                (item) => item.code === originalShelf.code
            ),
        [shelves, originalShelf.code]
    );

    const shelf = currentShelf ?? originalShelf;

    const rackExists = currentShelf !== undefined;

    const rackCode = displayValue(shelf.code);
    const rackModel = displayValue(shelf.model);

    const assignedLocationCode = shelf.locationCode;

    const isAssigned = Boolean(assignedLocationCode);
    const isEnabled = shelf.enabled === true;

    const assignedLocation = useMemo(
        () =>
            locations.find(
                (location) =>
                    location.code === assignedLocationCode
            ),
        [locations, assignedLocationCode]
    );

    const mappedLocationExists =
        assignedLocation !== undefined;


    /* =====================================================
       8. INVENTORY EXPOSURE
       ===================================================== */

    const rackInventories = useMemo(
        () =>
            inventories.filter(
                (item) => item.shelfCode === shelf.code
            ),
        [inventories, shelf.code]
    );

    const inventorySummary = useMemo(() => {
        const materialCodes = new Set<string>();

        let totalQuantity = 0;
        let invalidQuantityCount = 0;

        for (const item of rackInventories) {
            const materialCode = String(
                item.materialCode ?? ""
            ).trim();

            if (materialCode) {
                materialCodes.add(materialCode);
            }

            const quantity = Number(item.qty);

            if (
                Number.isFinite(quantity) &&
                quantity >= 0
            ) {
                totalQuantity += quantity;
            } else {
                invalidQuantityCount += 1;
            }
        }

        return {
            records: rackInventories.length,
            materialCount: materialCodes.size,
            totalQuantity,
            invalidQuantityCount,
        };
    }, [rackInventories]);

    const hasInventory = inventorySummary.records > 0;


    /* =====================================================
       9. TRANSPORT TASK ASSOCIATIONS

       Count tasks currently present in the store.
       Do not assume every associated task is active.
       ===================================================== */

    const rackTasks = useMemo(
        () =>
            transportTasks.filter(
                (task) => task.shelfCode === shelf.code
            ),
        [transportTasks, shelf.code]
    );

    const hasAssociatedTasks = rackTasks.length > 0;


    /* =====================================================
       10. ENTERPRISE COLOR SYSTEM
       ===================================================== */

    const colors = {
        primary: darkMode ? "#60A5FA" : "#2563EB",
        rack: darkMode ? "#C4B5FD" : "#7C3AED",
        success: darkMode ? "#34D399" : "#059669",
        warning: darkMode ? "#FBBF24" : "#B45309",
        error: darkMode ? "#F87171" : "#DC2626",
        location: darkMode ? "#67E8F9" : "#0891B2",
        neutral: darkMode ? "#CBD5E1" : "#475569",
        background: darkMode ? "#0B1220" : "#F8FAFC",
    };

    const operationalColor = isEnabled
        ? colors.success
        : colors.error;

    const assignmentColor = isAssigned
        ? mappedLocationExists
            ? colors.location
            : colors.warning
        : colors.warning;

    const requiresReview =
        !rackExists ||
        !isEnabled ||
        !isAssigned ||
        !mappedLocationExists ||
        hasAssociatedTasks ||
        inventorySummary.invalidQuantityCount > 0;

    const busy = submitting;


    /* =====================================================
       11. SAFE DIALOG CLOSE

       DialogCloseButton requires Promise<void>.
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
                    "[WCM Intelligence] Rack dialog close failed.",
                    error
                );

                enqueueSnackbar(
                    "Unable to close the rack configuration dialog.",
                    { variant: "error" }
                );
            }
        },
        [onClose]
    );


    /* =====================================================
       12. SAFE RACK SUBMISSION

       Preserve the existing ShelfEditionForm contract.

       Prevent repeated submissions while saving.
       Prevent resubmission if saving succeeded but
       closing the dialog failed.
       ===================================================== */

    const handleSubmit = useCallback(
        async (): Promise<void> => {
            if (
                submissionLock.current ||
                savedRef.current
            ) {
                return;
            }

            if (!rackExists) {
                setErrorMessage(
                    "This rack is no longer available in the warehouse store. Close the dialog and refresh the rack list."
                );

                return;
            }

            if (!formRef.current) {
                setErrorMessage(
                    "The rack configuration form is not ready. Please try again."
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
                        "Rack changes were not confirmed. Review the configuration fields and any validation errors before trying again."
                    );

                    return;
                }

                savedRef.current = true;
                setSaved(true);

                enqueueSnackbar(
                    `Rack ${rackCode} configuration saved.`,
                    { variant: "success" }
                );

                await onClose();

            } catch (error) {
                console.error(
                    "[WCM Intelligence] Rack update failed.",
                    error
                );

                if (savedRef.current) {
                    setErrorMessage(
                        "Rack changes were accepted, but the dialog could not close. Use the Close button to exit without submitting again."
                    );
                } else {
                    setErrorMessage(
                        "The rack update could not be confirmed. Check the current rack configuration before attempting another save."
                    );

                    enqueueSnackbar(
                        "Rack update could not be confirmed.",
                        { variant: "error" }
                    );
                }

            } finally {
                submissionLock.current = false;
                setSubmitting(false);
            }
        },
        [rackExists, rackCode, onClose]
    );


    /* =====================================================
       13. MAIN DIALOG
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
                    !event.repeat
                ) {
                    event.preventDefault();

                    if (!busy && !saved) {
                        void handleSubmit();
                    }
                }
            }}
        >

            {/* =============================================
                14. RACK MANAGEMENT HEADER
                ============================================= */}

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
                        ${alpha(colors.rack, 0.12)},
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
                            bgcolor: alpha(colors.rack, 0.12),
                            color: colors.rack,
                        }}
                    >
                        <WarehouseRounded
                            sx={{ fontSize: 29 }}
                        />
                    </Box>

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                            variant="overline"
                            color={colors.rack}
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
                            Rack Management Center
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ overflowWrap: "anywhere" }}
                        >
                            Configure warehouse rack {rackCode}
                        </Typography>
                    </Box>
                </Stack>
            </DialogTitle>

            <DialogCloseButton close={handleClose} />


            {/* =============================================
                15. DIALOG CONTENT
                ============================================= */}

            <DialogContent
                sx={{
                    p: 2.5,
                    bgcolor: colors.background,
                }}
            >
                <Stack spacing={2.25}>

                    {/* RACK OPERATIONAL STATUS */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 1.75,
                            borderRadius: 2.5,
                            bgcolor: alpha(
                                operationalColor,
                                0.055
                            ),
                            borderColor: alpha(
                                operationalColor,
                                0.25
                            ),
                        }}
                    >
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
                            spacing={1.25}
                        >
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1}
                            >
                                {isEnabled ? (
                                    <CheckCircleOutlineRounded
                                        sx={{
                                            color: colors.success,
                                        }}
                                    />
                                ) : (
                                    <BlockRounded
                                        sx={{
                                            color: colors.error,
                                        }}
                                    />
                                )}

                                <Box>
                                    <Typography
                                        variant="body2"
                                        fontWeight={800}
                                    >
                                        {isEnabled
                                            ? "Rack enabled"
                                            : "Rack disabled"}
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Current recorded operational
                                        status
                                    </Typography>
                                </Box>
                            </Stack>

                            <Chip
                                size="small"
                                label={
                                    isAssigned
                                        ? "Location assigned"
                                        : "Unassigned rack"
                                }
                                sx={{
                                    fontWeight: 750,
                                    color: assignmentColor,
                                    bgcolor: alpha(
                                        assignmentColor,
                                        0.1
                                    ),
                                }}
                            />
                        </Stack>
                    </Paper>


                    {/* =====================================
                        16. RACK IDENTIFICATION METRICS
                        ===================================== */}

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
                        <RackMetric
                            label="Rack identification"
                            value={rackCode}
                            description="Unique rack code"
                            icon={<QrCode2Rounded />}
                            color={colors.primary}
                        />

                        <RackMetric
                            label="Rack model"
                            value={rackModel}
                            description="Recorded rack configuration"
                            icon={<CategoryRounded />}
                            color={colors.rack}
                        />

                        <RackMetric
                            label="Operational status"
                            value={
                                isEnabled
                                    ? "Enabled"
                                    : "Disabled"
                            }
                            description="Current rack status"
                            icon={
                                isEnabled
                                    ? <CheckCircleOutlineRounded />
                                    : <BlockRounded />
                            }
                            color={operationalColor}
                        />

                        <RackMetric
                            label="Location assignment"
                            value={displayValue(
                                assignedLocationCode,
                                "Unassigned"
                            )}
                            description={
                                mappedLocationExists
                                    ? "Mapped storage location"
                                    : isAssigned
                                        ? "Location not found on map"
                                        : "No assigned storage location"
                            }
                            icon={<LocationOnRounded />}
                            color={assignmentColor}
                        />
                    </Box>


                    {/* =====================================
                        17. INVENTORY EXPOSURE
                        ===================================== */}

                    <RackSection
                        title="Inventory exposure"
                        description="Inventory currently associated with this rack"
                        icon={<Inventory2Rounded />}
                        color={colors.success}
                    >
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
                            <RackMetric
                                label="Inventory records"
                                value={inventorySummary.records}
                                icon={<Inventory2Rounded />}
                                color={colors.primary}
                            />

                            <RackMetric
                                label="Unique materials"
                                value={inventorySummary.materialCount}
                                icon={<CategoryRounded />}
                                color={colors.rack}
                            />

                            <RackMetric
                                label="Recorded quantity"
                                value={formatQuantity(
                                    inventorySummary.totalQuantity
                                )}
                                icon={<WarehouseRounded />}
                                color={colors.success}
                            />
                        </Box>

                        {hasInventory ? (
                            <Alert
                                severity="info"
                                variant="outlined"
                                sx={{ borderRadius: 2 }}
                            >
                                Inventory is associated with this
                                rack. Verify the impact of location
                                or configuration changes before
                                saving.
                            </Alert>
                        ) : (
                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                No inventory records are currently
                                associated with this rack.
                            </Typography>
                        )}

                        {inventorySummary.invalidQuantityCount > 0 && (
                            <Alert
                                severity="warning"
                                variant="outlined"
                            >
                                {
                                    inventorySummary
                                        .invalidQuantityCount
                                }{" "}
                                inventory record(s) contain invalid
                                quantities and were excluded from
                                the displayed total.
                            </Alert>
                        )}

                        {hasInventory && (
                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Recorded quantity is the sum of
                                inventory quantities without
                                unit-of-measure conversion.
                            </Typography>
                        )}
                    </RackSection>


                    {/* =====================================
                        18. TRANSPORT TASK VISIBILITY
                        ===================================== */}

                    <RackSection
                        title="Transport associations"
                        description="Transport tasks currently recorded against this rack"
                        icon={<LocalShippingRounded />}
                        color={colors.rack}
                    >
                        <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            spacing={1}
                        >
                            <Box>
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Associated transport tasks
                                </Typography>

                                <Typography
                                    variant="h4"
                                    fontWeight={850}
                                    color={
                                        hasAssociatedTasks
                                            ? colors.warning
                                            : colors.success
                                    }
                                >
                                    {rackTasks.length}
                                </Typography>
                            </Box>

                            <Chip
                                size="small"
                                label={
                                    hasAssociatedTasks
                                        ? "Review required"
                                        : "No associated tasks"
                                }
                                color={
                                    hasAssociatedTasks
                                        ? "warning"
                                        : "success"
                                }
                                variant="outlined"
                            />
                        </Stack>

                        {hasAssociatedTasks && (
                            <Alert
                                severity="warning"
                                variant="outlined"
                                sx={{ borderRadius: 2 }}
                            >
                                Transport tasks are associated with
                                this rack. Confirm their current
                                status before changing the rack
                                configuration.
                            </Alert>
                        )}
                    </RackSection>


                    {/* =====================================
                        19. RACK EXCEPTION ALERTS
                        ===================================== */}

                    {!rackExists && (
                        <Alert
                            severity="error"
                            variant="outlined"
                        >
                            This rack is no longer present in the
                            current warehouse store. Saving has
                            been disabled.
                        </Alert>
                    )}

                    {!isEnabled && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                        >
                            This rack is currently disabled.
                            Verify the reason before enabling it
                            or changing its assignment.
                        </Alert>
                    )}

                    {!isAssigned && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                        >
                            This rack has no assigned storage
                            location. Verify its physical position
                            before assigning it to the warehouse map.
                        </Alert>
                    )}

                    {isAssigned && !mappedLocationExists && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                        >
                            The assigned location was not found
                            in the current warehouse map. Verify
                            the location code and map configuration.
                        </Alert>
                    )}

                    {assignedLocation?.enabled === false && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                        >
                            The assigned storage location is
                            currently disabled.
                        </Alert>
                    )}


                    {/* =====================================
                        20. EXISTING RACK CONFIGURATION FORM
                        ===================================== */}

                    <RackSection
                        title="Rack configuration"
                        description="Update rack properties using the existing warehouse form"
                        icon={<WarehouseRounded />}
                        color={colors.primary}
                    >
                        <Box
                            component="fieldset"
                            disabled={
                                busy ||
                                saved ||
                                !rackExists
                            }
                            sx={{
                                border: 0,
                                p: 0,
                                m: 0,
                                minWidth: 0,
                            }}
                        >
                            <ShelfEditionForm
                                ref={formRef}
                                shelf={originalShelf}
                            />
                        </Box>

                        <Stack
                            direction="row"
                            alignItems="flex-start"
                            spacing={0.75}
                        >
                            <InfoOutlined
                                sx={{
                                    fontSize: 17,
                                    color: "text.secondary",
                                    mt: 0.15,
                                }}
                            />

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                The overview above displays the
                                currently recorded rack data.
                                Unsaved form changes are not
                                reflected until submitted.
                            </Typography>
                        </Stack>
                    </RackSection>


                    {/* =====================================
                        21. OPERATIONAL VERIFICATION
                        ===================================== */}

                    <RackSection
                        title="Operational verification"
                        description="Recommended checks before saving rack changes"
                        icon={<ShieldRounded />}
                        color={colors.neutral}
                    >
                        {[
                            "Verify the physical rack identification.",
                            "Confirm the rack model and storage compatibility.",
                            "Verify the physical storage location.",
                            "Review inventory associated with the rack.",
                            "Review associated transport tasks.",
                            "Confirm the intended operational status.",
                        ].map((item) => (
                            <Stack
                                key={item}
                                direction="row"
                                alignItems="flex-start"
                                spacing={1}
                            >
                                <InfoOutlined
                                    sx={{
                                        fontSize: 17,
                                        color: colors.neutral,
                                        mt: 0.15,
                                        flexShrink: 0,
                                    }}
                                />

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    {item}
                                </Typography>
                            </Stack>
                        ))}

                        <Divider />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            These are operator review guidelines,
                            not automated verification of physical
                            warehouse conditions.
                        </Typography>
                    </RackSection>


                    {/* =====================================
                        22. SUBMISSION FEEDBACK
                        ===================================== */}

                    {errorMessage && (
                        <Alert
                            severity="error"
                            variant="outlined"
                            onClose={() => setErrorMessage(null)}
                            sx={{ borderRadius: 2.5 }}
                        >
                            {errorMessage}
                        </Alert>
                    )}

                    {submitting && (
                        <Paper
                            variant="outlined"
                            elevation={0}
                            role="status"
                            sx={{
                                p: 1.75,
                                borderRadius: 2.5,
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
                                        Saving rack configuration
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Waiting for the rack form
                                        submission to complete.
                                    </Typography>
                                </Box>
                            </Stack>
                        </Paper>
                    )}

                    {saved && (
                        <Alert
                            severity="success"
                            variant="outlined"
                        >
                            Rack configuration was accepted by
                            the existing form. No additional
                            submission is required.
                        </Alert>
                    )}


                    {/* =====================================
                        23. OPERATIONAL STATUS FOOTER
                        ===================================== */}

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
                            {requiresReview ? (
                                <WarningAmberRounded
                                    sx={{
                                        color: colors.warning,
                                        fontSize: 20,
                                    }}
                                />
                            ) : (
                                <CheckCircleOutlineRounded
                                    sx={{
                                        color: colors.success,
                                        fontSize: 20,
                                    }}
                                />
                            )}

                            <Box sx={{ flex: 1 }}>
                                <Typography
                                    variant="body2"
                                    fontWeight={750}
                                >
                                    {requiresReview
                                        ? "Operational review recommended"
                                        : "No overview warnings detected"}
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Based on the current warehouse
                                    data available to this dialog.
                                </Typography>
                            </Box>
                        </Stack>
                    </Paper>

                </Stack>
            </DialogContent>


            {/* =============================================
                24. DIALOG ACTIONS
                ============================================= */}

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
                        >
                            Rack: {rackCode}
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                            display="block"
                        >
                            Ctrl / Cmd + Enter to save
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
                            {saved ? "Close" : "Cancel"}
                        </Button>

                        <Button
                            variant="contained"
                            color="primary"
                            disabled={
                                busy ||
                                saved ||
                                !rackExists
                            }
                            startIcon={
                                submitting ? (
                                    <CircularProgress
                                        size={17}
                                        color="inherit"
                                    />
                                ) : saved ? (
                                    <CheckCircleOutlineRounded />
                                ) : (
                                    <SaveRounded />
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
                                ? "Saving..."
                                : saved
                                    ? "Saved"
                                    : "Save rack changes"}
                        </Button>
                    </Stack>
                </Stack>
            </DialogActions>
        </Dialog>
    );
}