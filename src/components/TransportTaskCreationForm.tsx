import {
    Alert,
    Box,
    Chip,
    CircularProgress,
    Divider,
    Paper,
    Stack,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import {
    Inventory2Rounded,
    LocationOnRounded,
    ArrowDownwardRounded,
    CheckCircleOutlineRounded,
    WarningAmberRounded,
    RadioButtonUncheckedRounded,
    ShieldRounded,
    MapRounded,
    LocalShippingRounded,
    LockRounded,
    InfoOutlined,
} from "@mui/icons-material";

import {
    useForm,
    FormProvider,
    useWatch,
} from "react-hook-form";

import { yupResolver } from "@hookform/resolvers/yup";

import * as yup from "yup";

import {
    mapLocationsAtom,
    shelvesAtom,
    transportTasksAtom,
} from "../store";

import {
    useAtomValue,
    useStore,
} from "jotai";

import {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from "react";

import { createNew } from "../types/transportTask";

import {
    customEventTypes,
    transportTaskStatuses,
} from "../types/enums";

import { LocationAutocomplete } from "./LocationAutocomplete";
import { ShelfAutocomplete } from "./ShelfAutocomplete";


/* =========================================================
   WCM INTELLIGENCE
   TRANSPORT TASK CREATION FORM

   Warehouse movement validation
   Map-based selection
   Rack availability
   Destination availability
   Transport conflict detection
   Duplicate submission protection
   ========================================================= */


/* =========================================================
   1. FORM VALIDATION SCHEMA
   ========================================================= */

const schema = yup.object({
    shelfCode: yup
        .string()
        .trim()
        .required(
            "Select a rack from the list or warehouse map."
        )
        .max(
            50,
            "Rack code cannot exceed 50 characters."
        ),

    locationCode: yup
        .string()
        .trim()
        .required(
            "Select a destination from the list or warehouse map."
        )
        .max(
            50,
            "Location code cannot exceed 50 characters."
        ),
}).required();

type FormValues = yup.InferType<typeof schema>;


/* =========================================================
   2. COMPONENT TYPES
   ========================================================= */

interface Props {
    shelfCode?: string;
    toLocationCode?: string;
}

interface TransportFormHandle {
    submit: () => Promise<boolean>;
}

type ValidationStatus =
    | "passed"
    | "failed"
    | "pending";

interface MovementCheck {
    id: string;
    label: string;
    description: string;
    status: ValidationStatus;
}

interface MovementValidation {
    valid: boolean;
    checks: MovementCheck[];
    errors: string[];
}


/* =========================================================
   3. EXISTING STORE TYPES

   Derive types from the existing atoms instead of
   introducing duplicate warehouse data models.
   ========================================================= */

type LocationList = ReturnType<
    typeof mapLocationsAtom.read
>;

type ShelfList = ReturnType<
    typeof shelvesAtom.read
>;

type TransportTaskList = ReturnType<
    typeof transportTasksAtom.read
>;


/* =========================================================
   4. GENERAL UTILITIES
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


function isActiveTransportStatus(
    status: number
): boolean {
    return (
        status === transportTaskStatuses.pending ||
        status === transportTaskStatuses.executing ||
        status === transportTaskStatuses.renewable ||
        status === transportTaskStatuses.exceptional
    );
}


function getValidationStatus(
    ready: boolean,
    passed: boolean
): ValidationStatus {
    if (!ready) {
        return "pending";
    }

    return passed
        ? "passed"
        : "failed";
}


/* =========================================================
   5. WAREHOUSE MOVEMENT VALIDATION

   This function validates against the current
   warehouse data supplied by the Jotai store.
   ========================================================= */

function validateMovement(
    rawShelfCode: string,
    rawLocationCode: string,
    shelves: ShelfList,
    locations: LocationList,
    tasks: TransportTaskList
): MovementValidation {

    const shelfCode = normalizeCode(
        rawShelfCode
    );

    const locationCode = normalizeCode(
        rawLocationCode
    );

    const hasShelfCode = Boolean(
        shelfCode
    );

    const hasLocationCode = Boolean(
        locationCode
    );

    const shelf = shelves.find(
        (item) => item.code === shelfCode
    );

    const destination = locations.find(
        (item) => item.code === locationCode
    );

    const activeTasks = tasks.filter(
        (task) =>
            isActiveTransportStatus(task.status)
    );

    const rackConflict = activeTasks.find(
        (task) =>
            task.shelfCode === shelfCode
    );

    const destinationConflict = activeTasks.find(
        (task) =>
            task.endLocationCode === locationCode
    );

    const occupyingRack = shelves.find(
        (item) =>
            item.locationCode === locationCode &&
            item.code !== shelfCode
    );

    const sameLocation = Boolean(
        shelf &&
        destination &&
        shelf.locationCode === locationCode
    );

    const checks: MovementCheck[] = [
        {
            id: "rack-exists",

            label: "Source rack exists",

            description: shelf
                ? `Rack ${shelf.code} was found.`
                : "Select an existing warehouse rack.",

            status: getValidationStatus(
                hasShelfCode,
                Boolean(shelf)
            ),
        },

        {
            id: "rack-enabled",

            label: "Source rack is enabled",

            description: shelf?.enabled
                ? "The selected rack is operational."
                : "Disabled racks cannot be transported.",

            status: getValidationStatus(
                Boolean(shelf),
                Boolean(shelf?.enabled)
            ),
        },

        {
            id: "destination-exists",

            label: "Destination exists",

            description: destination
                ? `Location ${destination.code} was found.`
                : "Select a mapped warehouse location.",

            status: getValidationStatus(
                hasLocationCode,
                Boolean(destination)
            ),
        },

        {
            id: "destination-enabled",

            label: "Destination is enabled",

            description: destination?.enabled
                ? "The destination is operational."
                : "Disabled locations cannot receive racks.",

            status: getValidationStatus(
                Boolean(destination),
                Boolean(destination?.enabled)
            ),
        },

        {
            id: "destination-occupancy",

            label: "Destination is unoccupied",

            description: occupyingRack
                ? `Occupied by rack ${occupyingRack.code}.`
                : "No other rack is assigned to this destination.",

            status: getValidationStatus(
                Boolean(destination),
                !occupyingRack
            ),
        },

        {
            id: "rack-conflict",

            label: "No conflicting rack tasks",

            description: rackConflict
                ? `Conflicting task: ${rackConflict.code}.`
                : "No active transport task was found for this rack.",

            status: getValidationStatus(
                Boolean(shelf),
                !rackConflict
            ),
        },

        {
            id: "destination-conflict",

            label: "No destination reservation conflicts",

            description: destinationConflict
                ? `Reserved by task ${destinationConflict.code}.`
                : "No active incoming task was found.",

            status: getValidationStatus(
                Boolean(destination),
                !destinationConflict
            ),
        },

        {
            id: "different-location",

            label: "Source and destination are different",

            description: sameLocation
                ? "The rack is already assigned to this location."
                : "The destination differs from the current rack location.",

            status: getValidationStatus(
                Boolean(shelf && destination),
                !sameLocation
            ),
        },
    ];

    const errors = checks
        .filter(
            (check) =>
                check.status === "failed"
        )
        .map(
            (check) =>
                check.description
        );

    const valid =
        hasShelfCode &&
        hasLocationCode &&
        checks.every(
            (check) =>
                check.status === "passed"
        );

    return {
        valid,
        checks,
        errors,
    };
}


/* =========================================================
   6. MAP EVENT UTILITIES
   ========================================================= */

function getEventCode(
    event: Event
): string {

    if (!(event instanceof CustomEvent)) {
        return "";
    }

    const detail: unknown = event.detail;

    if (
        typeof detail !== "object" ||
        detail === null ||
        !("code" in detail)
    ) {
        return "";
    }

    return normalizeCode(detail.code);
}


/* =========================================================
   7. VALIDATION CHECK COMPONENT
   ========================================================= */

function ValidationCheck({
    check,
}: {
    check: MovementCheck;
}) {

    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const color =
        check.status === "passed"
            ? (
                darkMode
                    ? "#34D399"
                    : "#059669"
            )
            : check.status === "failed"
                ? (
                    darkMode
                        ? "#F87171"
                        : "#DC2626"
                )
                : (
                    darkMode
                        ? "#94A3B8"
                        : "#64748B"
                );

    return (
        <Stack
            direction="row"
            alignItems="flex-start"
            spacing={1.25}
            sx={{
                p: 1.15,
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
                    mt: 0.1,
                    flexShrink: 0,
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
                    color={
                        check.status === "failed"
                            ? color
                            : "text.primary"
                    }
                >
                    {check.label}
                </Typography>

                <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                        overflowWrap: "anywhere",
                    }}
                >
                    {check.description}
                </Typography>
            </Box>

            <Typography
                variant="caption"
                fontWeight={750}
                color={color}
                sx={{
                    flexShrink: 0,
                }}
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
   8. MAIN TRANSPORT CREATION FORM
   ========================================================= */

export const TransportTaskCreationForm =
    forwardRef<TransportFormHandle, Props>(
        function TransportTaskCreationForm(
            props,
            ref
        ) {

            const {
                shelfCode,
                toLocationCode,
            } = props;

            const theme = useTheme();

            const darkMode =
                theme.palette.mode === "dark";

            const store = useStore();

            const locations = useAtomValue(
                mapLocationsAtom
            );

            const shelves = useAtomValue(
                shelvesAtom
            );

            const tasks = useAtomValue(
                transportTasksAtom
            );

            const submissionLock = useRef(false);

            const taskCreatedRef = useRef(false);

            const [taskCreated, setTaskCreated] =
                useState(false);

            const [submissionError, setSubmissionError] =
                useState<string | null>(null);

            const [mapSelectionMessage, setMapSelectionMessage] =
                useState<string | null>(null);


            /* =============================================
               9. ENTERPRISE THEME
               ============================================= */

            const colors = {
                surface: darkMode
                    ? "#111C30"
                    : "#FFFFFF",

                background: darkMode
                    ? "#0B1220"
                    : "#F8FAFC",

                border: darkMode
                    ? "#334155"
                    : "#E2E8F0",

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

                error: darkMode
                    ? "#F87171"
                    : "#DC2626",
            };


            /* =============================================
               10. REACT HOOK FORM
               ============================================= */

            const methods = useForm<FormValues>({
                resolver: yupResolver(schema),

                mode: "onChange",

                reValidateMode: "onChange",

                defaultValues: {
                    shelfCode: shelfCode ?? "",

                    locationCode:
                        toLocationCode ?? "",
                },
            });

            const {
                control,
                handleSubmit,
                setValue,
                setError,
                clearErrors,
                formState: {
                    isSubmitting,
                },
            } = methods;


            /* =============================================
               11. LIVE FORM VALUES
               ============================================= */

            const watchedShelfCode = useWatch({
                control,
                name: "shelfCode",
            });

            const watchedLocationCode = useWatch({
                control,
                name: "locationCode",
            });

            const selectedShelfCode =
                normalizeCode(
                    shelfCode ?? watchedShelfCode
                );

            const selectedLocationCode =
                normalizeCode(
                    toLocationCode ??
                    watchedLocationCode
                );


            /* =============================================
               12. SELECTED WAREHOUSE RECORDS
               ============================================= */

            const selectedShelf = useMemo(
                () =>
                    shelves.find(
                        (item) =>
                            item.code ===
                            selectedShelfCode
                    ),
                [
                    shelves,
                    selectedShelfCode,
                ]
            );

            const selectedLocation = useMemo(
                () =>
                    locations.find(
                        (item) =>
                            item.code ===
                            selectedLocationCode
                    ),
                [
                    locations,
                    selectedLocationCode,
                ]
            );


            /* =============================================
               13. LIVE MOVEMENT VALIDATION
               ============================================= */

            const validation = useMemo(
                () =>
                    validateMovement(
                        selectedShelfCode,
                        selectedLocationCode,
                        shelves,
                        locations,
                        tasks
                    ),
                [
                    selectedShelfCode,
                    selectedLocationCode,
                    shelves,
                    locations,
                    tasks,
                ]
            );

            const passedChecks =
                validation.checks.filter(
                    (check) =>
                        check.status === "passed"
                ).length;

            const failedChecks =
                validation.checks.filter(
                    (check) =>
                        check.status === "failed"
                ).length;

            const totalChecks =
                validation.checks.length;

            const validationProgress =
                totalChecks > 0
                    ? Math.round(
                        (
                            passedChecks /
                            totalChecks
                        ) * 100
                    )
                    : 0;


            /* =============================================
               14. MAP-BASED RACK AND LOCATION SELECTION

               Preserve the original custom window events.

               Update the form directly from event handlers
               instead of using intermediate React state
               and a second effect.
               ============================================= */

            useEffect(() => {

                const handleLocationEvent = (
                    event: Event
                ) => {

                    if (
                        submissionLock.current ||
                        taskCreatedRef.current ||
                        toLocationCode
                    ) {
                        return;
                    }

                    const code = getEventCode(
                        event
                    );

                    if (!code) {
                        return;
                    }

                    const currentLocations =
                        store.get(mapLocationsAtom);

                    const exists =
                        currentLocations.some(
                            (location) =>
                                location.code === code
                        );

                    if (!exists) {
                        setMapSelectionMessage(
                            `Location ${code} is not available in the current warehouse map.`
                        );

                        return;
                    }

                    setValue(
                        "locationCode",
                        code,
                        {
                            shouldValidate: true,
                            shouldDirty: true,
                            shouldTouch: true,
                        }
                    );

                    setSubmissionError(null);

                    setMapSelectionMessage(
                        `Destination ${code} selected from the warehouse map.`
                    );
                };


                const handleShelfEvent = (
                    event: Event
                ) => {

                    if (
                        submissionLock.current ||
                        taskCreatedRef.current ||
                        shelfCode
                    ) {
                        return;
                    }

                    const code = getEventCode(
                        event
                    );

                    if (!code) {
                        return;
                    }

                    const currentShelves =
                        store.get(shelvesAtom);

                    const exists =
                        currentShelves.some(
                            (shelf) =>
                                shelf.code === code
                        );

                    if (!exists) {
                        setMapSelectionMessage(
                            `Rack ${code} is not available in the current warehouse data.`
                        );

                        return;
                    }

                    setValue(
                        "shelfCode",
                        code,
                        {
                            shouldValidate: true,
                            shouldDirty: true,
                            shouldTouch: true,
                        }
                    );

                    setSubmissionError(null);

                    setMapSelectionMessage(
                        `Rack ${code} selected from the warehouse map.`
                    );
                };


                window.addEventListener(
                    customEventTypes.locationSelected,
                    handleLocationEvent
                );

                window.addEventListener(
                    customEventTypes.shelfSelected,
                    handleShelfEvent
                );

                return () => {

                    window.removeEventListener(
                        customEventTypes.locationSelected,
                        handleLocationEvent
                    );

                    window.removeEventListener(
                        customEventTypes.shelfSelected,
                        handleShelfEvent
                    );
                };

            }, [
                shelfCode,
                toLocationCode,
                setValue,
                store,
            ]);


            /* =============================================
               15. SAFE TASK CREATION

               Read the latest store values at submission.

               Do not rely on the task array captured
               during the previous React render.
               ============================================= */

            const createTransportTask = useCallback(
                async (
                    data: FormValues
                ): Promise<boolean> => {

                    const finalShelfCode =
                        normalizeCode(
                            shelfCode ??
                            data.shelfCode
                        );

                    const finalLocationCode =
                        normalizeCode(
                            toLocationCode ??
                            data.locationCode
                        );

                    const currentShelves =
                        store.get(shelvesAtom);

                    const currentLocations =
                        store.get(mapLocationsAtom);

                    const currentTasks =
                        store.get(transportTasksAtom);


                    /* Revalidate immediately before creation */

                    const currentValidation =
                        validateMovement(
                            finalShelfCode,
                            finalLocationCode,
                            currentShelves,
                            currentLocations,
                            currentTasks
                        );

                    if (!currentValidation.valid) {

                        const message =
                            currentValidation.errors[0] ??
                            "Complete all movement requirements before creating the task.";

                        setSubmissionError(
                            message
                        );

                        setError(
                            "root",
                            {
                                type: "movement-validation",
                                message,
                            }
                        );

                        return false;
                    }


                    /* Preserve the original task factory */

                    const newTask = createNew(
                        finalShelfCode,
                        finalLocationCode,
                        currentShelves,
                        currentLocations,
                        currentTasks
                    );

                    if (!newTask) {

                        setSubmissionError(
                            "The transport task could not be generated."
                        );

                        return false;
                    }


                    /* Protect against duplicate task codes */

                    const duplicateCode =
                        currentTasks.some(
                            (task) =>
                                task.code ===
                                newTask.code
                        );

                    if (duplicateCode) {

                        setSubmissionError(
                            `Transport task ${newTask.code} already exists.`
                        );

                        return false;
                    }


                    /* Preserve existing transport tasks */

                    store.set(
                        transportTasksAtom,
                        [
                            ...currentTasks,
                            newTask,
                        ]
                    );

                    taskCreatedRef.current = true;

                    setTaskCreated(true);

                    return true;

                },
                [
                    shelfCode,
                    toLocationCode,
                    store,
                    setError,
                ]
            );


            /* =============================================
               16. IMPERATIVE SUBMISSION

               Return true only when the task was created.

               Do not return a potentially stale isValid
               value from React Hook Form.
               ============================================= */

            const submitForm = useCallback(
                async (): Promise<boolean> => {

                    if (
                        submissionLock.current ||
                        taskCreatedRef.current
                    ) {
                        return false;
                    }

                    submissionLock.current = true;

                    setSubmissionError(null);

                    clearErrors("root");

                    let success = false;

                    try {

                        /*
                         * Preserve values supplied by the
                         * parent dialog even when the
                         * autocomplete controls are disabled.
                         */

                        if (shelfCode) {

                            setValue(
                                "shelfCode",
                                shelfCode,
                                {
                                    shouldValidate: false,
                                }
                            );
                        }

                        if (toLocationCode) {

                            setValue(
                                "locationCode",
                                toLocationCode,
                                {
                                    shouldValidate: false,
                                }
                            );
                        }

                        await handleSubmit(
                            async (data) => {

                                success =
                                    await createTransportTask(
                                        data
                                    );
                            },

                            () => {

                                setSubmissionError(
                                    "Review the required rack and destination fields."
                                );

                                success = false;
                            }
                        )();

                        return success;

                    } catch (error) {

                        console.error(
                            "[WCM Intelligence] Transport task creation failed.",
                            error
                        );

                        const message =
                            error instanceof Error
                                ? error.message
                                : "An unexpected transport operation error occurred.";

                        setSubmissionError(
                            message
                        );

                        return false;

                    } finally {

                        submissionLock.current = false;
                    }

                },
                [
                    clearErrors,
                    createTransportTask,
                    handleSubmit,
                    setValue,
                    shelfCode,
                    toLocationCode,
                ]
            );


            /* =============================================
               17. PRESERVE PARENT DIALOG CONTRACT
               ============================================= */

            useImperativeHandle(
                ref,
                () => ({
                    submit: submitForm,
                }),
                [submitForm]
            );


            /* =============================================
               18. DERIVED INTERFACE STATE
               ============================================= */

            const busy =
                isSubmitting ||
                taskCreated;

            const rackLocked =
                Boolean(shelfCode);

            const destinationLocked =
                Boolean(toLocationCode);

            const readinessColor =
                taskCreated ||
                validation.valid
                    ? colors.success
                    : failedChecks > 0
                        ? colors.error
                        : colors.warning;


            /* =============================================
               19. MAIN FORM INTERFACE
               ============================================= */

            return (
                <FormProvider {...methods}>

                    <Box
                        component="form"
                        noValidate
                        aria-busy={isSubmitting}

                        onSubmit={(event) => {
                            /*
                             * The parent dialog owns the
                             * submit-and-close workflow.
                             *
                             * Prevent native form submission
                             * from bypassing that workflow.
                             */
                            event.preventDefault();
                        }}
                    >
                        <Stack spacing={2}>


                            {/* =============================
                                MOVEMENT CONFIGURATION HEADER
                               ============================= */}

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

                                        color: colors.transport,

                                        bgcolor: alpha(
                                            colors.transport,
                                            0.1
                                        ),
                                    }}
                                >
                                    <LocalShippingRounded />
                                </Box>

                                <Box sx={{ flex: 1 }}>
                                    <Typography
                                        variant="subtitle1"
                                        fontWeight={800}
                                    >
                                        Movement Configuration
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Select and validate a
                                        warehouse movement.
                                    </Typography>
                                </Box>
                            </Stack>


                            {/* =============================
                                MAP SELECTION GUIDANCE
                               ============================= */}

                            <Alert
                                severity="info"
                                variant="outlined"
                                icon={<MapRounded />}

                                sx={{
                                    borderRadius: 2.5,
                                }}
                            >
                                <Typography
                                    variant="body2"
                                    fontWeight={750}
                                >
                                    Interactive warehouse selection
                                </Typography>

                                <Typography variant="caption">
                                    Choose a rack and destination
                                    from the fields below, or
                                    select them directly on the
                                    warehouse map when available.
                                </Typography>
                            </Alert>


                            {/* =============================
                                MAP SELECTION FEEDBACK
                               ============================= */}

                            {mapSelectionMessage && (
                                <Alert
                                    severity="info"
                                    variant="outlined"

                                    onClose={() => {
                                        setMapSelectionMessage(
                                            null
                                        );
                                    }}

                                    sx={{
                                        borderRadius: 2,
                                    }}
                                >
                                    {mapSelectionMessage}
                                </Alert>
                            )}


                            {/* =============================
                                SOURCE RACK
                               ============================= */}

                            <Paper
                                variant="outlined"
                                elevation={0}

                                sx={{
                                    p: 2,

                                    borderRadius: 2.5,

                                    bgcolor: colors.surface,

                                    borderColor: alpha(
                                        colors.primary,
                                        0.25
                                    ),
                                }}
                            >
                                <Stack spacing={1.5}>

                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={1}
                                    >
                                        <Inventory2Rounded
                                            sx={{
                                                color:
                                                    colors.primary,
                                            }}
                                        />

                                        <Typography
                                            variant="subtitle2"
                                            fontWeight={800}
                                            sx={{
                                                flex: 1,
                                            }}
                                        >
                                            Source rack
                                        </Typography>

                                        {rackLocked && (
                                            <Chip
                                                size="small"

                                                icon={
                                                    <LockRounded />
                                                }

                                                label="Preselected"

                                                sx={{
                                                    fontWeight: 700,
                                                }}
                                            />
                                        )}
                                    </Stack>

                                    <ShelfAutocomplete
                                        label="Source rack"
                                        required
                                        disabled={
                                            rackLocked ||
                                            busy
                                        }
                                    />

                                    {selectedShelf && (
                                        <>
                                            <Divider />

                                            <Stack
                                                direction="row"
                                                justifyContent="space-between"
                                                alignItems="center"
                                                spacing={1}
                                            >
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    Current location
                                                </Typography>

                                                <Typography
                                                    variant="body2"
                                                    fontWeight={750}
                                                    sx={{
                                                        overflowWrap:
                                                            "anywhere",
                                                    }}
                                                >
                                                    {
                                                        selectedShelf.locationCode ||
                                                        "Unassigned"
                                                    }
                                                </Typography>
                                            </Stack>

                                            <Stack
                                                direction="row"
                                                justifyContent="space-between"
                                                alignItems="center"
                                            >
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    Rack status
                                                </Typography>

                                                <Chip
                                                    size="small"

                                                    label={
                                                        selectedShelf.enabled
                                                            ? "Enabled"
                                                            : "Disabled"
                                                    }

                                                    color={
                                                        selectedShelf.enabled
                                                            ? "success"
                                                            : "error"
                                                    }

                                                    variant="outlined"
                                                />
                                            </Stack>
                                        </>
                                    )}
                                </Stack>
                            </Paper>


                            {/* =============================
                                MOVEMENT DIRECTION
                               ============================= */}

                            <Box
                                sx={{
                                    display: "flex",
                                    justifyContent: "center",
                                }}
                            >
                                <Box
                                    sx={{
                                        width: 38,
                                        height: 38,

                                        borderRadius: "50%",

                                        display: "grid",
                                        placeItems: "center",

                                        color: colors.transport,

                                        bgcolor: alpha(
                                            colors.transport,
                                            0.1
                                        ),
                                    }}
                                >
                                    <ArrowDownwardRounded />
                                </Box>
                            </Box>


                            {/* =============================
                                DESTINATION LOCATION
                               ============================= */}

                            <Paper
                                variant="outlined"
                                elevation={0}

                                sx={{
                                    p: 2,

                                    borderRadius: 2.5,

                                    bgcolor: colors.surface,

                                    borderColor: alpha(
                                        colors.transport,
                                        0.25
                                    ),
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
                                                color:
                                                    colors.transport,
                                            }}
                                        />

                                        <Typography
                                            variant="subtitle2"
                                            fontWeight={800}
                                            sx={{
                                                flex: 1,
                                            }}
                                        >
                                            Destination location
                                        </Typography>

                                        {destinationLocked && (
                                            <Chip
                                                size="small"

                                                icon={
                                                    <LockRounded />
                                                }

                                                label="Preselected"

                                                sx={{
                                                    fontWeight: 700,
                                                }}
                                            />
                                        )}
                                    </Stack>

                                    <LocationAutocomplete
                                        label="Destination location"
                                        required

                                        disabled={
                                            destinationLocked ||
                                            busy
                                        }

                                        locations={locations}
                                    />

                                    {selectedLocation && (
                                        <>
                                            <Divider />

                                            <Stack
                                                direction="row"
                                                justifyContent="space-between"
                                                alignItems="center"
                                                spacing={1}
                                            >
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    Warehouse area
                                                </Typography>

                                                <Typography
                                                    variant="body2"
                                                    fontWeight={750}
                                                >
                                                    {
                                                        selectedLocation.areaCode ||
                                                        "Not assigned"
                                                    }
                                                </Typography>
                                            </Stack>

                                            <Stack
                                                direction="row"
                                                justifyContent="space-between"
                                                alignItems="center"
                                            >
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    Location status
                                                </Typography>

                                                <Chip
                                                    size="small"

                                                    label={
                                                        selectedLocation.enabled
                                                            ? "Enabled"
                                                            : "Disabled"
                                                    }

                                                    color={
                                                        selectedLocation.enabled
                                                            ? "success"
                                                            : "error"
                                                    }

                                                    variant="outlined"
                                                />
                                            </Stack>
                                        </>
                                    )}
                                </Stack>
                            </Paper>


                            {/* =============================
                                LIVE MOVEMENT VALIDATION
                               ============================= */}

                            <Paper
                                variant="outlined"
                                elevation={0}

                                sx={{
                                    p: 1.75,

                                    borderRadius: 2.5,

                                    bgcolor: colors.surface,

                                    borderColor: colors.border,
                                }}
                            >
                                <Stack spacing={1.5}>

                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={1}
                                    >
                                        <ShieldRounded
                                            sx={{
                                                color:
                                                    readinessColor,
                                            }}
                                        />

                                        <Box
                                            sx={{
                                                flex: 1,
                                            }}
                                        >
                                            <Typography
                                                variant="subtitle2"
                                                fontWeight={800}
                                            >
                                                Pre-dispatch validation
                                            </Typography>

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                Warehouse movement checks
                                            </Typography>
                                        </Box>

                                        <Chip
                                            size="small"

                                            label={
                                                `${passedChecks}/${totalChecks}`
                                            }

                                            sx={{
                                                fontWeight: 800,

                                                color:
                                                    readinessColor,

                                                bgcolor: alpha(
                                                    readinessColor,
                                                    0.1
                                                ),
                                            }}
                                        />
                                    </Stack>


                                    {/* VALIDATION PROGRESS */}

                                    <Box>
                                        <Stack
                                            direction="row"
                                            justifyContent="space-between"
                                            alignItems="center"
                                            sx={{
                                                mb: 0.75,
                                            }}
                                        >
                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                Validation progress
                                            </Typography>

                                            <Typography
                                                variant="caption"
                                                fontWeight={800}
                                                color={
                                                    readinessColor
                                                }
                                            >
                                                {validationProgress}%
                                            </Typography>
                                        </Stack>

                                        <Box
                                            role="progressbar"

                                            aria-label="Movement validation progress"

                                            aria-valuemin={0}

                                            aria-valuemax={100}

                                            aria-valuenow={
                                                validationProgress
                                            }

                                            sx={{
                                                height: 7,

                                                borderRadius: 10,

                                                overflow: "hidden",

                                                bgcolor: alpha(
                                                    readinessColor,
                                                    0.12
                                                ),
                                            }}
                                        >
                                            <Box
                                                sx={{
                                                    height: "100%",

                                                    width:
                                                        `${validationProgress}%`,

                                                    bgcolor:
                                                        readinessColor,

                                                    borderRadius: 10,

                                                    transition:
                                                        "width 180ms ease",
                                                }}
                                            />
                                        </Box>
                                    </Box>

                                    <Divider />


                                    {/* INDIVIDUAL CHECKS */}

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
                                </Stack>
                            </Paper>


                            {/* =============================
                                SUBMISSION ERRORS
                               ============================= */}

                            {submissionError && (
                                <Alert
                                    severity="error"
                                    variant="outlined"

                                    onClose={() => {
                                        setSubmissionError(
                                            null
                                        );

                                        clearErrors("root");
                                    }}

                                    sx={{
                                        borderRadius: 2.5,
                                    }}
                                >
                                    <Typography
                                        variant="body2"
                                        fontWeight={750}
                                    >
                                        Task creation blocked
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                    >
                                        {submissionError}
                                    </Typography>
                                </Alert>
                            )}


                            {/* =============================
                                SUBMISSION PROGRESS
                               ============================= */}

                            {isSubmitting && (
                                <Paper
                                    variant="outlined"
                                    elevation={0}
                                    role="status"

                                    sx={{
                                        p: 1.75,

                                        borderRadius: 2.5,

                                        borderColor: alpha(
                                            colors.transport,
                                            0.25
                                        ),

                                        bgcolor: alpha(
                                            colors.transport,
                                            0.05
                                        ),
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={1.5}
                                    >
                                        <CircularProgress
                                            size={23}

                                            sx={{
                                                color:
                                                    colors.transport,
                                            }}
                                        />

                                        <Box>
                                            <Typography
                                                variant="body2"
                                                fontWeight={750}
                                            >
                                                Creating transport task
                                            </Typography>

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                Validating current
                                                warehouse data.
                                            </Typography>
                                        </Box>
                                    </Stack>
                                </Paper>
                            )}


                            {/* =============================
                                MOVEMENT READINESS
                               ============================= */}

                            {!isSubmitting && (
                                <Alert
                                    severity={
                                        taskCreated ||
                                        validation.valid
                                            ? "success"
                                            : failedChecks > 0
                                                ? "error"
                                                : "warning"
                                    }

                                    variant="outlined"

                                    sx={{
                                        borderRadius: 2.5,
                                    }}
                                >
                                    <Typography
                                        variant="body2"
                                        fontWeight={800}
                                    >
                                        {taskCreated
                                            ? "Transport task created"
                                            : validation.valid
                                                ? "Ready for task creation"
                                                : failedChecks > 0
                                                    ? "Movement requirements not met"
                                                    : "Movement configuration incomplete"}
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                    >
                                        {taskCreated
                                            ? "The transport task has been added to the current warehouse task store."
                                            : validation.valid
                                                ? "All implemented movement checks passed. Review the selections and create the task."
                                                : failedChecks > 0
                                                    ? "Resolve the failed validation checks before creating the transport task."
                                                    : "Select a source rack and destination to complete validation."}
                                    </Typography>
                                </Alert>
                            )}


                            {/* =============================
                                OPERATIONAL NOTICE
                               ============================= */}

                            <Stack
                                direction="row"
                                alignItems="flex-start"
                                spacing={0.75}
                            >
                                <InfoOutlined
                                    sx={{
                                        fontSize: 17,

                                        color:
                                            "text.secondary",

                                        mt: 0.15,
                                    }}
                                />

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Movement validation is based
                                    on the current warehouse data.
                                    Physical route safety and
                                    equipment compatibility must
                                    also be verified before dispatch.
                                </Typography>
                            </Stack>

                        </Stack>
                    </Box>
                </FormProvider>
            );
        }
    );