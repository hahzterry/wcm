import {
    Alert,
    Box,
    Button,
    Chip,
    Divider,
    FormControlLabel,
    LinearProgress,
    Paper,
    Stack,
    Switch,
    TextField,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import {
    LocationOnRounded,
    WarehouseRounded,
    Inventory2Rounded,
    LocalShippingRounded,
    LayersRounded,
    QrCode2Rounded,
    CheckCircleOutlineRounded,
    WarningAmberRounded,
    RadioButtonUncheckedRounded,
    LinkRounded,
    ShieldRounded,
    RestartAltRounded,
    GridViewRounded,
    StraightenRounded,
    InfoOutlined,
} from "@mui/icons-material";

import {
    useForm,
    FormProvider,
    Controller,
    useWatch,
} from "react-hook-form";

import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

import {
    forwardRef,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import {
    useAtomValue,
    useStore,
} from "jotai";

import {
    mapLocationsAtom,
    shelvesAtom,
    inventoriesAtom,
    transportTasksAtom,
} from "../store";

import { transportTaskStatuses } from "../types/enums";

import type {
    LocationMapElementModel,
} from "../types/location";

import { AreaAutocomplete } from "./AreaAutocomplete";
import { ShelfModelSelector } from "./ShelfModelSelector";
import { textFieldSlotProps } from "./props";


/* =========================================================
   WCM INTELLIGENCE
   LOCATION CONFIGURATION MANAGER

   Features:
   - English localization
   - Location configuration
   - Rack compatibility
   - Inventory visibility
   - Transport task protection
   - External WMS identifiers
   - Map geometry preservation
   - Safe state updates
   - Dark mode support
   ========================================================= */


/* =========================================================
   1. CONFIGURATION
   ========================================================= */

const MIN_LEVEL = 1;
const MAX_LEVEL = 6;

const MAX_CODE_LENGTH = 50;

const LEVELS = [1, 2, 3, 4, 5, 6];

const ACTIVE_TASK_STATUSES = new Set<number>([
    transportTaskStatuses.pending,
    transportTaskStatuses.executing,
    transportTaskStatuses.renewable,
    transportTaskStatuses.exceptional,
]);

const numberFormatter = new Intl.NumberFormat(
    "en-US",
    {
        maximumFractionDigits: 2,
    }
);


/* =========================================================
   2. VALIDATION SCHEMA
   ========================================================= */

const schema = yup.object({
    code: yup
        .string()
        .required("Location code is required.")
        .max(
            MAX_CODE_LENGTH,
            "Location code cannot exceed 50 characters."
        ),

    level: yup
        .number()
        .typeError("Select a valid storage level.")
        .required("Storage level is required.")
        .integer("Storage level must be a whole number.")
        .min(
            MIN_LEVEL,
            "Minimum storage level is 1."
        )
        .max(
            MAX_LEVEL,
            "Maximum storage level is 6."
        ),

    externalCode: yup
        .string()
        .trim()
        .required("External location code is required.")
        .max(
            MAX_CODE_LENGTH,
            "External location code cannot exceed 50 characters."
        ),

    shelfModels: yup
        .array()
        .of(
            yup
                .string()
                .required("Rack model is required.")
        )
        .required("Compatible rack models are required.")
        .min(
            1,
            "Select at least one compatible rack model."
        ),

    enabled: yup
        .boolean()
        .required("Location status is required."),

    areaCode: yup
        .string()
        .trim()
        .required("Warehouse area is required.")
        .max(
            MAX_CODE_LENGTH,
            "Warehouse area code cannot exceed 50 characters."
        ),

}).required();

type FormValues = yup.InferType<typeof schema>;


/* =========================================================
   3. COMPONENT TYPES
   ========================================================= */

interface Props {
    location: LocationMapElementModel;
}

interface LocationFormHandle {
    submit: () => Promise<boolean>;
}

interface RackRecord {
    code: string;
    model: string;
    enabled: boolean;
    locationCode?: string | null;
}

interface TransportRecord {
    status: number;
    startLocationCode?: string | null;
    endLocationCode?: string | null;
}

interface ValidationResult {
    valid: boolean;
    message: string;
}

type OperationalStatus =
    | "available"
    | "occupied"
    | "reserved"
    | "in-transit"
    | "exception"
    | "disabled";


/* =========================================================
   4. STATUS CONFIGURATION
   ========================================================= */

const STATUS_CONFIG = {
    available: {
        label: "Available",
        color: "#059669",
        darkColor: "#34D399",
        background: "#D1FAE5",
        darkBackground: "#064E3B",
        description:
            "No rack or active transport movement is assigned.",
    },

    occupied: {
        label: "Occupied",
        color: "#2563EB",
        darkColor: "#60A5FA",
        background: "#DBEAFE",
        darkBackground: "#1E3A5F",
        description:
            "A rack is currently assigned to this location.",
    },

    reserved: {
        label: "Reserved",
        color: "#D97706",
        darkColor: "#FBBF24",
        background: "#FEF3C7",
        darkBackground: "#78350F",
        description:
            "An incoming transport task targets this location.",
    },

    "in-transit": {
        label: "In Transit",
        color: "#7C3AED",
        darkColor: "#C4B5FD",
        background: "#EDE9FE",
        darkBackground: "#4C1D95",
        description:
            "An outgoing transport task is associated with this location.",
    },

    exception: {
        label: "Exception",
        color: "#DC2626",
        darkColor: "#F87171",
        background: "#FEE2E2",
        darkBackground: "#7F1D1D",
        description:
            "An assigned rack or transport task requires attention.",
    },

    disabled: {
        label: "Disabled",
        color: "#64748B",
        darkColor: "#94A3B8",
        background: "#E2E8F0",
        darkBackground: "#334155",
        description:
            "This location is disabled in the current configuration.",
    },
};


/* =========================================================
   5. UTILITY FUNCTIONS
   ========================================================= */

function normalizeCode(
    value: string | null | undefined
): string {
    return (value ?? "").trim().toLowerCase();
}

function formatNumber(value: number): string {
    return Number.isFinite(value)
        ? numberFormatter.format(value)
        : "Unavailable";
}

function isActiveTask(
    task: TransportRecord
): boolean {
    return ACTIVE_TASK_STATUSES.has(task.status);
}

function getFormValues(
    location: LocationMapElementModel
): FormValues {
    return {
        code: location.code,
        level: location.level,
        externalCode: location.externalCode ?? "",
        shelfModels: [...location.shelfModels],
        enabled: location.enabled,
        areaCode: location.areaCode ?? "",
    };
}

function haveSameModels(
    first: string[],
    second: string[]
): boolean {
    const firstModels = [...new Set(first)].sort();
    const secondModels = [...new Set(second)].sort();

    return (
        firstModels.length === secondModels.length &&
        firstModels.every(
            (model, index) =>
                model === secondModels[index]
        )
    );
}


/* =========================================================
   6. OPERATIONAL STATUS
   ========================================================= */

function getOperationalStatus(
    location: LocationMapElementModel,
    assignedRacks: RackRecord[],
    incomingTasks: TransportRecord[],
    outgoingTasks: TransportRecord[]
): OperationalStatus {

    if (!location.enabled) {
        return "disabled";
    }

    const hasExceptionalTask = [
        ...incomingTasks,
        ...outgoingTasks,
    ].some(
        (task) =>
            task.status ===
            transportTaskStatuses.exceptional
    );

    const hasDisabledRack = assignedRacks.some(
        (rack) => !rack.enabled
    );

    if (
        hasExceptionalTask ||
        hasDisabledRack ||
        assignedRacks.length > 1
    ) {
        return "exception";
    }

    if (outgoingTasks.length > 0) {
        return "in-transit";
    }

    if (incomingTasks.length > 0) {
        return "reserved";
    }

    if (assignedRacks.length > 0) {
        return "occupied";
    }

    return "available";
}


/* =========================================================
   7. OPERATIONAL VALIDATION
   ========================================================= */

function validateLocationConfiguration(
    data: FormValues,
    originalCode: string,
    locations: LocationMapElementModel[],
    racks: RackRecord[],
    tasks: TransportRecord[]
): ValidationResult {

    const currentLocation = locations.find(
        (item) => item.code === originalCode
    );

    if (!currentLocation) {
        return {
            valid: false,
            message:
                "This location no longer exists on the warehouse map.",
        };
    }

    if (data.code !== originalCode) {
        return {
            valid: false,
            message:
                "The internal location code cannot be changed.",
        };
    }

    const duplicateExternalCode = locations.some(
        (item) =>
            item.code !== originalCode &&
            normalizeCode(item.externalCode) ===
                normalizeCode(data.externalCode)
    );

    if (duplicateExternalCode) {
        return {
            valid: false,
            message:
                "Another warehouse location already uses this external location code.",
        };
    }

    const assignedRacks = racks.filter(
        (rack) =>
            rack.locationCode === originalCode
    );

    const activeTasks = tasks.filter(
        (task) =>
            isActiveTask(task) &&
            (
                task.startLocationCode === originalCode ||
                task.endLocationCode === originalCode
            )
    );

    const disablingLocation =
        currentLocation.enabled &&
        !data.enabled;

    if (
        disablingLocation &&
        assignedRacks.length > 0
    ) {
        return {
            valid: false,
            message:
                "Move all assigned racks before disabling this location.",
        };
    }

    if (
        disablingLocation &&
        activeTasks.length > 0
    ) {
        return {
            valid: false,
            message:
                "Resolve active transport tasks before disabling this location.",
        };
    }

    const incompatibleRack = assignedRacks.find(
        (rack) =>
            !data.shelfModels.includes(rack.model)
    );

    if (incompatibleRack) {
        return {
            valid: false,
            message:
                `Rack ${incompatibleRack.code} uses model ` +
                `${incompatibleRack.model}, which must remain ` +
                "in the compatible rack model list.",
        };
    }

    const structuralChange =
        data.areaCode !== currentLocation.areaCode ||
        data.level !== currentLocation.level ||
        data.externalCode !== currentLocation.externalCode ||
        !haveSameModels(
            data.shelfModels,
            currentLocation.shelfModels
        );

    if (
        structuralChange &&
        activeTasks.length > 0
    ) {
        return {
            valid: false,
            message:
                "Resolve active transport tasks before changing the area, level, external code or rack compatibility.",
        };
    }

    return {
        valid: true,
        message:
            "Location configuration passed operational validation.",
    };
}


/* =========================================================
   8. CONFIGURATION SECTION
   ========================================================= */

function ConfigurationSection({
    title,
    description,
    icon,
    children,
}: {
    title: string;
    description?: string;
    icon: ReactNode;
    children: ReactNode;
}) {
    const theme = useTheme();

    return (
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
                    spacing={1.25}
                >
                    <Box
                        sx={{
                            width: 38,
                            height: 38,
                            flexShrink: 0,
                            display: "grid",
                            placeItems: "center",
                            borderRadius: 1.5,
                            color: "primary.main",
                            bgcolor: alpha(
                                theme.palette.primary.main,
                                0.1
                            ),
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
   9. OPERATIONAL METRIC
   ========================================================= */

function OperationalMetric({
    label,
    value,
    icon,
    color,
}: {
    label: string;
    value: string | number;
    icon: ReactNode;
    color: string;
}) {
    return (
        <Paper
            variant="outlined"
            elevation={0}
            sx={{
                p: 1.5,
                borderRadius: 2,
                minWidth: 0,
            }}
        >
            <Stack spacing={0.75}>
                <Box
                    sx={{
                        color,
                        display: "flex",
                        alignItems: "center",
                    }}
                >
                    {icon}
                </Box>

                <Typography
                    variant="h5"
                    fontWeight={800}
                    sx={{
                        fontVariantNumeric: "tabular-nums",
                        overflowWrap: "anywhere",
                    }}
                >
                    {value}
                </Typography>

                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    {label}
                </Typography>
            </Stack>
        </Paper>
    );
}


/* =========================================================
   10. VALIDATION CHECK
   ========================================================= */

function ValidationCheck({
    label,
    valid,
}: {
    label: string;
    valid: boolean;
}) {
    return (
        <Stack
            direction="row"
            alignItems="center"
            spacing={1}
        >
            {valid ? (
                <CheckCircleOutlineRounded
                    color="success"
                    fontSize="small"
                />
            ) : (
                <RadioButtonUncheckedRounded
                    color="warning"
                    fontSize="small"
                />
            )}

            <Typography
                variant="body2"
                color={
                    valid
                        ? "text.primary"
                        : "text.secondary"
                }
            >
                {label}
            </Typography>
        </Stack>
    );
}


/* =========================================================
   11. STORAGE LEVEL SELECTOR
   ========================================================= */

function StorageLevelSelector({
    value,
    disabled,
    onChange,
}: {
    value: number;
    disabled: boolean;
    onChange: (level: number) => void;
}) {
    const theme = useTheme();

    return (
        <Stack spacing={1.5}>
            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: {
                        xs: "repeat(3, minmax(0, 1fr))",
                        sm: "repeat(6, minmax(0, 1fr))",
                    },
                    gap: 1,
                }}
            >
                {LEVELS.map((level) => {
                    const selected = value === level;

                    return (
                        <Button
                            key={level}
                            variant="outlined"
                            disabled={disabled}
                            aria-pressed={selected}
                            onClick={() => onChange(level)}
                            sx={{
                                minWidth: 0,
                                minHeight: 76,
                                p: 1,
                                borderRadius: 2,
                                textTransform: "none",
                                borderColor: selected
                                    ? "primary.main"
                                    : "divider",
                                bgcolor: selected
                                    ? alpha(
                                        theme.palette.primary.main,
                                        0.1
                                    )
                                    : "background.paper",
                            }}
                        >
                            <Stack
                                spacing={0.5}
                                alignItems="center"
                            >
                                <LayersRounded
                                    color={
                                        selected
                                            ? "primary"
                                            : "action"
                                    }
                                    fontSize="small"
                                />

                                <Typography
                                    variant="h6"
                                    fontWeight={800}
                                    color={
                                        selected
                                            ? "primary.main"
                                            : "text.primary"
                                    }
                                >
                                    {level}
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Level
                                </Typography>
                            </Stack>
                        </Button>
                    );
                })}
            </Box>

            <Typography
                variant="caption"
                color="text.secondary"
            >
                Select the configured storage level for
                this warehouse location.
            </Typography>
        </Stack>
    );
}


/* =========================================================
   12. LOCATION MAP PREVIEW
   ========================================================= */

function LocationMapPreview({
    location,
    status,
    level,
}: {
    location: LocationMapElementModel;
    status: OperationalStatus;
    level: number;
}) {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const config = STATUS_CONFIG[status];

    const color = darkMode
        ? config.darkColor
        : config.color;

    const background = darkMode
        ? config.darkBackground
        : config.background;

    const gridColor = darkMode
        ? "#263449"
        : "#E2E8F0";

    const safeWidth =
        Number.isFinite(location.w) &&
        location.w > 0
            ? location.w
            : 100;

    const safeHeight =
        Number.isFinite(location.h) &&
        location.h > 0
            ? location.h
            : 100;

    const scale = Math.min(
        220 / safeWidth,
        140 / safeHeight,
        1
    );

    return (
        <Box
            sx={{
                minHeight: 200,
                p: 2,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 1.5,
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 2,
                overflow: "hidden",
                bgcolor: darkMode
                    ? "#0B1220"
                    : "#F8FAFC",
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
            <Box
                sx={{
                    width: safeWidth * scale,
                    height: safeHeight * scale,
                    border: "2px solid",
                    borderColor: color,
                    borderRadius: 1.5,
                    bgcolor: background,
                    color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "hidden",
                    boxSizing: "border-box",
                }}
            >
                <Stack
                    spacing={0.25}
                    alignItems="center"
                    sx={{
                        p: 0.5,
                        maxWidth: "100%",
                    }}
                >
                    <WarehouseRounded
                        fontSize="small"
                    />

                    <Typography
                        variant="caption"
                        fontWeight={800}
                        textAlign="center"
                        sx={{
                            overflowWrap: "anywhere",
                        }}
                    >
                        {location.code}
                    </Typography>

                    <Typography
                        variant="caption"
                        fontWeight={700}
                    >
                        L{level}
                    </Typography>
                </Stack>
            </Box>

            <Chip
                size="small"
                label={config.label}
                sx={{
                    color,
                    bgcolor: background,
                    fontWeight: 800,
                }}
            />

            <Typography
                variant="caption"
                color="text.secondary"
            >
                Scaled location preview
            </Typography>
        </Box>
    );
}


/* =========================================================
   13. MAIN LOCATION EDITION FORM
   ========================================================= */

export const LocationEditionForm = forwardRef<
    LocationFormHandle,
    Props
>(function LocationEditionForm(
    { location },
    ref
) {
    const theme = useTheme();
    const store = useStore();

    const darkMode =
        theme.palette.mode === "dark";

    const locations =
        useAtomValue(mapLocationsAtom);

    const racks =
        useAtomValue(shelvesAtom);

    const inventories =
        useAtomValue(inventoriesAtom);

    const transportTasks =
        useAtomValue(transportTasksAtom);

    const submissionLock = useRef(false);
    const savedRef = useRef(false);

    const [submitting, setSubmitting] =
        useState(false);

    const [saved, setSaved] =
        useState(false);

    const [initialValues] = useState(
        () => getFormValues(location)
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
            isDirty,
        },
    } = methods;

    const values = useWatch({ control });

    const currentLocation = locations.find(
        (item) =>
            item.code === location.code
    );

    const locationExists =
        currentLocation !== undefined;

    const liveLocation =
        currentLocation ?? location;

    const selectedModels =
        values.shelfModels ?? [];

    const selectedLevel =
        values.level ?? location.level;

    const proposedEnabled =
        values.enabled ?? location.enabled;

    const controlsDisabled =
        submitting ||
        saved ||
        !locationExists;


    /* =====================================================
       14. ASSIGNED RACKS
       ===================================================== */

    const assignedRacks = useMemo(
        () =>
            racks.filter(
                (rack) =>
                    rack.locationCode === location.code
            ),
        [racks, location.code]
    );

    const assignedRackCodes = useMemo(
        () =>
            new Set(
                assignedRacks.map(
                    (rack) => rack.code
                )
            ),
        [assignedRacks]
    );


    /* =====================================================
       15. LOCATION INVENTORY
       ===================================================== */

    const locationInventories = useMemo(
        () =>
            inventories.filter(
                (inventory) =>
                    assignedRackCodes.has(
                        inventory.shelfCode
                    )
            ),
        [inventories, assignedRackCodes]
    );

    const inventorySummary = useMemo(() => {
        const materials = new Set<string>();

        let quantity = 0;
        let invalidQuantityCount = 0;

        for (const inventory of locationInventories) {
            if (inventory.materialCode) {
                materials.add(
                    inventory.materialCode
                );
            }

            const qty = Number(inventory.qty);

            if (
                Number.isFinite(qty) &&
                qty >= 0
            ) {
                quantity += qty;
            } else {
                invalidQuantityCount += 1;
            }
        }

        return {
            records: locationInventories.length,
            materials: materials.size,
            quantity,
            invalidQuantityCount,
        };

    }, [locationInventories]);


    /* =====================================================
       16. TRANSPORT TASK ASSOCIATIONS
       ===================================================== */

    const incomingTasks = useMemo(
        () =>
            transportTasks.filter(
                (task) =>
                    isActiveTask(task) &&
                    task.endLocationCode === location.code
            ),
        [transportTasks, location.code]
    );

    const outgoingTasks = useMemo(
        () =>
            transportTasks.filter(
                (task) =>
                    isActiveTask(task) &&
                    task.startLocationCode === location.code
            ),
        [transportTasks, location.code]
    );

    const associatedTasks = useMemo(
        () =>
            transportTasks.filter(
                (task) =>
                    isActiveTask(task) &&
                    (
                        task.startLocationCode === location.code ||
                        task.endLocationCode === location.code
                    )
            ),
        [transportTasks, location.code]
    );

    const exceptionalTaskCount =
        associatedTasks.filter(
            (task) =>
                task.status ===
                transportTaskStatuses.exceptional
        ).length;


    /* =====================================================
       17. OPERATIONAL STATUS
       ===================================================== */

    const operationalStatus =
        getOperationalStatus(
            liveLocation,
            assignedRacks,
            incomingTasks,
            outgoingTasks
        );

    const statusConfig =
        STATUS_CONFIG[operationalStatus];

    const statusColor = darkMode
        ? statusConfig.darkColor
        : statusConfig.color;

    const statusBackground = darkMode
        ? statusConfig.darkBackground
        : statusConfig.background;

    const primaryColor = darkMode
        ? "#60A5FA"
        : "#2563EB";

    const successColor = darkMode
        ? "#34D399"
        : "#059669";

    const warningColor = darkMode
        ? "#FBBF24"
        : "#D97706";

    const purpleColor = darkMode
        ? "#C4B5FD"
        : "#7C3AED";


    /* =====================================================
       18. CONFIGURATION VALIDATION
       ===================================================== */

    const proposedConfiguration: FormValues = {
        code: location.code,
        level: selectedLevel,
        externalCode: values.externalCode ?? "",
        shelfModels: selectedModels.filter(
            (model): model is string =>
                typeof model === "string"
        ),
        enabled: proposedEnabled,
        areaCode: values.areaCode ?? "",
    };

    const operationalValidation =
        validateLocationConfiguration(
            proposedConfiguration,
            location.code,
            locations,
            racks,
            transportTasks
        );

    const externalCodeValid =
        normalizeCode(values.externalCode).length > 0 &&
        (values.externalCode ?? "").trim().length <=
            MAX_CODE_LENGTH &&
        !locations.some(
            (item) =>
                item.code !== location.code &&
                normalizeCode(item.externalCode) ===
                    normalizeCode(values.externalCode)
        );

    const areaValid =
        (values.areaCode ?? "").trim().length > 0 &&
        (values.areaCode ?? "").trim().length <=
            MAX_CODE_LENGTH;

    const levelValid =
        Number.isInteger(selectedLevel) &&
        selectedLevel >= MIN_LEVEL &&
        selectedLevel <= MAX_LEVEL;

    const modelsValid =
        selectedModels.length > 0 &&
        selectedModels.every(
            (model) =>
                typeof model === "string" &&
                model.trim().length > 0
        );

    const validationChecks = [
        {
            label: "Location exists on the warehouse map",
            valid: locationExists,
        },
        {
            label: "Warehouse area is specified",
            valid: areaValid,
        },
        {
            label: "External location code is valid and unique",
            valid: externalCodeValid,
        },
        {
            label: "Storage level is configured",
            valid: levelValid,
        },
        {
            label: "Compatible rack models are selected",
            valid: modelsValid,
        },
        {
            label: "Operational restrictions are satisfied",
            valid: operationalValidation.valid,
        },
    ];

    const completedChecks =
        validationChecks.filter(
            (check) => check.valid
        ).length;

    const validationProgress = Math.round(
        completedChecks /
        validationChecks.length *
        100
    );

    const configurationReady =
        isValid &&
        operationalValidation.valid &&
        locationExists;

    const statusChange =
        proposedEnabled !== liveLocation.enabled;

    const canDisableLocation =
        assignedRacks.length === 0 &&
        associatedTasks.length === 0;


    /* =====================================================
       19. RESTORE CURRENT CONFIGURATION
       ===================================================== */

    const restoreConfiguration = () => {
        if (
            submissionLock.current ||
            savedRef.current
        ) {
            return;
        }

        const latestLocation = store
            .get(mapLocationsAtom)
            .find(
                (item) =>
                    item.code === location.code
            );

        if (!latestLocation) {
            setError("root", {
                type: "manual",
                message:
                    "This location is no longer available.",
            });

            return;
        }

        reset(
            getFormValues(latestLocation)
        );

        clearErrors();
    };


    /* =====================================================
       20. SAVE LOCATION CONFIGURATION

       Preserve all existing location properties,
       including the latest map geometry.
       ===================================================== */

    const saveConfiguration = (
        data: FormValues
    ): boolean => {

        const latestLocations =
            store.get(mapLocationsAtom);

        const latestRacks =
            store.get(shelvesAtom);

        const latestTasks =
            store.get(transportTasksAtom);

        const latestLocation =
            latestLocations.find(
                (item) =>
                    item.code === location.code
            );

        if (!latestLocation) {
            setError("root", {
                type: "manual",
                message:
                    "The location was removed before the configuration could be saved.",
            });

            return false;
        }

        const finalData: FormValues = {
            ...data,
            code: location.code,
            externalCode: data.externalCode.trim(),
            areaCode: data.areaCode.trim(),
            shelfModels: [
                ...new Set(data.shelfModels),
            ],
        };

        const validation =
            validateLocationConfiguration(
                finalData,
                location.code,
                latestLocations,
                latestRacks,
                latestTasks
            );

        if (!validation.valid) {
            setError("root", {
                type: "manual",
                message: validation.message,
            });

            return false;
        }

        store.set(
            mapLocationsAtom,
            (current) =>
                current.map((item) =>
                    item.code === location.code
                        ? {
                            ...item,

                            code: item.code,

                            level: finalData.level,

                            externalCode:
                                finalData.externalCode,

                            shelfModels:
                                finalData.shelfModels,

                            enabled:
                                finalData.enabled,

                            areaCode:
                                finalData.areaCode,

                            // Preserve the latest
                            // warehouse map geometry.
                            x: item.x,
                            y: item.y,
                            w: item.w,
                            h: item.h,
                        }
                        : item
                )
        );

        savedRef.current = true;

        setSaved(true);

        return true;
    };


    /* =====================================================
       21. SUBMISSION WORKFLOW

       Return true only when the configuration
       has successfully updated the store.
       ===================================================== */

    const submitForm =
        async (): Promise<boolean> => {

            if (savedRef.current) {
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
                setValue(
                    "code",
                    location.code
                );

                await handleSubmit(
                    (data) => {
                        success =
                            saveConfiguration(data);
                    },
                    () => {
                        setError("root", {
                            type: "validation",
                            message:
                                "Review the highlighted configuration fields before saving.",
                        });
                    }
                )();

                return success;

            } catch (error) {
                console.error(
                    "[WCM Intelligence] Location configuration failed.",
                    error
                );

                setError("root", {
                    type: "manual",
                    message:
                        error instanceof Error
                            ? error.message
                            : "Unable to update the location configuration.",
                });

                return false;

            } finally {
                submissionLock.current = false;

                setSubmitting(false);
            }
        };


    /* =====================================================
       22. PARENT DIALOG INTERFACE
       ===================================================== */

    useImperativeHandle(ref, () => ({
        submit: submitForm,
    }));


    /* =====================================================
       23. MAIN USER INTERFACE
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
                        LOCATION CONFIGURATION HEADER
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
                                        width: 48,
                                        height: 48,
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
                                    <LocationOnRounded />
                                </Box>

                                <Box
                                    sx={{
                                        flex: 1,
                                        minWidth: 0,
                                    }}
                                >
                                    <Typography
                                        variant="overline"
                                        fontWeight={800}
                                        color={primaryColor}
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
                                        Location Configuration
                                    </Typography>

                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                        sx={{
                                            overflowWrap:
                                                "anywhere",
                                        }}
                                    >
                                        {location.code}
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
                                    label={statusConfig.label}
                                    sx={{
                                        color: statusColor,
                                        bgcolor: statusBackground,
                                        fontWeight: 800,
                                    }}
                                />

                                <Chip
                                    size="small"
                                    variant="outlined"
                                    label={`Level ${liveLocation.level}`}
                                />

                                <Chip
                                    size="small"
                                    variant="outlined"
                                    label={
                                        liveLocation.areaCode ||
                                        "No area"
                                    }
                                />

                                {isDirty && !saved && (
                                    <Chip
                                        size="small"
                                        color="warning"
                                        variant="outlined"
                                        label="Unsaved changes"
                                    />
                                )}
                            </Stack>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                {statusConfig.description}
                            </Typography>
                        </Stack>
                    </Paper>


                    {/* ====================================
                        LOCATION AVAILABILITY
                        ==================================== */}

                    {!locationExists && (
                        <Alert severity="error">
                            This location no longer exists
                            on the warehouse map. Close
                            this dialog and refresh your
                            warehouse configuration.
                        </Alert>
                    )}


                    {/* ====================================
                        LIVE OPERATIONAL METRICS
                        ==================================== */}

                    <Box
                        sx={{
                            display: "grid",
                            gridTemplateColumns: {
                                xs: "repeat(2, minmax(0, 1fr))",
                                sm: "repeat(4, minmax(0, 1fr))",
                            },
                            gap: 1,
                        }}
                    >
                        <OperationalMetric
                            label="Assigned racks"
                            value={assignedRacks.length}
                            icon={<WarehouseRounded />}
                            color={primaryColor}
                        />

                        <OperationalMetric
                            label="Inventory records"
                            value={inventorySummary.records}
                            icon={<Inventory2Rounded />}
                            color={successColor}
                        />

                        <OperationalMetric
                            label="Distinct materials"
                            value={inventorySummary.materials}
                            icon={<GridViewRounded />}
                            color={purpleColor}
                        />

                        <OperationalMetric
                            label="Active transport tasks"
                            value={associatedTasks.length}
                            icon={<LocalShippingRounded />}
                            color={warningColor}
                        />
                    </Box>


                    {/* ====================================
                        LOCATION IDENTIFICATION
                        ==================================== */}

                    <ConfigurationSection
                        title="Location identification"
                        description="Internal warehouse identifiers and area assignment"
                        icon={<QrCode2Rounded />}
                    >
                        <TextField
                            label="Internal location code"
                            variant="outlined"
                            size="small"
                            fullWidth
                            required
                            error={!!errors.code}
                            helperText={
                                errors.code?.message ??
                                "The internal location identifier is permanent."
                            }
                            slotProps={{
                                ...textFieldSlotProps,
                                input: {
                                    readOnly: true,
                                },
                            }}
                            {...register("code")}
                        />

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
                            The warehouse area groups this
                            location within your operational
                            layout.
                        </Typography>
                    </ConfigurationSection>


                    {/* ====================================
                        EXTERNAL WMS IDENTIFICATION
                        ==================================== */}

                    <ConfigurationSection
                        title="External WMS identification"
                        description="Associate this map location with an external warehouse identifier"
                        icon={<LinkRounded />}
                    >
                        <TextField
                            label="External location code"
                            variant="outlined"
                            size="small"
                            fullWidth
                            required
                            disabled={controlsDisabled}
                            error={!!errors.externalCode}
                            helperText={
                                errors.externalCode?.message ??
                                `${(
                                    values.externalCode ?? ""
                                ).length}/${MAX_CODE_LENGTH} characters`
                            }
                            slotProps={{
                                ...textFieldSlotProps,
                                htmlInput: {
                                    maxLength: MAX_CODE_LENGTH,
                                },
                            }}
                            {...register("externalCode")}
                        />

                        <Paper
                            variant="outlined"
                            elevation={0}
                            sx={{
                                p: 1.5,
                                borderRadius: 2,
                            }}
                        >
                            <Stack spacing={1}>
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    fontWeight={700}
                                >
                                    Identifier mapping
                                </Typography>

                                <Stack
                                    direction={{
                                        xs: "column",
                                        sm: "row",
                                    }}
                                    alignItems="stretch"
                                    spacing={1}
                                >
                                    <Box
                                        sx={{
                                            flex: 1,
                                            minWidth: 0,
                                            p: 1.25,
                                            borderRadius: 1.5,
                                            bgcolor: alpha(
                                                primaryColor,
                                                0.08
                                            ),
                                        }}
                                    >
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            WCM Intelligence
                                        </Typography>

                                        <Typography
                                            variant="body2"
                                            fontWeight={800}
                                            sx={{
                                                overflowWrap:
                                                    "anywhere",
                                            }}
                                        >
                                            {location.code}
                                        </Typography>
                                    </Box>

                                    <Box
                                        sx={{
                                            display: "grid",
                                            placeItems: "center",
                                            color: "text.secondary",
                                        }}
                                    >
                                        <LinkRounded />
                                    </Box>

                                    <Box
                                        sx={{
                                            flex: 1,
                                            minWidth: 0,
                                            p: 1.25,
                                            borderRadius: 1.5,
                                            bgcolor: alpha(
                                                successColor,
                                                0.08
                                            ),
                                        }}
                                    >
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            External WMS
                                        </Typography>

                                        <Typography
                                            variant="body2"
                                            fontWeight={800}
                                            sx={{
                                                overflowWrap:
                                                    "anywhere",
                                            }}
                                        >
                                            {values.externalCode ||
                                                "Not configured"}
                                        </Typography>
                                    </Box>
                                </Stack>
                            </Stack>
                        </Paper>

                        <Alert
                            severity="info"
                            variant="outlined"
                            icon={<InfoOutlined />}
                        >
                            This identifier prepares the
                            location for external WMS
                            mapping. It does not establish
                            a live WMS connection.
                        </Alert>
                    </ConfigurationSection>


                    {/* ====================================
                        STORAGE LEVEL
                        ==================================== */}

                    <ConfigurationSection
                        title="Storage level"
                        description="Configure the location's storage hierarchy"
                        icon={<LayersRounded />}
                    >
                        <Controller
                            name="level"
                            control={control}
                            render={({ field }) => (
                                <StorageLevelSelector
                                    value={field.value}
                                    disabled={controlsDisabled}
                                    onChange={field.onChange}
                                />
                            )}
                        />

                        {errors.level && (
                            <Typography
                                variant="caption"
                                color="error.main"
                            >
                                {errors.level.message}
                            </Typography>
                        )}
                    </ConfigurationSection>


                    {/* ====================================
                        RACK COMPATIBILITY
                        ==================================== */}

                    <ConfigurationSection
                        title="Rack compatibility"
                        description="Define which rack models may be assigned to this location"
                        icon={<WarehouseRounded />}
                    >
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
                            <ShelfModelSelector
                                label="Compatible rack models"
                                required
                            />
                        </Box>

                        {errors.shelfModels?.message && (
                            <Typography
                                variant="caption"
                                color="error.main"
                            >
                                {errors.shelfModels.message}
                            </Typography>
                        )}

                        <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                        >
                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Selected rack models
                            </Typography>

                            <Chip
                                size="small"
                                color="primary"
                                variant="outlined"
                                label={selectedModels.length}
                            />
                        </Stack>

                        {selectedModels.length > 0 && (
                            <Stack
                                direction="row"
                                flexWrap="wrap"
                                gap={0.75}
                            >
                                {selectedModels.map(
                                    (model, index) => (
                                        <Chip
                                            key={`${model}-${index}`}
                                            size="small"
                                            label={model}
                                            icon={<WarehouseRounded />}
                                            variant="outlined"
                                        />
                                    )
                                )}
                            </Stack>
                        )}

                        {assignedRacks.length > 0 && (
                            <Stack spacing={1}>
                                <Divider />

                                <Typography
                                    variant="subtitle2"
                                    fontWeight={800}
                                >
                                    Currently assigned racks
                                </Typography>

                                {assignedRacks.map((rack) => {
                                    const compatible =
                                        selectedModels.includes(
                                            rack.model
                                        );

                                    return (
                                        <Paper
                                            key={rack.code}
                                            variant="outlined"
                                            elevation={0}
                                            sx={{
                                                p: 1.25,
                                                borderRadius: 1.5,
                                            }}
                                        >
                                            <Stack
                                                direction="row"
                                                alignItems="center"
                                                spacing={1}
                                            >
                                                <WarehouseRounded
                                                    color={
                                                        compatible
                                                            ? "success"
                                                            : "warning"
                                                    }
                                                />

                                                <Box
                                                    sx={{
                                                        flex: 1,
                                                        minWidth: 0,
                                                    }}
                                                >
                                                    <Typography
                                                        variant="body2"
                                                        fontWeight={800}
                                                    >
                                                        {rack.code}
                                                    </Typography>

                                                    <Typography
                                                        variant="caption"
                                                        color="text.secondary"
                                                    >
                                                        Model: {rack.model}
                                                    </Typography>
                                                </Box>

                                                <Chip
                                                    size="small"
                                                    color={
                                                        compatible
                                                            ? "success"
                                                            : "error"
                                                    }
                                                    variant="outlined"
                                                    label={
                                                        compatible
                                                            ? "Compatible"
                                                            : "Incompatible"
                                                    }
                                                />
                                            </Stack>
                                        </Paper>
                                    );
                                })}
                            </Stack>
                        )}
                    </ConfigurationSection>


                    {/* ====================================
                        LOCATION ENABLEMENT
                        ==================================== */}

                    <ConfigurationSection
                        title="Operational availability"
                        description="Control the location's enabled or disabled state"
                        icon={<ShieldRounded />}
                    >
                        <Controller
                            name="enabled"
                            control={control}
                            render={({ field }) => (
                                <Paper
                                    variant="outlined"
                                    elevation={0}
                                    sx={{
                                        p: 1.5,
                                        borderRadius: 2,
                                        borderColor: field.value
                                            ? "success.main"
                                            : "divider",
                                        bgcolor: field.value
                                            ? alpha(
                                                successColor,
                                                0.05
                                            )
                                            : "background.paper",
                                    }}
                                >
                                    <Stack spacing={1}>
                                        <FormControlLabel
                                            sx={{
                                                m: 0,
                                                width: "100%",
                                                justifyContent:
                                                    "space-between",
                                            }}
                                            labelPlacement="start"
                                            label={
                                                <Box>
                                                    <Typography
                                                        variant="body2"
                                                        fontWeight={800}
                                                    >
                                                        Enable location
                                                    </Typography>

                                                    <Typography
                                                        variant="caption"
                                                        color="text.secondary"
                                                    >
                                                        {field.value
                                                            ? "Location is enabled"
                                                            : "Location is disabled"}
                                                    </Typography>
                                                </Box>
                                            }
                                            control={
                                                <Switch
                                                    name={field.name}
                                                    inputRef={field.ref}
                                                    checked={field.value}
                                                    onBlur={field.onBlur}
                                                    disabled={
                                                        controlsDisabled ||
                                                        (
                                                            field.value &&
                                                            liveLocation.enabled &&
                                                            !canDisableLocation
                                                        )
                                                    }
                                                    onChange={(_, checked) => {
                                                        field.onChange(
                                                            checked
                                                        );
                                                    }}
                                                    color="success"
                                                />
                                            }
                                        />

                                        <Chip
                                            size="small"
                                            color={
                                                field.value
                                                    ? "success"
                                                    : "default"
                                            }
                                            label={
                                                field.value
                                                    ? "Enabled"
                                                    : "Disabled"
                                            }
                                            sx={{
                                                alignSelf:
                                                    "flex-start",
                                            }}
                                        />
                                    </Stack>
                                </Paper>
                            )}
                        />

                        {!canDisableLocation && (
                            <Alert
                                severity="warning"
                                variant="outlined"
                            >
                                This location has assigned
                                racks or active transport
                                tasks. Resolve those
                                associations before disabling
                                the location.
                            </Alert>
                        )}

                        {statusChange && (
                            <Alert
                                severity="info"
                                variant="outlined"
                            >
                                Proposed status change:{" "}
                                {liveLocation.enabled
                                    ? "Enabled"
                                    : "Disabled"}
                                {" → "}
                                {proposedEnabled
                                    ? "Enabled"
                                    : "Disabled"}.
                            </Alert>
                        )}
                    </ConfigurationSection>


                    {/* ====================================
                        INVENTORY EXPOSURE
                        ==================================== */}

                    <ConfigurationSection
                        title="Inventory exposure"
                        description="Inventory currently associated with racks at this location"
                        icon={<Inventory2Rounded />}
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
                                label="Inventory records"
                                value={inventorySummary.records}
                                icon={<Inventory2Rounded />}
                                color={primaryColor}
                            />

                            <OperationalMetric
                                label="Recorded quantity"
                                value={
                                    formatNumber(
                                        inventorySummary.quantity
                                    )
                                }
                                icon={<GridViewRounded />}
                                color={successColor}
                            />
                        </Box>

                        {inventorySummary.records === 0 ? (
                            <Alert
                                severity="info"
                                variant="outlined"
                            >
                                No inventory records are
                                currently associated with
                                this location's assigned racks.
                            </Alert>
                        ) : (
                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Quantity is the sum of recorded
                                inventory quantities. Different
                                units of measure may not be
                                directly comparable.
                            </Typography>
                        )}

                        {inventorySummary.invalidQuantityCount > 0 && (
                            <Alert severity="warning">
                                {inventorySummary.invalidQuantityCount}
                                {" "}inventory records contain
                                invalid quantities and were
                                excluded from the total.
                            </Alert>
                        )}
                    </ConfigurationSection>


                    {/* ====================================
                        TRANSPORT TASK PROTECTION
                        ==================================== */}

                    <ConfigurationSection
                        title="Transport task protection"
                        description="Monitor movement dependencies before changing location configuration"
                        icon={<LocalShippingRounded />}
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
                            <OperationalMetric
                                label="Incoming tasks"
                                value={incomingTasks.length}
                                icon={<LocalShippingRounded />}
                                color={warningColor}
                            />

                            <OperationalMetric
                                label="Outgoing tasks"
                                value={outgoingTasks.length}
                                icon={<LocalShippingRounded />}
                                color={purpleColor}
                            />

                            <OperationalMetric
                                label="Task exceptions"
                                value={exceptionalTaskCount}
                                icon={<WarningAmberRounded />}
                                color="#EF4444"
                            />
                        </Box>

                        {associatedTasks.length > 0 ? (
                            <Alert
                                severity="warning"
                                variant="outlined"
                            >
                                Active transport dependencies
                                exist. Changes to the area,
                                level, external code and rack
                                compatibility are restricted
                                until these tasks are resolved.
                            </Alert>
                        ) : (
                            <Alert
                                severity="success"
                                variant="outlined"
                            >
                                No active location transport
                                dependencies were found.
                            </Alert>
                        )}
                    </ConfigurationSection>


                    {/* ====================================
                        LOCATION MAP GEOMETRY
                        ==================================== */}

                    <ConfigurationSection
                        title="Warehouse map geometry"
                        description="Current mapped position and dimensions"
                        icon={<StraightenRounded />}
                    >
                        <LocationMapPreview
                            location={liveLocation}
                            status={operationalStatus}
                            level={selectedLevel}
                        />

                        <Box
                            sx={{
                                display: "grid",
                                gridTemplateColumns:
                                    "repeat(2, minmax(0, 1fr))",
                                gap: 1,
                            }}
                        >
                            {[
                                {
                                    label: "X coordinate",
                                    value: liveLocation.x,
                                },
                                {
                                    label: "Y coordinate",
                                    value: liveLocation.y,
                                },
                                {
                                    label: "Map width",
                                    value: liveLocation.w,
                                },
                                {
                                    label: "Map height",
                                    value: liveLocation.h,
                                },
                            ].map((item) => (
                                <Paper
                                    key={item.label}
                                    variant="outlined"
                                    elevation={0}
                                    sx={{
                                        p: 1.25,
                                        borderRadius: 1.5,
                                    }}
                                >
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {item.label}
                                    </Typography>

                                    <Typography
                                        variant="h6"
                                        fontWeight={800}
                                        sx={{
                                            fontVariantNumeric:
                                                "tabular-nums",
                                        }}
                                    >
                                        {formatNumber(item.value)}
                                        {" "}px
                                    </Typography>
                                </Paper>
                            ))}
                        </Box>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Map position and dimensions are
                            preserved when saving this form.
                            Use the Warehouse Design Studio
                            to reposition or resize locations.
                        </Typography>
                    </ConfigurationSection>


                    {/* ====================================
                        CONFIGURATION READINESS
                        ==================================== */}

                    <ConfigurationSection
                        title="Configuration readiness"
                        description="Review location validation before saving"
                        icon={<CheckCircleOutlineRounded />}
                    >
                        <Stack spacing={1.5}>
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                            >
                                <Box>
                                    <Typography
                                        variant="h4"
                                        fontWeight={800}
                                        color={
                                            validationProgress === 100
                                                ? "success.main"
                                                : "text.primary"
                                        }
                                    >
                                        {validationProgress}%
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {completedChecks} of{" "}
                                        {validationChecks.length}
                                        {" "}checks passed
                                    </Typography>
                                </Box>

                                <Chip
                                    size="small"
                                    color={
                                        saved || configurationReady
                                            ? "success"
                                            : "warning"
                                    }
                                    label={
                                        saved
                                            ? "Saved"
                                            : configurationReady
                                                ? "Ready"
                                                : "Review required"
                                    }
                                />
                            </Stack>

                            <LinearProgress
                                variant="determinate"
                                value={validationProgress}
                                color={
                                    validationProgress === 100
                                        ? "success"
                                        : "primary"
                                }
                                sx={{
                                    height: 8,
                                    borderRadius: 5,
                                }}
                            />

                            <Divider />

                            {validationChecks.map((check) => (
                                <ValidationCheck
                                    key={check.label}
                                    label={check.label}
                                    valid={check.valid}
                                />
                            ))}
                        </Stack>
                    </ConfigurationSection>


                    {/* ====================================
                        VALIDATION MESSAGES
                        ==================================== */}

                    {!operationalValidation.valid && (
                        <Alert severity="warning">
                            {operationalValidation.message}
                        </Alert>
                    )}

                    {errors.root?.message && (
                        <Alert severity="error">
                            {errors.root.message}
                        </Alert>
                    )}

                    {submitting && (
                        <Stack spacing={1}>
                            <LinearProgress />

                            <Typography
                                variant="caption"
                                color="text.secondary"
                                textAlign="center"
                            >
                                Validating and updating
                                location configuration...
                            </Typography>
                        </Stack>
                    )}

                    {saved && (
                        <Alert
                            severity="success"
                            variant="outlined"
                        >
                            Location configuration updated
                            successfully in the warehouse
                            map state.
                        </Alert>
                    )}


                    {/* ====================================
                        RESTORE CONFIGURATION
                        ==================================== */}

                    <Button
                        fullWidth
                        variant="outlined"
                        color="inherit"
                        startIcon={<RestartAltRounded />}
                        disabled={
                            controlsDisabled ||
                            !isDirty
                        }
                        onClick={restoreConfiguration}
                        sx={{
                            textTransform: "none",
                            borderRadius: 2,
                            py: 1,
                        }}
                    >
                        Restore current configuration
                    </Button>

                    <Typography
                        variant="caption"
                        color="text.secondary"
                        textAlign="center"
                    >
                        WCM Intelligence · Warehouse
                        Location Management
                    </Typography>

                </Stack>
            </Box>
        </FormProvider>
    );
});