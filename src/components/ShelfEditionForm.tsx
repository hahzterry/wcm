import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Divider,
    FormControl,
    FormControlLabel,
    FormHelperText,
    InputLabel,
    LinearProgress,
    MenuItem,
    Paper,
    Select,
    Stack,
    Switch,
    TextField,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import {
    WarehouseRounded,
    QrCode2Rounded,
    CategoryRounded,
    LocationOnRounded,
    LocationOffRounded,
    Inventory2Rounded,
    LocalShippingRounded,
    CheckCircleOutlineRounded,
    WarningAmberRounded,
    RadioButtonUncheckedRounded,
    ShieldRounded,
    LockRounded,
    ArrowForwardRounded,
    BlockRounded,
    InfoOutlined,
    RestartAltRounded,
} from "@mui/icons-material";

import {
    useForm,
    Controller,
    FormProvider,
    useWatch,
} from "react-hook-form";

import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

import {
    mapLocationsAtom,
    shelfModelsAtom,
    shelvesAtom,
    transportTasksAtom,
    inventoriesAtom,
} from "../store";

import {
    useAtomValue,
    useStore,
} from "jotai";

import {
    forwardRef,
    useCallback,
    useEffect,
    useId,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import type {
    ShelfMapElementModel,
} from "../types/shelf";

import {
    customEventTypes,
} from "../types/enums";

import { textFieldSlotProps } from "./props";
import { LocationAutocomplete } from "./LocationAutocomplete";


/* =========================================================
   WCM INTELLIGENCE
   RACK CONFIGURATION ENGINE

   - English localization
   - Rack model validation
   - Location assignment validation
   - Duplicate rack assignment prevention
   - Transport conflict protection
   - Inventory exposure visibility
   - Map-based location selection
   - Safe warehouse store updates
   - Duplicate submission protection
   ========================================================= */


/* =========================================================
   1. CONFIGURATION CONSTANTS
   ========================================================= */

const MAX_LOCATION_CODE_LENGTH = 50;


/* =========================================================
   2. FORM VALIDATION SCHEMA
   ========================================================= */

const schema = yup.object({
    code: yup
        .string()
        .required("A rack code is required."),

    model: yup
        .string()
        .required("Select a rack model."),

    enabled: yup
        .boolean()
        .required("Select an operational status."),

    locationCode: yup
        .string()
        .notRequired()
        .max(
            MAX_LOCATION_CODE_LENGTH,
            "Location codes cannot exceed 50 characters."
        )
        .default(""),
}).required();

type FormValues = yup.InferType<typeof schema>;


/* =========================================================
   3. COMPONENT TYPES
   ========================================================= */

interface Props {
    shelf: ShelfMapElementModel;
}

interface ShelfFormHandle {
    submit: () => Promise<boolean>;
}

type ValidationStatus =
    | "passed"
    | "failed"
    | "pending";

interface RackValidationCheck {
    id: string;
    label: string;
    description: string;
    status: ValidationStatus;
}

interface RackValidationResult {
    valid: boolean;
    checks: RackValidationCheck[];
    errors: string[];
}

interface LocationRecord {
    code: string;
    enabled: boolean;
}

interface TransportRecord {
    shelfCode?: string | null;
    endLocationCode?: string | null;
}

interface SectionProps {
    title: string;
    description: string;
    icon: ReactNode;
    color: string;
    children: ReactNode;
}

interface MetricProps {
    label: string;
    value: string | number;
    icon: ReactNode;
    color: string;
}


/* =========================================================
   4. DISPLAY UTILITIES
   ========================================================= */

function normalizeCode(value: unknown): string {
    if (value === null || value === undefined) {
        return "";
    }

    return String(value).trim();
}

function displayValue(
    value: unknown,
    fallback = "Not recorded"
): string {
    return normalizeCode(value) || fallback;
}

function formatQuantity(value: number): string {
    if (!Number.isFinite(value)) {
        return "Not available";
    }

    return new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 6,
    }).format(value);
}

function getDefaultValues(
    shelf: ShelfMapElementModel
): FormValues {
    return {
        code: shelf.code,
        model: shelf.model,
        enabled: shelf.enabled,
        locationCode: shelf.locationCode ?? "",
    };
}


/* =========================================================
   5. RACK VALIDATION ENGINE

   Validate proposed configuration against the current
   warehouse data before updating the rack.
   ========================================================= */

function validateRackConfiguration(
    data: FormValues,
    originalShelf: ShelfMapElementModel,
    shelves: readonly ShelfMapElementModel[],
    shelfModels: readonly string[],
    locations: readonly LocationRecord[],
    tasks: readonly TransportRecord[]
): RackValidationResult {
    const rackCode = originalShelf.code;
    const model = data.model;
    const locationCode = normalizeCode(data.locationCode);

    const currentShelf = shelves.find(
        (item) => item.code === rackCode
    );

    const currentLocationCode = normalizeCode(
        currentShelf?.locationCode
    );

    const locationChanged =
        locationCode !== currentLocationCode;

    const modelChanged =
        currentShelf !== undefined &&
        model !== currentShelf.model;

    const enabledChanged =
        currentShelf !== undefined &&
        data.enabled !== currentShelf.enabled;

    const configurationChanged =
        locationChanged ||
        modelChanged ||
        enabledChanged;

    const validModel = shelfModels.includes(model);

    const validLocationLength =
        locationCode.length <= MAX_LOCATION_CODE_LENGTH;

    const destination = locations.find(
        (location) => location.code === locationCode
    );

    const destinationExists =
        locationCode === "" ||
        destination !== undefined;

    /*
     * An existing disabled location can be retained.
     * A newly assigned destination must be enabled.
     */

    const destinationEnabled =
        locationCode === "" ||
        !locationChanged ||
        destination?.enabled === true;

    const conflictingRack = locationCode
        ? shelves.find(
            (item) =>
                item.code !== rackCode &&
                item.locationCode === locationCode
        )
        : undefined;

    /*
     * Preserve the original destination conflict rule.
     * Any task present in the store that references the
     * destination is treated as a conflict.
     */

    const conflictingTask = locationCode
        ? tasks.find(
            (task) =>
                task.endLocationCode === locationCode
        )
        : undefined;

    /*
     * Additional conservative protection:
     * block configuration changes while the rack has
     * transport task associations.
     */

    const rackTasks = tasks.filter(
        (task) => task.shelfCode === rackCode
    );

    const rackTransportClear =
        !configurationChanged ||
        rackTasks.length === 0;

    const checks: RackValidationCheck[] = [
        {
            id: "rack",
            label: "Existing rack record",
            description: currentShelf
                ? `Rack ${rackCode} exists in the warehouse store.`
                : "This rack no longer exists in the warehouse store.",
            status: currentShelf
                ? "passed"
                : "failed",
        },

        {
            id: "model",
            label: "Recognized rack model",
            description: validModel
                ? `Rack model ${model} is recognized.`
                : "Select a rack model from the available master data.",
            status: !model
                ? "pending"
                : validModel
                    ? "passed"
                    : "failed",
        },

        {
            id: "location",
            label: "Valid storage location",
            description: !validLocationLength
                ? "The location code exceeds 50 characters."
                : !locationCode
                    ? "The rack will remain unassigned."
                    : destinationExists
                        ? `Location ${locationCode} exists on the warehouse map.`
                        : `Location ${locationCode} was not found on the warehouse map.`,
            status:
                validLocationLength &&
                destinationExists
                    ? "passed"
                    : "failed",
        },

        {
            id: "enabled",
            label: "Destination availability",
            description: !locationCode
                ? "No destination location is required."
                : !destination
                    ? "The destination location could not be verified."
                    : destination.enabled
                        ? "The destination location is enabled."
                        : !locationChanged
                            ? "The existing disabled location is being retained."
                            : "The selected destination is disabled.",
            status:
                destinationExists &&
                destinationEnabled
                    ? "passed"
                    : "failed",
        },

        {
            id: "occupancy",
            label: "No conflicting rack assignment",
            description: conflictingRack
                ? `Location ${locationCode} is assigned to rack ${conflictingRack.code}.`
                : "No other rack is assigned to the selected destination.",
            status: conflictingRack
                ? "failed"
                : "passed",
        },

        {
            id: "destination-task",
            label: "No destination transport conflict",
            description: conflictingTask
                ? "A transport task references the selected destination."
                : "No destination transport conflict was found.",
            status: conflictingTask
                ? "failed"
                : "passed",
        },

        {
            id: "rack-task",
            label: "Rack transport protection",
            description: rackTransportClear
                ? "No rack transport conflict blocks this configuration."
                : `${rackTasks.length} associated transport task(s) must be reviewed before changing this rack.`,
            status: rackTransportClear
                ? "passed"
                : "failed",
        },
    ];

    return {
        valid: checks.every(
            (check) => check.status === "passed"
        ),

        checks,

        errors: checks
            .filter(
                (check) => check.status !== "passed"
            )
            .map(
                (check) => check.description
            ),
    };
}


/* =========================================================
   6. REUSABLE CONFIGURATION SECTION
   ========================================================= */

function ConfigurationSection({
    title,
    description,
    icon,
    color,
    children,
}: SectionProps) {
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

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            {description}
                        </Typography>
                    </Box>
                </Stack>

                <Divider />

                {children}
            </Stack>
        </Paper>
    );
}


/* =========================================================
   7. REUSABLE OPERATIONAL METRIC
   ========================================================= */

function OperationalMetric({
    label,
    value,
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
                borderColor: alpha(color, 0.2),
                bgcolor: alpha(color, 0.035),
            }}
        >
            <Stack spacing={0.75}>
                <Box
                    sx={{
                        color,
                        display: "flex",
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
                    variant="h6"
                    fontWeight={800}
                    color={color}
                    sx={{
                        overflowWrap: "anywhere",
                        fontVariantNumeric: "tabular-nums",
                    }}
                >
                    {value}
                </Typography>
            </Stack>
        </Paper>
    );
}


/* =========================================================
   8. VALIDATION CHECK COMPONENT
   ========================================================= */

function ValidationCheck({
    check,
}: {
    check: RackValidationCheck;
}) {
    const theme = useTheme();

    const color =
        check.status === "passed"
            ? theme.palette.success.main
            : check.status === "failed"
                ? theme.palette.error.main
                : theme.palette.text.secondary;

    return (
        <Stack
            direction="row"
            alignItems="flex-start"
            spacing={1.25}
            sx={{
                p: 1,
                borderRadius: 2,
                bgcolor:
                    check.status === "failed"
                        ? alpha(color, 0.055)
                        : "transparent",
            }}
        >
            <Box
                sx={{
                    color,
                    display: "flex",
                    flexShrink: 0,
                    mt: 0.15,
                }}
            >
                {check.status === "passed" ? (
                    <CheckCircleOutlineRounded
                        fontSize="small"
                    />
                ) : check.status === "failed" ? (
                    <WarningAmberRounded
                        fontSize="small"
                    />
                ) : (
                    <RadioButtonUncheckedRounded
                        fontSize="small"
                    />
                )}
            </Box>

            <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                    variant="body2"
                    fontWeight={700}
                >
                    {check.label}
                </Typography>

                <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ overflowWrap: "anywhere" }}
                >
                    {check.description}
                </Typography>
            </Box>

            <Typography
                variant="caption"
                color={color}
                fontWeight={750}
                sx={{ flexShrink: 0 }}
            >
                {check.status === "passed"
                    ? "Passed"
                    : check.status === "failed"
                        ? "Failed"
                        : "Pending"}
            </Typography>
        </Stack>
    );
}


/* =========================================================
   9. MAIN RACK CONFIGURATION FORM
   ========================================================= */

export const ShelfEditionForm =
    forwardRef<ShelfFormHandle, Props>(
        function ShelfEditionForm(props, ref) {
            const { shelf } = props;

            const theme = useTheme();
            const store = useStore();
            const modelLabelId = useId();

            const darkMode =
                theme.palette.mode === "dark";

            const shelves = useAtomValue(shelvesAtom);

            const shelfModels = useAtomValue(
                shelfModelsAtom
            );

            const tasks = useAtomValue(
                transportTasksAtom
            );

            const locations = useAtomValue(
                mapLocationsAtom
            );

            const inventories = useAtomValue(
                inventoriesAtom
            );

            const submissionLock = useRef(false);
            const savedRef = useRef(false);

            const [saved, setSaved] = useState(false);

            const [submissionError, setSubmissionError] =
                useState<string | null>(null);

            const [feedbackMessage, setFeedbackMessage] =
                useState<string | null>(null);

            const [mapSelectionEnabled, setMapSelectionEnabled] =
                useState(true);

            const [initialValues] = useState(
                () => getDefaultValues(shelf)
            );


            /* =============================================
               10. ENTERPRISE COLOR SYSTEM
               ============================================= */

            const colors = {
                primary: darkMode
                    ? "#60A5FA"
                    : "#2563EB",

                rack: darkMode
                    ? "#C4B5FD"
                    : "#7C3AED",

                success: darkMode
                    ? "#34D399"
                    : "#059669",

                warning: darkMode
                    ? "#FBBF24"
                    : "#B45309",

                error: darkMode
                    ? "#F87171"
                    : "#DC2626",

                location: darkMode
                    ? "#67E8F9"
                    : "#0891B2",

                background: darkMode
                    ? "#0B1220"
                    : "#F8FAFC",
            };


            /* =============================================
               11. REACT HOOK FORM
               ============================================= */

            const methods = useForm<FormValues>({
                resolver: yupResolver(schema),
                mode: "onChange",
                reValidateMode: "onChange",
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
                    isSubmitting,
                    isDirty,
                },
            } = methods;


            /* =============================================
               12. LIVE FORM VALUES
               ============================================= */

            const watchedValues = useWatch({
                control,
            });

            const currentModel =
                watchedValues.model ?? "";

            const currentEnabled =
                watchedValues.enabled ??
                initialValues.enabled;

            const proposedLocationCode = normalizeCode(
                watchedValues.locationCode
            );

            const currentShelf = useMemo(
                () =>
                    shelves.find(
                        (item) => item.code === shelf.code
                    ),
                [shelves, shelf.code]
            );

            const currentLocationCode = normalizeCode(
                currentShelf?.locationCode
            );

            const locationChanged =
                proposedLocationCode !== currentLocationCode;

            const modelChanged =
                currentShelf !== undefined &&
                currentModel !== currentShelf.model;

            const statusChanged =
                currentShelf !== undefined &&
                currentEnabled !== currentShelf.enabled;

            const configurationChanged =
                locationChanged ||
                modelChanged ||
                statusChanged;

            const busy = isSubmitting || saved;


            /* =============================================
               13. LIVE LOCATION INFORMATION
               ============================================= */

            const proposedLocation = useMemo(
                () =>
                    locations.find(
                        (location) =>
                            location.code ===
                            proposedLocationCode
                    ),
                [locations, proposedLocationCode]
            );

            const destinationRack = useMemo(
                () =>
                    proposedLocationCode
                        ? shelves.find(
                            (item) =>
                                item.code !== shelf.code &&
                                item.locationCode ===
                                proposedLocationCode
                        )
                        : undefined,
                [
                    shelves,
                    shelf.code,
                    proposedLocationCode,
                ]
            );

            const destinationTasks = useMemo(
                () =>
                    proposedLocationCode
                        ? tasks.filter(
                            (task) =>
                                task.endLocationCode ===
                                proposedLocationCode
                        )
                        : [],
                [tasks, proposedLocationCode]
            );


            /* =============================================
               14. INVENTORY EXPOSURE
               ============================================= */

            const inventorySummary = useMemo(() => {
                const rackInventories = inventories.filter(
                    (item) => item.shelfCode === shelf.code
                );

                const materials = new Set<string>();

                let totalQuantity = 0;
                let invalidQuantityCount = 0;

                for (const item of rackInventories) {
                    const materialCode = normalizeCode(
                        item.materialCode
                    );

                    if (materialCode) {
                        materials.add(materialCode);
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
                    materials: materials.size,
                    totalQuantity,
                    invalidQuantityCount,
                };
            }, [inventories, shelf.code]);

            const rackTasks = useMemo(
                () =>
                    tasks.filter(
                        (task) => task.shelfCode === shelf.code
                    ),
                [tasks, shelf.code]
            );


            /* =============================================
               15. LIVE CONFIGURATION VALIDATION
               ============================================= */

            const validation = useMemo(
                () =>
                    validateRackConfiguration(
                        {
                            code: shelf.code,
                            model: currentModel,
                            enabled: currentEnabled,
                            locationCode: proposedLocationCode,
                        },
                        shelf,
                        shelves,
                        shelfModels,
                        locations,
                        tasks
                    ),
                [
                    shelf,
                    currentModel,
                    currentEnabled,
                    proposedLocationCode,
                    shelves,
                    shelfModels,
                    locations,
                    tasks,
                ]
            );

            const passedChecks = validation.checks.filter(
                (check) => check.status === "passed"
            ).length;

            const failedChecks = validation.checks.filter(
                (check) => check.status === "failed"
            ).length;

            const validationProgress =
                validation.checks.length > 0
                    ? Math.round(
                        (
                            passedChecks /
                            validation.checks.length
                        ) * 100
                    )
                    : 0;

            const readinessColor =
                saved || validation.valid
                    ? colors.success
                    : failedChecks > 0
                        ? colors.error
                        : colors.warning;


            /* =============================================
               16. MAP-BASED LOCATION SELECTION

               Update the form directly from the existing
               warehouse map event.

               No intermediate selectedElement state is
               required.
               ============================================= */

            useEffect(() => {
                const handleLocationSelected = (
                    event: Event
                ) => {
                    if (
                        !mapSelectionEnabled ||
                        submissionLock.current ||
                        savedRef.current
                    ) {
                        return;
                    }

                    const customEvent =
                        event as CustomEvent<{
                            code: string;
                        }>;

                    const locationCode = normalizeCode(
                        customEvent.detail?.code
                    );

                    if (!locationCode) {
                        return;
                    }

                    const latestLocations =
                        store.get(mapLocationsAtom);

                    const selectedLocation =
                        latestLocations.find(
                            (location) =>
                                location.code === locationCode
                        );

                    if (!selectedLocation) {
                        setFeedbackMessage(
                            "The selected location could not be found in the current warehouse map."
                        );

                        return;
                    }

                    setValue(
                        "locationCode",
                        locationCode,
                        {
                            shouldValidate: true,
                            shouldDirty: true,
                            shouldTouch: true,
                        }
                    );

                    setSubmissionError(null);
                    clearErrors("root");

                    setFeedbackMessage(
                        `Location ${locationCode} selected from the warehouse map.`
                    );
                };

                window.addEventListener(
                    customEventTypes.locationSelected,
                    handleLocationSelected
                );

                return () => {
                    window.removeEventListener(
                        customEventTypes.locationSelected,
                        handleLocationSelected
                    );
                };
            }, [
                mapSelectionEnabled,
                store,
                setValue,
                clearErrors,
            ]);


            /* =============================================
               17. CLEAR LOCATION ASSIGNMENT
               ============================================= */

            const handleClearLocation = () => {
                if (
                    submissionLock.current ||
                    savedRef.current
                ) {
                    return;
                }

                setValue("locationCode", "", {
                    shouldValidate: true,
                    shouldDirty: true,
                    shouldTouch: true,
                });

                clearErrors("root");
                setSubmissionError(null);

                setFeedbackMessage(
                    "The proposed location assignment has been cleared. Save the configuration to apply this change."
                );
            };


            /* =============================================
               18. RESTORE CURRENT CONFIGURATION
               ============================================= */

            const handleRestoreConfiguration = () => {
                if (
                    submissionLock.current ||
                    savedRef.current
                ) {
                    return;
                }

                const latestShelf = store
                    .get(shelvesAtom)
                    .find(
                        (item) => item.code === shelf.code
                    );

                if (!latestShelf) {
                    setSubmissionError(
                        "The rack is no longer available in the warehouse store."
                    );

                    return;
                }

                reset(
                    getDefaultValues(latestShelf)
                );

                setSubmissionError(null);

                setFeedbackMessage(
                    "The current recorded rack configuration has been restored."
                );
            };


            /* =============================================
               19. SAFE RACK CONFIGURATION SAVE

               Revalidate against the latest warehouse
               data immediately before saving.
               ============================================= */

            const saveConfiguration = useCallback(
                async (
                    data: FormValues
                ): Promise<boolean> => {
                    const latestShelves =
                        store.get(shelvesAtom);

                    const latestModels =
                        store.get(shelfModelsAtom);

                    const latestLocations =
                        store.get(mapLocationsAtom);

                    const latestTasks =
                        store.get(transportTasksAtom);

                    const existingShelf =
                        latestShelves.find(
                            (item) =>
                                item.code === shelf.code
                        );

                    if (!existingShelf) {
                        setSubmissionError(
                            "This rack no longer exists. Reopen the rack management dialog."
                        );

                        return false;
                    }

                    const finalData: FormValues = {
                        code: shelf.code,
                        model: data.model,
                        enabled: data.enabled,
                        locationCode: normalizeCode(
                            data.locationCode
                        ),
                    };

                    const latestValidation =
                        validateRackConfiguration(
                            finalData,
                            shelf,
                            latestShelves,
                            latestModels,
                            latestLocations,
                            latestTasks
                        );

                    if (!latestValidation.valid) {
                        const message =
                            latestValidation.errors[0] ??
                            "Resolve all configuration conflicts before saving.";

                        setSubmissionError(message);

                        setError("root", {
                            type: "rack-validation",
                            message,
                        });

                        return false;
                    }

                    /*
                     * Preserve all existing rack properties.
                     * Update only the editable configuration.
                     */

                    const updatedShelf: ShelfMapElementModel = {
                        ...existingShelf,

                        code: existingShelf.code,

                        model: finalData.model,

                        enabled: finalData.enabled,

                        locationCode:
                            finalData.locationCode || null,
                    };

                    /*
                     * Update only the affected rack.
                     * Preserve every other warehouse record.
                     */

                    store.set(
                        shelvesAtom,
                        (previousShelves) =>
                            previousShelves.map(
                                (item) =>
                                    item.code === shelf.code
                                        ? updatedShelf
                                        : item
                            )
                    );

                    savedRef.current = true;
                    setSaved(true);

                    return true;
                },
                [
                    shelf,
                    store,
                    setError,
                ]
            );


            /* =============================================
               20. SAFE IMPERATIVE SUBMISSION

               Return true only after a successful update.
               ============================================= */

            const submitForm = useCallback(
                async (): Promise<boolean> => {
                    if (
                        submissionLock.current ||
                        savedRef.current
                    ) {
                        return false;
                    }

                    submissionLock.current = true;

                    setSubmissionError(null);
                    clearErrors("root");

                    let success = false;

                    try {
                        /*
                         * The rack code is immutable.
                         */

                        setValue("code", shelf.code, {
                            shouldValidate: false,
                        });

                        await handleSubmit(
                            async (data) => {
                                success =
                                    await saveConfiguration(
                                        data
                                    );
                            },

                            () => {
                                setSubmissionError(
                                    "Review the rack configuration fields and correct the validation errors."
                                );

                                success = false;
                            }
                        )();

                        return success;

                    } catch (error) {
                        console.error(
                            "[WCM Intelligence] Rack configuration failed.",
                            error
                        );

                        setSubmissionError(
                            error instanceof Error
                                ? error.message
                                : "An unexpected rack configuration error occurred."
                        );

                        return false;

                    } finally {
                        submissionLock.current = false;
                    }
                },
                [
                    shelf.code,
                    clearErrors,
                    setValue,
                    handleSubmit,
                    saveConfiguration,
                ]
            );


            /* =============================================
               21. PARENT DIALOG CONTRACT
               ============================================= */

            useImperativeHandle(
                ref,
                () => ({
                    submit: submitForm,
                }),
                [submitForm]
            );


            /* =============================================
               22. MAIN CONFIGURATION INTERFACE
               ============================================= */

            return (
                <FormProvider {...methods}>
                    <Box
                        component="form"
                        noValidate
                        aria-busy={isSubmitting}
                        onSubmit={(event) => {
                            /*
                             * ShelfEditionDialog controls
                             * the submit-and-close workflow.
                             */

                            event.preventDefault();
                        }}
                    >
                        <Stack spacing={2.25}>

                            {/* CONFIGURATION HEADER */}

                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1.25}
                            >
                                <Box
                                    sx={{
                                        width: 46,
                                        height: 46,
                                        display: "grid",
                                        placeItems: "center",
                                        flexShrink: 0,
                                        borderRadius: 2.5,
                                        color: colors.rack,
                                        bgcolor: alpha(
                                            colors.rack,
                                            0.1
                                        ),
                                    }}
                                >
                                    <WarehouseRounded />
                                </Box>

                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography
                                        variant="subtitle1"
                                        fontWeight={800}
                                    >
                                        Rack Configuration
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Manage storage infrastructure
                                        and location assignments.
                                    </Typography>
                                </Box>

                                <Chip
                                    size="small"
                                    label="Edit mode"
                                    color="primary"
                                    variant="outlined"
                                />
                            </Stack>


                            {/* FEEDBACK MESSAGE */}

                            {feedbackMessage && (
                                <Alert
                                    severity="info"
                                    variant="outlined"
                                    onClose={() => {
                                        setFeedbackMessage(null);
                                    }}
                                    sx={{ borderRadius: 2 }}
                                >
                                    {feedbackMessage}
                                </Alert>
                            )}


                            {/* RACK IDENTIFICATION */}

                            <ConfigurationSection
                                title="Rack identification"
                                description="Unique rack code and model configuration"
                                icon={<QrCode2Rounded />}
                                color={colors.primary}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                >
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                        fontWeight={700}
                                    >
                                        Warehouse rack identifier
                                    </Typography>

                                    <Chip
                                        size="small"
                                        icon={<LockRounded />}
                                        label="Locked"
                                    />
                                </Stack>

                                <TextField
                                    label="Rack code"
                                    variant="outlined"
                                    size="small"
                                    slotProps={textFieldSlotProps}
                                    fullWidth
                                    required
                                    error={Boolean(errors.code)}
                                    helperText={
                                        errors.code?.message ??
                                        "The rack identifier cannot be changed."
                                    }
                                    {...register("code")}
                                    InputProps={{
                                        readOnly: true,
                                    }}
                                />

                                <FormControl
                                    fullWidth
                                    variant="outlined"
                                    size="small"
                                    required
                                    disabled={busy}
                                    error={Boolean(errors.model)}
                                >
                                    <InputLabel id={modelLabelId}>
                                        Rack model
                                    </InputLabel>

                                    <Controller
                                        name="model"
                                        control={control}
                                        render={({ field }) => (
                                            <Select
                                                {...field}
                                                labelId={modelLabelId}
                                                label="Rack model"
                                                value={field.value ?? ""}
                                            >
                                                {field.value &&
                                                    !shelfModels.includes(
                                                        field.value
                                                    ) && (
                                                        <MenuItem
                                                            value={field.value}
                                                            disabled
                                                        >
                                                            {field.value}{" "}
                                                            (Unavailable)
                                                        </MenuItem>
                                                    )}

                                                {shelfModels.map(
                                                    (model) => (
                                                        <MenuItem
                                                            key={model}
                                                            value={model}
                                                        >
                                                            {model}
                                                        </MenuItem>
                                                    )
                                                )}
                                            </Select>
                                        )}
                                    />

                                    <FormHelperText>
                                        {errors.model?.message ??
                                            "Select a recognized warehouse rack model."}
                                    </FormHelperText>
                                </FormControl>

                                {shelfModels.length === 0 && (
                                    <Alert
                                        severity="warning"
                                        variant="outlined"
                                    >
                                        No rack models are currently
                                        available in the warehouse
                                        master data.
                                    </Alert>
                                )}

                                {modelChanged && (
                                    <Alert
                                        severity="warning"
                                        variant="outlined"
                                    >
                                        Rack model changes may affect
                                        storage location compatibility.
                                        Verify the physical rack model
                                        before saving.
                                    </Alert>
                                )}
                            </ConfigurationSection>


                            {/* OPERATIONAL STATUS */}

                            <ConfigurationSection
                                title="Operational status"
                                description="Configure whether this rack is enabled"
                                icon={
                                    currentEnabled
                                        ? <CheckCircleOutlineRounded />
                                        : <BlockRounded />
                                }
                                color={
                                    currentEnabled
                                        ? colors.success
                                        : colors.warning
                                }
                            >
                                <Paper
                                    variant="outlined"
                                    elevation={0}
                                    sx={{
                                        p: 1.5,
                                        borderRadius: 2,
                                        bgcolor: alpha(
                                            currentEnabled
                                                ? colors.success
                                                : colors.warning,
                                            0.045
                                        ),
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        spacing={1}
                                    >
                                        <Box sx={{ flex: 1 }}>
                                            <Typography
                                                variant="body2"
                                                fontWeight={800}
                                            >
                                                {currentEnabled
                                                    ? "Rack enabled"
                                                    : "Rack disabled"}
                                            </Typography>

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                {currentEnabled
                                                    ? "The rack is configured as enabled."
                                                    : "The rack is configured as disabled."}
                                            </Typography>
                                        </Box>

                                        <Controller
                                            name="enabled"
                                            control={control}
                                            render={({ field }) => (
                                                <FormControlLabel
                                                    sx={{ m: 0 }}
                                                    label="Enabled"
                                                    labelPlacement="start"
                                                    control={
                                                        <Switch
                                                            name={field.name}
                                                            checked={field.value}
                                                            disabled={busy}
                                                            onBlur={field.onBlur}
                                                            onChange={(
                                                                _event,
                                                                checked
                                                            ) => {
                                                                field.onChange(
                                                                    checked
                                                                );
                                                            }}
                                                            color="success"
                                                        />
                                                    }
                                                />
                                            )}
                                        />
                                    </Stack>
                                </Paper>

                                {statusChanged && (
                                    <Alert
                                        severity="info"
                                        variant="outlined"
                                    >
                                        Operational status will change
                                        from{" "}
                                        {currentShelf?.enabled
                                            ? "Enabled"
                                            : "Disabled"}{" "}
                                        to{" "}
                                        {currentEnabled
                                            ? "Enabled"
                                            : "Disabled"}.
                                    </Alert>
                                )}

                                {!currentEnabled &&
                                    inventorySummary.records > 0 && (
                                        <Alert
                                            severity="warning"
                                            variant="outlined"
                                        >
                                            This rack contains associated
                                            inventory. Disabling the rack
                                            does not remove its inventory
                                            records.
                                        </Alert>
                                    )}
                            </ConfigurationSection>


                            {/* LOCATION ASSIGNMENT */}

                            <ConfigurationSection
                                title="Storage location assignment"
                                description="Assign the rack to a mapped warehouse location"
                                icon={<LocationOnRounded />}
                                color={colors.location}
                            >
                                <Box
                                    sx={{
                                        display: "grid",
                                        gridTemplateColumns:
                                            "minmax(0, 1fr) auto minmax(0, 1fr)",
                                        alignItems: "center",
                                        gap: 1,
                                    }}
                                >
                                    <Paper
                                        variant="outlined"
                                        elevation={0}
                                        sx={{
                                            p: 1.25,
                                            borderRadius: 2,
                                            bgcolor: colors.background,
                                            minWidth: 0,
                                        }}
                                    >
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            Current location
                                        </Typography>

                                        <Typography
                                            variant="body2"
                                            fontWeight={800}
                                            sx={{
                                                overflowWrap: "anywhere",
                                            }}
                                        >
                                            {displayValue(
                                                currentLocationCode,
                                                "Unassigned"
                                            )}
                                        </Typography>
                                    </Paper>

                                    <ArrowForwardRounded
                                        sx={{
                                            color: locationChanged
                                                ? colors.location
                                                : "text.disabled",
                                        }}
                                    />

                                    <Paper
                                        variant="outlined"
                                        elevation={0}
                                        sx={{
                                            p: 1.25,
                                            borderRadius: 2,
                                            minWidth: 0,
                                            borderColor: alpha(
                                                colors.location,
                                                0.35
                                            ),
                                            bgcolor: alpha(
                                                colors.location,
                                                0.045
                                            ),
                                        }}
                                    >
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            Proposed location
                                        </Typography>

                                        <Typography
                                            variant="body2"
                                            fontWeight={800}
                                            color={colors.location}
                                            sx={{
                                                overflowWrap: "anywhere",
                                            }}
                                        >
                                            {displayValue(
                                                proposedLocationCode,
                                                "Unassigned"
                                            )}
                                        </Typography>
                                    </Paper>
                                </Box>

                                <Box
                                    component="fieldset"
                                    disabled={busy}
                                    sx={{
                                        border: 0,
                                        p: 0,
                                        m: 0,
                                        minWidth: 0,
                                    }}
                                >
                                    <LocationAutocomplete
                                        label="Assigned storage location"
                                        required={false}
                                        locations={locations}
                                    />
                                </Box>

                                {errors.locationCode && (
                                    <FormHelperText error>
                                        {errors.locationCode.message}
                                    </FormHelperText>
                                )}

                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    flexWrap="wrap"
                                    gap={1}
                                >
                                    <FormControlLabel
                                        sx={{ m: 0 }}
                                        control={
                                            <Switch
                                                size="small"
                                                checked={
                                                    mapSelectionEnabled
                                                }
                                                disabled={busy}
                                                onChange={(
                                                    _event,
                                                    checked
                                                ) => {
                                                    setMapSelectionEnabled(
                                                        checked
                                                    );
                                                }}
                                            />
                                        }
                                        label={
                                            <Typography variant="caption">
                                                Select from map
                                            </Typography>
                                        }
                                    />

                                    <Button
                                        size="small"
                                        color="warning"
                                        disabled={
                                            busy ||
                                            !proposedLocationCode
                                        }
                                        startIcon={
                                            <LocationOffRounded />
                                        }
                                        onClick={handleClearLocation}
                                        sx={{
                                            textTransform: "none",
                                        }}
                                    >
                                        Clear assignment
                                    </Button>
                                </Stack>

                                {mapSelectionEnabled && (
                                    <Alert
                                        severity="info"
                                        variant="outlined"
                                        sx={{ borderRadius: 2 }}
                                    >
                                        Select an eligible storage
                                        location on the warehouse map
                                        to populate this field.
                                    </Alert>
                                )}

                                {!proposedLocationCode && (
                                    <Alert
                                        severity="warning"
                                        variant="outlined"
                                    >
                                        The rack will have no assigned
                                        storage location after saving.
                                    </Alert>
                                )}

                                {proposedLocationCode &&
                                    !proposedLocation && (
                                        <Alert
                                            severity="error"
                                            variant="outlined"
                                        >
                                            The proposed location was
                                            not found on the warehouse
                                            map.
                                        </Alert>
                                    )}

                                {proposedLocation?.enabled === false && (
                                    <Alert
                                        severity={
                                            locationChanged
                                                ? "error"
                                                : "warning"
                                        }
                                        variant="outlined"
                                    >
                                        The selected storage location
                                        is disabled.
                                    </Alert>
                                )}

                                {destinationRack && (
                                    <Alert
                                        severity="error"
                                        variant="outlined"
                                    >
                                        Location {proposedLocationCode}{" "}
                                        is already assigned to rack{" "}
                                        {destinationRack.code}.
                                    </Alert>
                                )}

                                {destinationTasks.length > 0 && (
                                    <Alert
                                        severity="error"
                                        variant="outlined"
                                    >
                                        {destinationTasks.length}{" "}
                                        transport task(s) reference
                                        this destination.
                                    </Alert>
                                )}

                                {proposedLocation &&
                                    proposedLocation.enabled &&
                                    !destinationRack &&
                                    destinationTasks.length === 0 && (
                                        <Alert
                                            severity="success"
                                            variant="outlined"
                                        >
                                            No occupancy or destination
                                            transport conflicts were
                                            detected for this location.
                                        </Alert>
                                    )}

                                {locationChanged && (
                                    <Alert
                                        severity="warning"
                                        variant="outlined"
                                    >
                                        This changes the recorded rack
                                        assignment. It does not
                                        physically move the rack or
                                        create a transport task.
                                    </Alert>
                                )}
                            </ConfigurationSection>


                            {/* INVENTORY EXPOSURE */}

                            <ConfigurationSection
                                title="Inventory exposure"
                                description="Inventory associated with this rack"
                                icon={<Inventory2Rounded />}
                                color={colors.success}
                            >
                                <Box
                                    sx={{
                                        display: "grid",
                                        gridTemplateColumns: {
                                            xs: "repeat(2, minmax(0, 1fr))",
                                            sm: "repeat(3, minmax(0, 1fr))",
                                        },
                                        gap: 1,
                                    }}
                                >
                                    <OperationalMetric
                                        label="Inventory records"
                                        value={inventorySummary.records}
                                        icon={<Inventory2Rounded />}
                                        color={colors.primary}
                                    />

                                    <OperationalMetric
                                        label="Unique materials"
                                        value={inventorySummary.materials}
                                        icon={<CategoryRounded />}
                                        color={colors.rack}
                                    />

                                    <OperationalMetric
                                        label="Recorded quantity"
                                        value={formatQuantity(
                                            inventorySummary.totalQuantity
                                        )}
                                        icon={<WarehouseRounded />}
                                        color={colors.success}
                                    />
                                </Box>

                                {inventorySummary.records > 0 &&
                                    locationChanged && (
                                        <Alert
                                            severity="warning"
                                            variant="outlined"
                                        >
                                            This rack has associated
                                            inventory. Changing its
                                            location will change the
                                            recorded storage position
                                            of the rack and may affect
                                            inventory location reporting.
                                        </Alert>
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
                                        inventory record(s) contain
                                        invalid quantities and were
                                        excluded from the total.
                                    </Alert>
                                )}

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Recorded quantity is an aggregate
                                    of inventory quantities without
                                    unit-of-measure conversion.
                                </Typography>
                            </ConfigurationSection>


                            {/* TRANSPORT PROTECTION */}

                            <ConfigurationSection
                                title="Transport protection"
                                description="Review rack and destination transport associations"
                                icon={<LocalShippingRounded />}
                                color={
                                    rackTasks.length > 0
                                        ? colors.warning
                                        : colors.success
                                }
                            >
                                <Box
                                    sx={{
                                        display: "grid",
                                        gridTemplateColumns:
                                            "repeat(2, minmax(0, 1fr))",
                                        gap: 1,
                                    }}
                                >
                                    <OperationalMetric
                                        label="Rack transport tasks"
                                        value={rackTasks.length}
                                        icon={<LocalShippingRounded />}
                                        color={
                                            rackTasks.length > 0
                                                ? colors.warning
                                                : colors.success
                                        }
                                    />

                                    <OperationalMetric
                                        label="Destination tasks"
                                        value={destinationTasks.length}
                                        icon={<LocationOnRounded />}
                                        color={
                                            destinationTasks.length > 0
                                                ? colors.error
                                                : colors.success
                                        }
                                    />
                                </Box>

                                {rackTasks.length > 0 &&
                                    configurationChanged && (
                                        <Alert
                                            severity="error"
                                            variant="outlined"
                                        >
                                            Configuration changes are
                                            blocked while transport
                                            tasks remain associated
                                            with this rack.
                                        </Alert>
                                    )}

                                {rackTasks.length === 0 &&
                                    destinationTasks.length === 0 && (
                                        <Alert
                                            severity="success"
                                            variant="outlined"
                                        >
                                            No rack or destination
                                            transport associations
                                            were detected.
                                        </Alert>
                                    )}

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Task counts are based on records
                                    currently available in the
                                    warehouse store.
                                </Typography>
                            </ConfigurationSection>


                            {/* CONFIGURATION VALIDATION */}

                            <ConfigurationSection
                                title="Configuration validation"
                                description="Warehouse data integrity and assignment checks"
                                icon={<ShieldRounded />}
                                color={readinessColor}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                >
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                        fontWeight={700}
                                    >
                                        Validation progress
                                    </Typography>

                                    <Chip
                                        size="small"
                                        label={
                                            `${passedChecks}/${validation.checks.length} passed`
                                        }
                                        sx={{
                                            color: readinessColor,
                                            bgcolor: alpha(
                                                readinessColor,
                                                0.1
                                            ),
                                            fontWeight: 750,
                                        }}
                                    />
                                </Stack>

                                <LinearProgress
                                    variant="determinate"
                                    value={validationProgress}
                                    aria-label="Rack configuration validation"
                                    sx={{
                                        height: 7,
                                        borderRadius: 10,
                                        bgcolor: alpha(
                                            readinessColor,
                                            0.12
                                        ),

                                        "& .MuiLinearProgress-bar": {
                                            bgcolor: readinessColor,
                                            borderRadius: 10,
                                        },
                                    }}
                                />

                                <Stack spacing={0.25}>
                                    {validation.checks.map(
                                        (check) => (
                                            <ValidationCheck
                                                key={check.id}
                                                check={check}
                                            />
                                        )
                                    )}
                                </Stack>
                            </ConfigurationSection>


                            {/* SUBMISSION ERROR */}

                            {submissionError && (
                                <Alert
                                    severity="error"
                                    variant="outlined"
                                    onClose={() => {
                                        setSubmissionError(null);
                                        clearErrors("root");
                                    }}
                                    sx={{ borderRadius: 2 }}
                                >
                                    <Typography
                                        variant="body2"
                                        fontWeight={800}
                                    >
                                        Rack configuration blocked
                                    </Typography>

                                    <Typography variant="caption">
                                        {submissionError}
                                    </Typography>
                                </Alert>
                            )}


                            {/* SAVE PROGRESS */}

                            {isSubmitting && (
                                <Paper
                                    variant="outlined"
                                    elevation={0}
                                    role="status"
                                    sx={{
                                        p: 1.75,
                                        borderRadius: 2,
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
                                                Checking current warehouse
                                                records before saving.
                                            </Typography>
                                        </Box>
                                    </Stack>
                                </Paper>
                            )}


                            {/* CONFIGURATION READINESS */}

                            {!isSubmitting && (
                                <Alert
                                    severity={
                                        saved || validation.valid
                                            ? "success"
                                            : failedChecks > 0
                                                ? "error"
                                                : "warning"
                                    }
                                    variant="outlined"
                                    sx={{ borderRadius: 2 }}
                                >
                                    <Typography
                                        variant="body2"
                                        fontWeight={800}
                                    >
                                        {saved
                                            ? "Rack configuration saved"
                                            : validation.valid
                                                ? "Ready to save configuration"
                                                : "Configuration requires attention"}
                                    </Typography>

                                    <Typography variant="caption">
                                        {saved
                                            ? "The rack record has been updated in the current warehouse store."
                                            : validation.valid
                                                ? "All implemented configuration checks passed."
                                                : "Resolve the failed or incomplete validation checks before saving."}
                                    </Typography>
                                </Alert>
                            )}


                            {/* CONFIGURATION STATUS FOOTER */}

                            <Paper
                                variant="outlined"
                                elevation={0}
                                sx={{
                                    p: 1.25,
                                    borderRadius: 2,
                                    bgcolor: colors.background,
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
                                        spacing={0.75}
                                    >
                                        <Box
                                            sx={{
                                                width: 8,
                                                height: 8,
                                                borderRadius: "50%",
                                                bgcolor: saved
                                                    ? colors.success
                                                    : isDirty
                                                        ? colors.warning
                                                        : "text.disabled",
                                            }}
                                        />

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {saved
                                                ? "Saved"
                                                : isDirty
                                                    ? "Unsaved changes"
                                                    : "No changes made"}
                                        </Typography>
                                    </Stack>

                                    <Button
                                        size="small"
                                        color="inherit"
                                        disabled={busy}
                                        startIcon={<RestartAltRounded />}
                                        onClick={
                                            handleRestoreConfiguration
                                        }
                                        sx={{
                                            textTransform: "none",
                                        }}
                                    >
                                        Restore configuration
                                    </Button>
                                </Stack>
                            </Paper>


                            {/* OPERATIONAL NOTICE */}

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
                                        flexShrink: 0,
                                    }}
                                />

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Rack configuration changes update
                                    warehouse records. Verify physical
                                    rack placement, storage compatibility,
                                    inventory and applicable operational
                                    procedures before saving.
                                </Typography>
                            </Stack>

                        </Stack>
                    </Box>
                </FormProvider>
            );
        }
    );