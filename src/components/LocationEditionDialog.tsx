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
    LocationOnRounded,
    WarehouseRounded,
    LayersRounded,
    QrCode2Rounded,
    SettingsRounded,
    CheckCircleOutlineRounded,
    BlockRounded,
    SaveRounded,
    CloseRounded,
    Inventory2Rounded,
    LocalShippingRounded,
    WarningAmberRounded,
    VideocamRounded,
    InfoOutlined,
    LinkRounded,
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
    LocationMapElementModel,
} from "../types/location";

import {
    mapLocationsAtom,
    shelvesAtom,
    inventoriesAtom,
    transportTasksAtom,
} from "../store";

import {
    DraggableDialogPaperComponent,
} from "./DraggableDialogPaperComponent";

import { dialogSlotProps } from "./props";
import { DialogCloseButton } from "./DialogCloseButton";
import { LocationEditionForm } from "./LocationEditionForm";


/* =========================================================
   WCM INTELLIGENCE
   LOCATION CONFIGURATION CENTER

   Features:
   - English localization
   - Live location information
   - Rack assignment visibility
   - Inventory exposure visibility
   - Transport task visibility
   - WMS identifier visibility
   - Safe asynchronous submission
   - Duplicate submission protection
   - Dark mode support
   - Future video intelligence integration
   ========================================================= */


/* =========================================================
   1. COMPONENT TYPES
   ========================================================= */

interface Payload extends OpenDialogOptions<void> {
    location: LocationMapElementModel;
}

type Props = DialogProps<Payload, void>;

interface LocationFormHandle {
    submit: () => Promise<boolean>;
}

interface MetricProps {
    label: string;
    value: number;
    description: string;
    icon: ReactNode;
    color: string;
}

interface AttributeProps {
    label: string;
    value: unknown;
    icon: ReactNode;
}


/* =========================================================
   2. DISPLAY UTILITIES
   ========================================================= */

function displayValue(
    value: unknown,
    fallback = "Not recorded"
): string {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return fallback;
    }

    return String(value);
}

function formatNumber(value: number): string {
    return new Intl.NumberFormat("en-US").format(value);
}


/* =========================================================
   3. REUSABLE LOCATION ATTRIBUTE
   ========================================================= */

function LocationAttribute({
    label,
    value,
    icon,
}: AttributeProps) {
    return (
        <Box
            sx={{
                minWidth: 0,
                p: 1.25,
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 2,
            }}
        >
            <Stack spacing={0.65}>
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.75}
                >
                    <Box
                        sx={{
                            display: "flex",
                            color: "text.secondary",
                        }}
                    >
                        {icon}
                    </Box>

                    <Typography
                        variant="caption"
                        color="text.secondary"
                        fontWeight={650}
                    >
                        {label}
                    </Typography>
                </Stack>

                <Typography
                    variant="body2"
                    fontWeight={800}
                    sx={{
                        overflowWrap: "anywhere",
                    }}
                >
                    {displayValue(value)}
                </Typography>
            </Stack>
        </Box>
    );
}


/* =========================================================
   4. REUSABLE OPERATIONAL METRIC
   ========================================================= */

function OperationalMetric({
    label,
    value,
    description,
    icon,
    color,
}: MetricProps) {
    return (
        <Paper
            variant="outlined"
            elevation={0}
            sx={{
                p: 1.5,
                minWidth: 0,
                borderRadius: 2,
                borderColor: alpha(color, 0.22),
                bgcolor: alpha(color, 0.035),
            }}
        >
            <Stack spacing={0.75}>
                <Box
                    sx={{
                        width: 36,
                        height: 36,
                        display: "grid",
                        placeItems: "center",
                        borderRadius: 1.75,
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
                    variant="h5"
                    fontWeight={800}
                    color={color}
                    sx={{
                        fontVariantNumeric: "tabular-nums",
                    }}
                >
                    {formatNumber(value)}
                </Typography>

                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    {description}
                </Typography>
            </Stack>
        </Paper>
    );
}


/* =========================================================
   5. DIALOG LIFECYCLE

   Reset the internal form and submission state whenever
   the dialog closes or another location is selected.
   ========================================================= */

export function LocationEditionDialog(props: Props) {
    if (!props.open) {
        return null;
    }

    return (
        <LocationEditionDialogContent
            key={props.payload.location.code}
            {...props}
        />
    );
}


/* =========================================================
   6. MAIN LOCATION CONFIGURATION DIALOG
   ========================================================= */

function LocationEditionDialogContent(props: Props) {
    const { open, payload, onClose } = props;

    const theme = useTheme();
    const titleId = useId();

    const darkMode = theme.palette.mode === "dark";

    const formRef = useRef<LocationFormHandle | null>(
        null
    );

    const submissionLock = useRef(false);
    const closeLock = useRef(false);
    const savedRef = useRef(false);

    const [submitting, setSubmitting] = useState(false);
    const [closing, setClosing] = useState(false);
    const [saved, setSaved] = useState(false);

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);


    /* =====================================================
       7. ENTERPRISE COLOR SYSTEM
       ===================================================== */

    const colors = {
        primary: darkMode
            ? "#60A5FA"
            : "#2563EB",

        success: darkMode
            ? "#34D399"
            : "#059669",

        warning: darkMode
            ? "#FBBF24"
            : "#B45309",

        error: darkMode
            ? "#F87171"
            : "#DC2626",

        video: darkMode
            ? "#C4B5FD"
            : "#7C3AED",

        location: darkMode
            ? "#67E8F9"
            : "#0891B2",

        background: darkMode
            ? "#0B1220"
            : "#F8FAFC",
    };


    /* =====================================================
       8. LIVE WAREHOUSE DATA
       ===================================================== */

    const locations = useAtomValue(mapLocationsAtom);
    const shelves = useAtomValue(shelvesAtom);
    const inventories = useAtomValue(inventoriesAtom);
    const tasks = useAtomValue(transportTasksAtom);

    const locationCode = payload.location.code;

    const liveLocation = useMemo(
        () =>
            locations.find(
                (location) =>
                    location.code === locationCode
            ),
        [locations, locationCode]
    );

    const locationExists = liveLocation !== undefined;

    const location =
        liveLocation ?? payload.location;

    const busy = submitting || closing;


    /* =====================================================
       9. LOCATION OPERATIONAL INTELLIGENCE
       ===================================================== */

    const operationalData = useMemo(() => {
        const assignedRacks = shelves.filter(
            (shelf) =>
                shelf.locationCode === locationCode
        );

        const assignedRackCodes = new Set(
            assignedRacks.map(
                (shelf) => shelf.code
            )
        );

        const associatedInventories = inventories.filter(
            (inventory) =>
                assignedRackCodes.has(
                    inventory.shelfCode
                )
        );

        const uniqueMaterials = new Set(
            associatedInventories
                .map(
                    (inventory) =>
                        inventory.materialCode
                )
                .filter(Boolean)
        );

        const incomingTasks = tasks.filter(
            (task) =>
                task.endLocationCode === locationCode
        );

        const outgoingTasks = tasks.filter(
            (task) =>
                task.startLocationCode === locationCode
        );

        const associatedTasks = tasks.filter(
            (task) =>
                task.startLocationCode === locationCode ||
                task.endLocationCode === locationCode ||
                assignedRackCodes.has(task.shelfCode)
        );

        const uniqueTaskCodes = new Set(
            associatedTasks.map(
                (task) => task.code
            )
        );

        return {
            assignedRacks,
            inventoryCount: associatedInventories.length,
            materialCount: uniqueMaterials.size,
            incomingTaskCount: incomingTasks.length,
            outgoingTaskCount: outgoingTasks.length,
            taskCount: uniqueTaskCodes.size,
        };
    }, [
        shelves,
        inventories,
        tasks,
        locationCode,
    ]);

    const hasRack =
        operationalData.assignedRacks.length > 0;

    const hasInventory =
        operationalData.inventoryCount > 0;

    const hasTasks =
        operationalData.taskCount > 0;

    const hasMultipleRacks =
        operationalData.assignedRacks.length > 1;


    /* =====================================================
       10. LOCATION STATUS

       Derived from the currently available warehouse
       records, not an authoritative WMS status.
       ===================================================== */

    const locationStatus = !locationExists
        ? {
            label: "Record unavailable",
            color: colors.error,
        }
        : !location.enabled
            ? {
                label: "Disabled",
                color: colors.error,
            }
            : hasMultipleRacks
                ? {
                    label: "Assignment conflict",
                    color: colors.error,
                }
                : hasTasks
                    ? {
                        label: "Task associated",
                        color: colors.warning,
                    }
                    : hasRack
                        ? {
                            label: "Rack assigned",
                            color: colors.primary,
                        }
                        : {
                            label: "No rack assigned",
                            color: colors.success,
                        };


    /* =====================================================
       11. SAFE DIALOG CLOSE

       Preserve the asynchronous DialogCloseButton
       interface and prevent simultaneous close actions.
       ===================================================== */

    const handleClose = useCallback(
        async (): Promise<void> => {
            if (
                submissionLock.current ||
                closeLock.current
            ) {
                return;
            }

            closeLock.current = true;
            setClosing(true);

            try {
                await onClose();
            } catch (error) {
                console.error(
                    "[WCM Intelligence] Location dialog close failed.",
                    error
                );

                enqueueSnackbar(
                    "Unable to close the location dialog.",
                    {
                        variant: "error",
                    }
                );
            } finally {
                closeLock.current = false;
                setClosing(false);
            }
        },
        [onClose]
    );


    /* =====================================================
       12. SAFE LOCATION SUBMISSION

       The existing LocationEditionForm remains
       responsible for validating and updating the
       underlying location record.
       ===================================================== */

    const handleSubmit = useCallback(
        async (): Promise<void> => {
            if (
                submissionLock.current ||
                closeLock.current ||
                savedRef.current
            ) {
                return;
            }

            if (!locationExists) {
                setErrorMessage(
                    "This location is no longer available in the warehouse store. Close this dialog and select another location."
                );

                return;
            }

            if (!formRef.current) {
                setErrorMessage(
                    "The location configuration form is not ready."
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
                        "Location changes were not confirmed. Review the configuration fields and validation messages."
                    );

                    return;
                }

                savedRef.current = true;
                setSaved(true);

                enqueueSnackbar(
                    `Location ${locationCode} configuration accepted.`,
                    {
                        variant: "success",
                    }
                );

                await onClose();

            } catch (error) {
                console.error(
                    "[WCM Intelligence] Location configuration failed.",
                    error
                );

                if (savedRef.current) {
                    setErrorMessage(
                        "The location form reported success, but the dialog could not close. Use Close to exit without submitting again."
                    );
                } else {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "An unexpected location configuration error occurred."
                    );

                    enqueueSnackbar(
                        "Location changes could not be confirmed.",
                        {
                            variant: "error",
                        }
                    );
                }

            } finally {
                submissionLock.current = false;
                setSubmitting(false);
            }
        },
        [
            locationExists,
            locationCode,
            onClose,
        ]
    );


    /* =====================================================
       13. MAIN DIALOG INTERFACE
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
                        !busy &&
                        !saved &&
                        locationExists
                    ) {
                        void handleSubmit();
                    }
                }
            }}
        >

            {/* ============================================
                LOCATION CONFIGURATION HEADER
                ============================================ */}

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
                        ${alpha(colors.primary, 0.12)},
                        ${alpha(colors.location, 0.035)}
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
                            color: colors.primary,
                            bgcolor: alpha(
                                colors.primary,
                                0.12
                            ),
                        }}
                    >
                        <LocationOnRounded
                            sx={{ fontSize: 30 }}
                        />
                    </Box>

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                            variant="overline"
                            color={colors.primary}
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
                            sx={{
                                lineHeight: 1.3,
                            }}
                        >
                            Location Configuration
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Warehouse storage management
                        </Typography>
                    </Box>
                </Stack>
            </DialogTitle>

            <DialogCloseButton close={handleClose} />


            {/* ============================================
                DIALOG CONTENT
                ============================================ */}

            <DialogContent
                sx={{
                    p: 2.5,
                    bgcolor: colors.background,
                }}
            >
                <Stack spacing={2}>


                    {/* LOCATION RECORD SUMMARY */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 2,
                            borderRadius: 2.5,
                            borderColor: alpha(
                                colors.primary,
                                0.22
                            ),
                        }}
                    >
                        <Stack spacing={1.75}>

                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                flexWrap="wrap"
                                gap={1}
                            >
                                <Box sx={{ minWidth: 0 }}>
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Storage location
                                    </Typography>

                                    <Typography
                                        variant="h5"
                                        fontWeight={850}
                                        color={colors.primary}
                                        sx={{
                                            overflowWrap:
                                                "anywhere",
                                        }}
                                    >
                                        {locationCode}
                                    </Typography>
                                </Box>

                                <Chip
                                    size="small"
                                    icon={
                                        location.enabled
                                            ? <CheckCircleOutlineRounded />
                                            : <BlockRounded />
                                    }
                                    label={
                                        location.enabled
                                            ? "Enabled"
                                            : "Disabled"
                                    }
                                    color={
                                        location.enabled
                                            ? "success"
                                            : "error"
                                    }
                                    variant="outlined"
                                />
                            </Stack>

                            <Chip
                                label={locationStatus.label}
                                size="small"
                                sx={{
                                    alignSelf: "flex-start",
                                    color: locationStatus.color,
                                    bgcolor: alpha(
                                        locationStatus.color,
                                        0.1
                                    ),
                                    fontWeight: 750,
                                }}
                            />

                            <Divider />

                            <Box
                                sx={{
                                    display: "grid",
                                    gridTemplateColumns:
                                        "repeat(2, minmax(0, 1fr))",
                                    gap: 1,
                                }}
                            >
                                <LocationAttribute
                                    label="Warehouse area"
                                    value={location.areaCode}
                                    icon={
                                        <WarehouseRounded
                                            fontSize="small"
                                        />
                                    }
                                />

                                <LocationAttribute
                                    label="Storage level"
                                    value={location.level}
                                    icon={
                                        <LayersRounded
                                            fontSize="small"
                                        />
                                    }
                                />

                                <LocationAttribute
                                    label="External WMS code"
                                    value={location.externalCode}
                                    icon={
                                        <LinkRounded
                                            fontSize="small"
                                        />
                                    }
                                />

                                <LocationAttribute
                                    label="Location identifier"
                                    value={location.code}
                                    icon={
                                        <QrCode2Rounded
                                            fontSize="small"
                                        />
                                    }
                                />
                            </Box>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Summary reflects the current recorded
                                location configuration.
                            </Typography>

                        </Stack>
                    </Paper>


                    {/* LOCATION RECORD VALIDATION */}

                    {!locationExists && (
                        <Alert
                            severity="error"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            This location could not be found
                            in the current warehouse store.
                            Configuration changes are unavailable.
                        </Alert>
                    )}


                    {/* OPERATIONAL METRICS */}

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
                                <Inventory2Rounded
                                    color="primary"
                                />

                                <Box>
                                    <Typography
                                        variant="subtitle2"
                                        fontWeight={800}
                                    >
                                        Operational exposure
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Records associated with
                                        this location
                                    </Typography>
                                </Box>
                            </Stack>

                            <Box
                                sx={{
                                    display: "grid",
                                    gridTemplateColumns:
                                        "repeat(2, minmax(0, 1fr))",
                                    gap: 1,
                                }}
                            >
                                <OperationalMetric
                                    label="Assigned racks"
                                    value={
                                        operationalData
                                            .assignedRacks.length
                                    }
                                    description="Recorded rack assignments"
                                    icon={
                                        <WarehouseRounded
                                            fontSize="small"
                                        />
                                    }
                                    color={
                                        hasMultipleRacks
                                            ? colors.error
                                            : colors.primary
                                    }
                                />

                                <OperationalMetric
                                    label="Inventory records"
                                    value={
                                        operationalData
                                            .inventoryCount
                                    }
                                    description="Inventory on assigned racks"
                                    icon={
                                        <Inventory2Rounded
                                            fontSize="small"
                                        />
                                    }
                                    color={colors.success}
                                />

                                <OperationalMetric
                                    label="Unique materials"
                                    value={
                                        operationalData
                                            .materialCount
                                    }
                                    description="Distinct material codes"
                                    icon={
                                        <LayersRounded
                                            fontSize="small"
                                        />
                                    }
                                    color={colors.location}
                                />

                                <OperationalMetric
                                    label="Associated tasks"
                                    value={
                                        operationalData.taskCount
                                    }
                                    description="Location and rack tasks"
                                    icon={
                                        <LocalShippingRounded
                                            fontSize="small"
                                        />
                                    }
                                    color={
                                        hasTasks
                                            ? colors.warning
                                            : colors.success
                                    }
                                />
                            </Box>

                        </Stack>
                    </Paper>


                    {/* RACK ASSIGNMENT DETAILS */}

                    {hasRack && (
                        <Paper
                            variant="outlined"
                            elevation={0}
                            sx={{
                                p: 1.75,
                                borderRadius: 2,
                            }}
                        >
                            <Stack spacing={1.25}>

                                <Typography
                                    variant="subtitle2"
                                    fontWeight={800}
                                >
                                    Assigned rack records
                                </Typography>

                                {operationalData.assignedRacks.map(
                                    (rack) => (
                                        <Stack
                                            key={rack.code}
                                            direction="row"
                                            alignItems="center"
                                            spacing={1}
                                            sx={{
                                                p: 1.25,
                                                border: "1px solid",
                                                borderColor: "divider",
                                                borderRadius: 2,
                                            }}
                                        >
                                            <WarehouseRounded
                                                sx={{
                                                    color:
                                                        colors.primary,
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
                                                    fontWeight={750}
                                                    sx={{
                                                        overflowWrap:
                                                            "anywhere",
                                                    }}
                                                >
                                                    {rack.code}
                                                </Typography>

                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    Model:{" "}
                                                    {displayValue(
                                                        rack.model
                                                    )}
                                                </Typography>
                                            </Box>

                                            <Chip
                                                size="small"
                                                label={
                                                    rack.enabled
                                                        ? "Enabled"
                                                        : "Disabled"
                                                }
                                                color={
                                                    rack.enabled
                                                        ? "success"
                                                        : "error"
                                                }
                                                variant="outlined"
                                            />
                                        </Stack>
                                    )
                                )}

                            </Stack>
                        </Paper>
                    )}


                    {/* OPERATIONAL CONFLICT WARNINGS */}

                    {hasMultipleRacks && (
                        <Alert
                            severity="error"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            Multiple racks are assigned to
                            this location. Review the warehouse
                            assignment records before making
                            configuration changes.
                        </Alert>
                    )}

                    {hasInventory && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            This location contains associated
                            inventory records. Changes to storage
                            attributes or operational status may
                            affect inventory location reporting.
                        </Alert>
                    )}

                    {hasTasks && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            <Typography
                                variant="body2"
                                fontWeight={800}
                            >
                                Transport associations detected
                            </Typography>

                            <Typography
                                variant="caption"
                                component="div"
                            >
                                Incoming tasks:{" "}
                                {
                                    operationalData
                                        .incomingTaskCount
                                }
                                {" | "}
                                Outgoing tasks:{" "}
                                {
                                    operationalData
                                        .outgoingTaskCount
                                }
                            </Typography>

                            <Typography
                                variant="caption"
                                component="div"
                                sx={{ mt: 0.75 }}
                            >
                                Review associated transportation
                                activity before changing this
                                location's operational settings.
                            </Typography>
                        </Alert>
                    )}


                    {/* LOCATION CONFIGURATION FORM */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 2,
                            borderRadius: 2.5,
                            borderColor: alpha(
                                colors.primary,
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
                                        width: 42,
                                        height: 42,
                                        display: "grid",
                                        placeItems: "center",
                                        borderRadius: 2,
                                        color: colors.primary,
                                        bgcolor: alpha(
                                            colors.primary,
                                            0.1
                                        ),
                                    }}
                                >
                                    <SettingsRounded />
                                </Box>

                                <Box>
                                    <Typography
                                        variant="subtitle2"
                                        fontWeight={800}
                                    >
                                        Location configuration
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Manage location attributes
                                        and storage settings
                                    </Typography>
                                </Box>
                            </Stack>

                            <Divider />

                            {locationExists ? (
                                <Box
                                    component="fieldset"
                                    disabled={busy || saved}
                                    sx={{
                                        border: 0,
                                        p: 0,
                                        m: 0,
                                        minWidth: 0,
                                    }}
                                >
                                    <LocationEditionForm
                                        ref={formRef}
                                        location={
                                            payload.location
                                        }
                                    />
                                </Box>
                            ) : (
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    Configuration is unavailable
                                    because the location record
                                    could not be found.
                                </Typography>
                            )}

                        </Stack>
                    </Paper>


                    {/* FUTURE LOCATION VIDEO INTELLIGENCE */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 2,
                            borderRadius: 2.5,
                            borderColor: alpha(
                                colors.video,
                                0.25
                            ),
                            bgcolor: alpha(
                                colors.video,
                                0.035
                            ),
                        }}
                    >
                        <Stack spacing={1.5}>

                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1.25}
                            >
                                <Box
                                    sx={{
                                        width: 42,
                                        height: 42,
                                        display: "grid",
                                        placeItems: "center",
                                        flexShrink: 0,
                                        borderRadius: 2,
                                        color: colors.video,
                                        bgcolor: alpha(
                                            colors.video,
                                            0.1
                                        ),
                                    }}
                                >
                                    <VideocamRounded />
                                </Box>

                                <Box sx={{ flex: 1 }}>
                                    <Typography
                                        variant="subtitle2"
                                        fontWeight={800}
                                    >
                                        Location Video Intelligence
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Location-specific visual
                                        documentation
                                    </Typography>
                                </Box>

                                <Chip
                                    size="small"
                                    label="Planned"
                                    variant="outlined"
                                    sx={{
                                        color: colors.video,
                                        borderColor: alpha(
                                            colors.video,
                                            0.3
                                        ),
                                    }}
                                />
                            </Stack>

                            <Divider />

                            <Typography
                                variant="body2"
                                color="text.secondary"
                            >
                                Future video capabilities can
                                associate visual instructions
                                and operational documentation
                                with this exact warehouse
                                location.
                            </Typography>

                            <Stack spacing={0.85}>
                                {[
                                    "Location-specific picking instructions",
                                    "Standard work instructions",
                                    "Rack and storage condition documentation",
                                    "Inventory discrepancy evidence",
                                    "Safety and operational training",
                                    "Shift handoff documentation",
                                ].map((item) => (
                                    <Stack
                                        key={item}
                                        direction="row"
                                        alignItems="center"
                                        spacing={1}
                                    >
                                        <VideocamRounded
                                            sx={{
                                                fontSize: 17,
                                                color: colors.video,
                                            }}
                                        />

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {item}
                                        </Typography>
                                    </Stack>
                                ))}
                            </Stack>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Video upload, playback and storage
                                are not connected to this dialog yet.
                            </Typography>

                        </Stack>
                    </Paper>


                    {/* WMS INTEGRATION GUIDANCE */}

                    <Alert
                        severity="info"
                        variant="outlined"
                        icon={<LinkRounded />}
                        sx={{ borderRadius: 2 }}
                    >
                        <Typography
                            variant="body2"
                            fontWeight={800}
                        >
                            WMS location identification
                        </Typography>

                        <Typography
                            variant="caption"
                            component="div"
                        >
                            Maintain consistent external location
                            identifiers when integrating warehouse
                            records with Blue Yonder, SAP, Manhattan
                            or other warehouse management systems.
                            This dialog does not establish a live
                            WMS connection.
                        </Typography>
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


                    {/* SAVE PROGRESS */}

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
                                        Saving location configuration
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Waiting for the configuration
                                        form submission.
                                    </Typography>
                                </Box>
                            </Stack>
                        </Paper>
                    )}


                    {/* SUCCESS STATE */}

                    {saved && (
                        <Alert
                            severity="success"
                            variant="outlined"
                        >
                            The location configuration form
                            reported success. No additional
                            submission is required.
                        </Alert>
                    )}


                    {/* OPERATIONAL NOTICE */}

                    <Stack
                        direction="row"
                        alignItems="flex-start"
                        spacing={0.75}
                    >
                        {hasTasks || hasInventory ? (
                            <WarningAmberRounded
                                sx={{
                                    fontSize: 18,
                                    color: colors.warning,
                                    flexShrink: 0,
                                }}
                            />
                        ) : (
                            <InfoOutlined
                                sx={{
                                    fontSize: 18,
                                    color: "text.secondary",
                                    flexShrink: 0,
                                }}
                            />
                        )}

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Configuration changes update recorded
                            location attributes. Verify physical
                            storage conditions, rack compatibility
                            and warehouse operating procedures
                            before saving.
                        </Typography>
                    </Stack>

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
                    sx={{
                        width: "100%",
                    }}
                >
                    <Box sx={{ minWidth: 0 }}>
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            display="block"
                            sx={{
                                overflowWrap: "anywhere",
                            }}
                        >
                            Location: {locationCode}
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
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
                                borderRadius: 2,
                                textTransform: "none",
                            }}
                        >
                            {closing
                                ? "Closing..."
                                : saved
                                    ? "Close"
                                    : "Cancel"}
                        </Button>

                        <Button
                            variant="contained"
                            color="primary"
                            disabled={
                                busy ||
                                saved ||
                                !locationExists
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
                                borderRadius: 2,
                                textTransform: "none",
                                fontWeight: 750,
                                px: 2,
                            }}
                        >
                            {submitting
                                ? "Saving..."
                                : saved
                                    ? "Saved"
                                    : "Save location"}
                        </Button>
                    </Stack>
                </Stack>
            </DialogActions>
        </Dialog>
    );
}