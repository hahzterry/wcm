import {
    Autocomplete,
    Box,
    Chip,
    Stack,
    TextField,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import {
    LocationOnRounded,
    WarehouseRounded,
    LayersRounded,
    LocalShippingRounded,
    CheckCircleOutlineRounded,
    WarningAmberRounded,
    SearchRounded,
    BlockRounded,
    Inventory2Rounded,
} from "@mui/icons-material";

import { useMemo } from "react";

import {
    Controller,
    useFormContext,
} from "react-hook-form";

import { useAtomValue } from "jotai";

import {
    shelvesAtom,
    transportTasksAtom,
} from "../store";

import {
    transportTaskStatuses,
} from "../types/enums";

import type {
    LocationModel,
} from "../types/location";

import {
    textFieldSlotProps,
} from "./props";


/* =========================================================
   WCM INTELLIGENCE
   SMART LOCATION AUTOCOMPLETE

   Warehouse location search and operational intelligence.

   Features:
   - Location and area search
   - External WMS identifier search
   - Rack identification
   - Location availability
   - Transport task awareness
   - Storage level visibility
   - React Hook Form integration
   - Dark mode support
   ========================================================= */


/* =========================================================
   1. CONFIGURATION
   ========================================================= */

const DEFAULT_RESULT_LIMIT = 50;

const DEFAULT_LABEL = "Warehouse location";

const DEFAULT_PLACEHOLDER =
    "Search location, area or rack";

const ACTIVE_TASK_STATUSES = new Set<number>([
    transportTaskStatuses.pending,
    transportTaskStatuses.executing,
    transportTaskStatuses.renewable,
    transportTaskStatuses.exceptional,
]);

const locationCollator = new Intl.Collator(
    "en-US",
    {
        numeric: true,
        sensitivity: "base",
    }
);


/* =========================================================
   2. COMPONENT TYPES
   ========================================================= */

interface LocationAutocompleteProps {
    label?: string;

    required: boolean;

    disabled?: boolean;

    locations: LocationModel[];

    placeholder?: string;

    helperText?: string;

    resultLimit?: number;

    availableOnly?: boolean;

    preventUnavailableSelection?: boolean;

    showLocationCount?: boolean;

    showSelectedDetails?: boolean;
}

interface LocationFormValues {
    locationCode: string;
}

type OperationalStatus =
    | "available"
    | "occupied"
    | "reserved"
    | "in-transit"
    | "exception"
    | "disabled"
    | "unknown";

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

interface LocationOption {
    code: string;

    areaCode: string;

    externalCode: string;

    level: number | null;

    enabled: boolean;

    rackCodes: string[];

    rackModels: string[];

    incomingTasks: number;

    outgoingTasks: number;

    exceptionalTasks: number;

    status: OperationalStatus;

    missing: boolean;

    searchableText: string;
}

interface RankedLocation {
    option: LocationOption;

    score: number;
}


/* =========================================================
   3. STATUS CONFIGURATION

   Matches the WCM Intelligence warehouse map palette.
   ========================================================= */

const STATUS_CONFIG = {
    available: {
        label: "Available",

        color: "#059669",

        background: "#D1FAE5",

        darkColor: "#34D399",

        darkBackground: "#064E3B",

        description:
            "No assigned rack or active movement task.",
    },

    occupied: {
        label: "Occupied",

        color: "#2563EB",

        background: "#DBEAFE",

        darkColor: "#60A5FA",

        darkBackground: "#1E3A5F",

        description:
            "A rack is currently assigned to this location.",
    },

    reserved: {
        label: "Reserved",

        color: "#D97706",

        background: "#FEF3C7",

        darkColor: "#FBBF24",

        darkBackground: "#78350F",

        description:
            "An incoming transport task targets this location.",
    },

    "in-transit": {
        label: "In Transit",

        color: "#7C3AED",

        background: "#EDE9FE",

        darkColor: "#C4B5FD",

        darkBackground: "#4C1D95",

        description:
            "An outgoing transport task is associated with this location.",
    },

    exception: {
        label: "Exception",

        color: "#DC2626",

        background: "#FEE2E2",

        darkColor: "#F87171",

        darkBackground: "#7F1D1D",

        description:
            "A rack or transport exception requires attention.",
    },

    disabled: {
        label: "Disabled",

        color: "#64748B",

        background: "#E2E8F0",

        darkColor: "#94A3B8",

        darkBackground: "#334155",

        description:
            "This location is disabled.",
    },

    unknown: {
        label: "Unavailable record",

        color: "#D97706",

        background: "#FEF3C7",

        darkColor: "#FBBF24",

        darkBackground: "#78350F",

        description:
            "The stored location code is missing from the supplied location data.",
    },
};


/* =========================================================
   4. SEARCH UTILITIES
   ========================================================= */

function normalizeSearch(
    value: string | null | undefined
): string {
    return (value ?? "")
        .trim()
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "");
}

function getSafeResultLimit(
    value: number
): number {
    if (!Number.isFinite(value)) {
        return DEFAULT_RESULT_LIMIT;
    }

    return Math.max(
        1,
        Math.min(200, Math.floor(value))
    );
}

function isActiveTask(
    task: TransportRecord
): boolean {
    return ACTIVE_TASK_STATUSES.has(
        task.status
    );
}

function appendToIndex<T>(
    index: Map<string, T[]>,
    code: string | null | undefined,
    value: T
): void {
    if (!code) {
        return;
    }

    const existing = index.get(code);

    if (existing) {
        existing.push(value);
    } else {
        index.set(code, [value]);
    }
}


/* =========================================================
   5. OPERATIONAL STATUS DETECTION
   ========================================================= */

function getLocationStatus(
    location: LocationModel,
    racks: RackRecord[],
    incomingTasks: TransportRecord[],
    outgoingTasks: TransportRecord[]
): OperationalStatus {

    if (!location.enabled) {
        return "disabled";
    }

    const hasDisabledRack = racks.some(
        (rack) => !rack.enabled
    );

    const hasExceptionalTask = [
        ...incomingTasks,
        ...outgoingTasks,
    ].some(
        (task) =>
            task.status ===
            transportTaskStatuses.exceptional
    );

    if (
        hasDisabledRack ||
        hasExceptionalTask ||
        racks.length > 1
    ) {
        return "exception";
    }

    if (outgoingTasks.length > 0) {
        return "in-transit";
    }

    if (incomingTasks.length > 0) {
        return "reserved";
    }

    if (racks.length > 0) {
        return "occupied";
    }

    return "available";
}


/* =========================================================
   6. BUILD LOCATION SEARCH INDEX

   Index rack assignments and transport movements once
   instead of filtering every collection for every location.
   ========================================================= */

function buildLocationIndex(
    locations: LocationModel[],
    racks: RackRecord[],
    tasks: TransportRecord[]
): LocationOption[] {

    const rackIndex =
        new Map<string, RackRecord[]>();

    const incomingIndex =
        new Map<string, TransportRecord[]>();

    const outgoingIndex =
        new Map<string, TransportRecord[]>();

    for (const rack of racks) {
        appendToIndex(
            rackIndex,
            rack.locationCode,
            rack
        );
    }

    for (const task of tasks) {
        if (!isActiveTask(task)) {
            continue;
        }

        appendToIndex(
            incomingIndex,
            task.endLocationCode,
            task
        );

        appendToIndex(
            outgoingIndex,
            task.startLocationCode,
            task
        );
    }

    const uniqueLocations =
        new Map<string, LocationOption>();

    for (const location of locations) {
        if (!location.code?.trim()) {
            continue;
        }

        if (
            uniqueLocations.has(location.code)
        ) {
            continue;
        }

        const assignedRacks =
            rackIndex.get(location.code) ?? [];

        const incomingTasks =
            incomingIndex.get(location.code) ?? [];

        const outgoingTasks =
            outgoingIndex.get(location.code) ?? [];

        const relatedTasks = new Set([
            ...incomingTasks,
            ...outgoingTasks,
        ]);

        const exceptionalTasks = Array
            .from(relatedTasks)
            .filter(
                (task) =>
                    task.status ===
                    transportTaskStatuses.exceptional
            ).length;

        const rackCodes = [
            ...new Set(
                assignedRacks.map(
                    (rack) => rack.code
                )
            ),
        ];

        const rackModels = [
            ...new Set(
                assignedRacks.map(
                    (rack) => rack.model
                )
            ),
        ];

        const status = getLocationStatus(
            location,
            assignedRacks,
            incomingTasks,
            outgoingTasks
        );

        const areaCode =
            location.areaCode ?? "";

        const externalCode =
            location.externalCode ?? "";

        const level =
            Number.isFinite(location.level)
                ? location.level
                : null;

        const searchableText = normalizeSearch(
            [
                location.code,
                areaCode,
                externalCode,
                level !== null
                    ? `level ${level} L${level}`
                    : "",
                ...rackCodes,
                ...rackModels,
                STATUS_CONFIG[status].label,
            ].join(" ")
        );

        uniqueLocations.set(
            location.code,
            {
                code: location.code,

                areaCode,

                externalCode,

                level,

                enabled: location.enabled,

                rackCodes,

                rackModels,

                incomingTasks:
                    incomingTasks.length,

                outgoingTasks:
                    outgoingTasks.length,

                exceptionalTasks,

                status,

                missing: false,

                searchableText,
            }
        );
    }

    return Array
        .from(uniqueLocations.values())
        .sort(
            (first, second) =>
                locationCollator.compare(
                    first.code,
                    second.code
                )
        );
}


/* =========================================================
   7. MISSING LOCATION RECORD

   Preserve the selected form value if its location is
   temporarily missing from the supplied master data.
   ========================================================= */

function createMissingLocationOption(
    code: string
): LocationOption {
    return {
        code,

        areaCode: "",

        externalCode: "",

        level: null,

        enabled: false,

        rackCodes: [],

        rackModels: [],

        incomingTasks: 0,

        outgoingTasks: 0,

        exceptionalTasks: 0,

        status: "unknown",

        missing: true,

        searchableText:
            normalizeSearch(code),
    };
}


/* =========================================================
   8. INTELLIGENT SEARCH RANKING
   ========================================================= */

function getSearchScore(
    option: LocationOption,
    query: string
): number {

    if (!query) {
        return 0;
    }

    const code =
        normalizeSearch(option.code);

    const externalCode =
        normalizeSearch(option.externalCode);

    const areaCode =
        normalizeSearch(option.areaCode);

    const rackCodes =
        option.rackCodes.map(normalizeSearch);

    if (code === query) {
        return 0;
    }

    if (externalCode === query) {
        return 1;
    }

    if (rackCodes.includes(query)) {
        return 2;
    }

    if (code.startsWith(query)) {
        return 3;
    }

    if (externalCode.startsWith(query)) {
        return 4;
    }

    if (code.includes(query)) {
        return 5;
    }

    if (areaCode === query) {
        return 6;
    }

    if (areaCode.startsWith(query)) {
        return 7;
    }

    if (
        rackCodes.some(
            (rackCode) =>
                rackCode.includes(query)
        )
    ) {
        return 8;
    }

    if (
        option.searchableText.includes(query)
    ) {
        return 9;
    }

    const terms = query
        .split(/\s+/)
        .filter(Boolean);

    if (
        terms.length > 1 &&
        terms.every(
            (term) =>
                option.searchableText.includes(term)
        )
    ) {
        return 10;
    }

    return Number.POSITIVE_INFINITY;
}


/* =========================================================
   9. LOCATION SEARCH ENGINE
   ========================================================= */

function searchLocations(
    options: LocationOption[],
    inputValue: string,
    resultLimit: number
): LocationOption[] {

    const query =
        normalizeSearch(inputValue);

    const limit =
        getSafeResultLimit(resultLimit);

    if (!query) {
        return options.slice(0, limit);
    }

    const results: RankedLocation[] = [];

    for (const option of options) {
        const score = getSearchScore(
            option,
            query
        );

        if (Number.isFinite(score)) {
            results.push({
                option,
                score,
            });
        }
    }

    results.sort(
        (first, second) => {
            if (first.score !== second.score) {
                return first.score - second.score;
            }

            return locationCollator.compare(
                first.option.code,
                second.option.code
            );
        }
    );

    return results
        .slice(0, limit)
        .map(
            (result) => result.option
        );
}


/* =========================================================
   10. STATUS ICON
   ========================================================= */

function LocationStatusIcon({
    status,
}: {
    status: OperationalStatus;
}) {
    switch (status) {
        case "available":
            return (
                <CheckCircleOutlineRounded
                    fontSize="small"
                />
            );

        case "occupied":
            return (
                <WarehouseRounded
                    fontSize="small"
                />
            );

        case "reserved":
            return (
                <Inventory2Rounded
                    fontSize="small"
                />
            );

        case "in-transit":
            return (
                <LocalShippingRounded
                    fontSize="small"
                />
            );

        case "exception":
        case "unknown":
            return (
                <WarningAmberRounded
                    fontSize="small"
                />
            );

        case "disabled":
            return (
                <BlockRounded
                    fontSize="small"
                />
            );

        default:
            return (
                <LocationOnRounded
                    fontSize="small"
                />
            );
    }
}


/* =========================================================
   11. LOCATION STATUS CHIP
   ========================================================= */

function LocationStatusChip({
    status,
}: {
    status: OperationalStatus;
}) {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const config =
        STATUS_CONFIG[status];

    const color = darkMode
        ? config.darkColor
        : config.color;

    const background = darkMode
        ? config.darkBackground
        : config.background;

    return (
        <Chip
            size="small"
            label={config.label}
            sx={{
                height: 24,

                color,

                bgcolor: background,

                fontSize: 10,

                fontWeight: 800,

                flexShrink: 0,

                "& .MuiChip-label": {
                    px: 1,
                },
            }}
        />
    );
}


/* =========================================================
   12. SEARCH HIGHLIGHTING
   ========================================================= */

function HighlightedText({
    text,
    query,
}: {
    text: string;
    query: string;
}) {
    const theme = useTheme();

    const cleanQuery = query.trim();

    if (!cleanQuery) {
        return <>{text}</>;
    }

    const index = text
        .toLowerCase()
        .indexOf(
            cleanQuery.toLowerCase()
        );

    if (index === -1) {
        return <>{text}</>;
    }

    return (
        <>
            {text.slice(0, index)}

            <Box
                component="mark"
                sx={{
                    px: 0.25,

                    borderRadius: 0.5,

                    color: "primary.main",

                    bgcolor: alpha(
                        theme.palette.primary.main,
                        0.14
                    ),

                    fontWeight: 800,
                }}
            >
                {text.slice(
                    index,
                    index + cleanQuery.length
                )}
            </Box>

            {text.slice(
                index + cleanQuery.length
            )}
        </>
    );
}


/* =========================================================
   13. LOCATION OPTION CONTENT
   ========================================================= */

function LocationOptionContent({
    option,
    query,
    selected,
}: {
    option: LocationOption;
    query: string;
    selected: boolean;
}) {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const config =
        STATUS_CONFIG[option.status];

    const color = darkMode
        ? config.darkColor
        : config.color;

    const background = darkMode
        ? config.darkBackground
        : config.background;

    return (
        <Stack
            direction="row"
            alignItems="flex-start"
            spacing={1.25}
            sx={{
                width: "100%",

                minWidth: 0,

                py: 0.75,
            }}
        >

            {/* Location status icon */}

            <Box
                sx={{
                    width: 40,

                    height: 40,

                    flexShrink: 0,

                    display: "grid",

                    placeItems: "center",

                    borderRadius: 1.5,

                    color,

                    bgcolor: background,
                }}
            >
                <LocationStatusIcon
                    status={option.status}
                />
            </Box>


            {/* Location information */}

            <Box
                sx={{
                    flex: 1,

                    minWidth: 0,
                }}
            >
                <Stack spacing={0.5}>

                    {/* Location code and status */}

                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        flexWrap="wrap"
                        gap={0.5}
                    >
                        <Typography
                            variant="body2"
                            fontWeight={800}
                            sx={{
                                overflowWrap:
                                    "anywhere",
                            }}
                        >
                            <HighlightedText
                                text={option.code}
                                query={query}
                            />
                        </Typography>

                        <LocationStatusChip
                            status={option.status}
                        />
                    </Stack>


                    {/* Area and storage level */}

                    <Stack
                        direction="row"
                        alignItems="center"
                        flexWrap="wrap"
                        gap={1}
                    >
                        {option.areaCode && (
                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Area:{" "}

                                <HighlightedText
                                    text={option.areaCode}
                                    query={query}
                                />
                            </Typography>
                        )}

                        {option.level !== null && (
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={0.25}
                            >
                                <LayersRounded
                                    sx={{
                                        fontSize: 14,

                                        color:
                                            "text.secondary",
                                    }}
                                />

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Level {option.level}
                                </Typography>
                            </Stack>
                        )}
                    </Stack>


                    {/* External WMS code */}

                    {option.externalCode &&
                        option.externalCode !==
                            option.code && (
                            <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{
                                    overflowWrap:
                                        "anywhere",
                                }}
                            >
                                WMS:{" "}

                                <HighlightedText
                                    text={
                                        option.externalCode
                                    }
                                    query={query}
                                />
                            </Typography>
                        )}


                    {/* Assigned rack information */}

                    {option.rackCodes.length > 0 && (
                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={0.5}
                        >
                            <WarehouseRounded
                                sx={{
                                    fontSize: 15,

                                    color:
                                        "primary.main",
                                }}
                            />

                            <Typography
                                variant="caption"
                                fontWeight={600}
                                sx={{
                                    overflowWrap:
                                        "anywhere",
                                }}
                            >
                                Rack:{" "}

                                <HighlightedText
                                    text={
                                        option.rackCodes
                                            .slice(0, 2)
                                            .join(", ")
                                    }
                                    query={query}
                                />

                                {option.rackCodes.length > 2
                                    ? ` +${option.rackCodes.length - 2}`
                                    : ""}
                            </Typography>
                        </Stack>
                    )}


                    {/* Transport task information */}

                    {(
                        option.incomingTasks > 0 ||
                        option.outgoingTasks > 0
                    ) && (
                        <Stack
                            direction="row"
                            flexWrap="wrap"
                            gap={0.75}
                        >
                            {option.incomingTasks > 0 && (
                                <Chip
                                    size="small"
                                    variant="outlined"
                                    color="warning"
                                    label={
                                        `${option.incomingTasks} incoming`
                                    }
                                    sx={{
                                        height: 22,

                                        fontSize: 10,
                                    }}
                                />
                            )}

                            {option.outgoingTasks > 0 && (
                                <Chip
                                    size="small"
                                    variant="outlined"
                                    color="secondary"
                                    label={
                                        `${option.outgoingTasks} outgoing`
                                    }
                                    sx={{
                                        height: 22,

                                        fontSize: 10,
                                    }}
                                />
                            )}

                            {option.exceptionalTasks > 0 && (
                                <Chip
                                    size="small"
                                    color="error"
                                    variant="outlined"
                                    label={
                                        `${option.exceptionalTasks} exceptions`
                                    }
                                    sx={{
                                        height: 22,

                                        fontSize: 10,
                                    }}
                                />
                            )}
                        </Stack>
                    )}

                    {option.missing && (
                        <Typography
                            variant="caption"
                            color="warning.main"
                        >
                            Location record unavailable
                        </Typography>
                    )}

                </Stack>
            </Box>

            {selected && (
                <CheckCircleOutlineRounded
                    color="success"
                    fontSize="small"
                />
            )}

        </Stack>
    );
}


/* =========================================================
   14. EMPTY SEARCH STATE
   ========================================================= */

function EmptyLocationState({
    hasLocations,
    availableOnly,
}: {
    hasLocations: boolean;
    availableOnly: boolean;
}) {
    return (
        <Stack
            spacing={1}
            alignItems="center"
            sx={{
                py: 2,

                px: 1,

                textAlign: "center",
            }}
        >
            <SearchRounded
                color="disabled"
                sx={{
                    fontSize: 32,
                }}
            />

            <Typography
                variant="body2"
                fontWeight={800}
                color="text.primary"
            >
                {!hasLocations
                    ? "No warehouse locations available"
                    : availableOnly
                        ? "No matching available locations"
                        : "No matching locations"}
            </Typography>

            <Typography
                variant="caption"
                color="text.secondary"
            >
                {!hasLocations
                    ? "Location data is empty or has not been loaded."
                    : "Try another location code, area, external code or rack."}
            </Typography>
        </Stack>
    );
}


/* =========================================================
   15. SELECTED LOCATION SUMMARY
   ========================================================= */

function SelectedLocationSummary({
    option,
}: {
    option: LocationOption;
}) {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const config =
        STATUS_CONFIG[option.status];

    const color = darkMode
        ? config.darkColor
        : config.color;

    return (
        <Box
            sx={{
                p: 1.25,

                borderRadius: 2,

                border: "1px solid",

                borderColor: alpha(
                    color,
                    0.3
                ),

                bgcolor: alpha(
                    color,
                    0.055
                ),
            }}
        >
            <Stack spacing={1}>

                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                >
                    <Box
                        sx={{
                            color,

                            display: "flex",

                            alignItems: "center",
                        }}
                    >
                        <LocationStatusIcon
                            status={option.status}
                        />
                    </Box>

                    <Box
                        sx={{
                            flex: 1,

                            minWidth: 0,
                        }}
                    >
                        <Typography
                            variant="caption"
                            fontWeight={800}
                            sx={{
                                color,
                            }}
                        >
                            Selected warehouse location
                        </Typography>

                        <Typography
                            variant="body2"
                            fontWeight={800}
                            sx={{
                                overflowWrap:
                                    "anywhere",
                            }}
                        >
                            {option.code}
                        </Typography>
                    </Box>

                    <LocationStatusChip
                        status={option.status}
                    />
                </Stack>


                {/* Selected location metrics */}

                {!option.missing && (
                    <Box
                        sx={{
                            display: "grid",

                            gridTemplateColumns:
                                "repeat(3, minmax(0, 1fr))",

                            gap: 0.75,
                        }}
                    >
                        {[
                            {
                                label: "Area",

                                value:
                                    option.areaCode ||
                                    "—",
                            },

                            {
                                label: "Level",

                                value:
                                    option.level ??
                                    "—",
                            },

                            {
                                label: "Racks",

                                value:
                                    option.rackCodes.length,
                            },
                        ].map((metric) => (
                            <Box
                                key={metric.label}
                                sx={{
                                    p: 0.75,

                                    minWidth: 0,

                                    borderRadius: 1,

                                    bgcolor:
                                        "background.paper",
                                }}
                            >
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {metric.label}
                                </Typography>

                                <Typography
                                    variant="body2"
                                    fontWeight={800}
                                    sx={{
                                        overflowWrap:
                                            "anywhere",
                                    }}
                                >
                                    {metric.value}
                                </Typography>
                            </Box>
                        ))}
                    </Box>
                )}

                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    {config.description}
                </Typography>

            </Stack>
        </Box>
    );
}


/* =========================================================
   16. MAIN LOCATION AUTOCOMPLETE
   ========================================================= */

export function LocationAutocomplete({
    label = DEFAULT_LABEL,

    required,

    disabled = false,

    locations,

    placeholder = DEFAULT_PLACEHOLDER,

    helperText,

    resultLimit = DEFAULT_RESULT_LIMIT,

    availableOnly = false,

    preventUnavailableSelection = false,

    showLocationCount = true,

    showSelectedDetails = true,

}: LocationAutocompleteProps) {

    const theme = useTheme();

    const { control } =
        useFormContext<LocationFormValues>();

    const racks =
        useAtomValue(shelvesAtom);

    const transportTasks =
        useAtomValue(transportTasksAtom);


    /* =====================================================
       17. MEMOIZED LOCATION INDEX
       ===================================================== */

    const locationIndex = useMemo(
        () =>
            buildLocationIndex(
                locations,
                racks,
                transportTasks
            ),
        [
            locations,
            racks,
            transportTasks,
        ]
    );

    const locationLookup = useMemo(
        () =>
            new Map(
                locationIndex.map(
                    (option) => [
                        option.code,
                        option,
                    ] as const
                )
            ),
        [locationIndex]
    );


    /* =====================================================
       18. AVAILABLE LOCATION FILTER
       ===================================================== */

    const selectableLocations = useMemo(
        () =>
            availableOnly
                ? locationIndex.filter(
                    (option) =>
                        option.status ===
                        "available"
                )
                : locationIndex,
        [
            locationIndex,
            availableOnly,
        ]
    );


    /* =====================================================
       19. LOCATION STATISTICS
       ===================================================== */

    const statistics = useMemo(() => {
        const counts = {
            total: locationIndex.length,

            available: 0,

            occupied: 0,

            reserved: 0,

            inTransit: 0,

            exception: 0,

            disabled: 0,
        };

        for (const option of locationIndex) {
            switch (option.status) {
                case "available":
                    counts.available++;
                    break;

                case "occupied":
                    counts.occupied++;
                    break;

                case "reserved":
                    counts.reserved++;
                    break;

                case "in-transit":
                    counts.inTransit++;
                    break;

                case "exception":
                    counts.exception++;
                    break;

                case "disabled":
                    counts.disabled++;
                    break;
            }
        }

        return counts;

    }, [locationIndex]);

    const safeResultLimit =
        getSafeResultLimit(resultLimit);


    /* =====================================================
       20. REACT HOOK FORM CONTROLLER
       ===================================================== */

    return (
        <Controller
            name="locationCode"
            control={control}

            render={({
                field,
                fieldState: { error },
            }) => {

                const selectedCode =
                    field.value ?? "";

                const selectedLocation =
                    locationLookup.get(
                        selectedCode
                    ) ?? null;

                const missingLocation =
                    selectedCode.length > 0 &&
                    selectedLocation === null;

                const fallbackLocation =
                    missingLocation
                        ? createMissingLocationOption(
                            selectedCode
                        )
                        : null;

                const currentValue =
                    selectedLocation ??
                    fallbackLocation;

                const isDisabled =
                    disabled ||
                    Boolean(field.disabled);


                /* =========================================
                   Preserve the selected location even when
                   available-only filtering excludes it.
                   ========================================= */

                const selectedOutsideFilter =
                    currentValue !== null &&
                    !selectableLocations.some(
                        (option) =>
                            option.code ===
                            currentValue.code
                    );

                const availableOptions =
                    selectedOutsideFilter &&
                    currentValue
                        ? [
                            currentValue,
                            ...selectableLocations,
                        ]
                        : selectableLocations;


                /* =========================================
                   21. HELPER TEXT
                   ========================================= */

                const currentHelperText =
                    error?.message ??
                    (
                        missingLocation
                            ? "The selected location is missing from the supplied warehouse location data."
                            : helperText
                    ) ??
                    (
                        availableOnly
                            ? "Showing locations with no assigned rack or active movement task."
                            : "Search by location code, area, WMS code or rack."
                    );


                /* =========================================
                   22. LOCATION SEARCH INTERFACE
                   ========================================= */

                return (
                    <Stack spacing={0.75}>

                        <Autocomplete
                            fullWidth

                            size="small"

                            disabled={isDisabled}

                            value={currentValue}

                            options={availableOptions}

                            autoHighlight

                            openOnFocus

                            selectOnFocus

                            clearOnEscape

                            handleHomeEndKeys

                            forcePopupIcon

                            getOptionKey={
                                (option) =>
                                    option.code
                            }

                            getOptionLabel={
                                (option) =>
                                    option.code
                            }

                            isOptionEqualToValue={
                                (option, selected) =>
                                    option.code ===
                                    selected.code
                            }


                            /* =============================
                               23. OPERATIONAL RESTRICTIONS

                               Existing selections remain
                               visible, but unavailable
                               options can be restricted.
                               ============================= */

                            getOptionDisabled={
                                (option) =>
                                    option.missing ||
                                    (
                                        availableOnly &&
                                        option.status !==
                                            "available"
                                    ) ||
                                    (
                                        preventUnavailableSelection &&
                                        option.status !==
                                            "available"
                                    )
                            }


                            /* =============================
                               24. INTELLIGENT FILTERING
                               ============================= */

                            filterOptions={(
                                options,
                                state
                            ) =>
                                searchLocations(
                                    options,
                                    state.inputValue,
                                    safeResultLimit
                                )
                            }


                            /* =============================
                               25. FORM SELECTION HANDLING

                               Store only the original
                               location code in the form.
                               ============================= */

                            onChange={(
                                _,
                                option
                            ) => {
                                field.onChange(
                                    option?.code ?? ""
                                );
                            }}

                            onBlur={field.onBlur}

                            clearText="Clear warehouse location"

                            closeText="Close warehouse locations"

                            openText="Show warehouse locations"

                            noOptionsText={
                                <EmptyLocationState
                                    hasLocations={
                                        locationIndex.length > 0
                                    }
                                    availableOnly={
                                        availableOnly
                                    }
                                />
                            }


                            /* =============================
                               26. DROPDOWN RENDERING
                               ============================= */

                            renderOption={(
                                optionProps,
                                option,
                                state
                            ) => {
                                const {
                                    key,
                                    ...listItemProps
                                } = optionProps;

                                return (
                                    <li
                                        key={key}
                                        {...listItemProps}
                                    >
                                        <LocationOptionContent
                                            option={option}
                                            query={
                                                state.inputValue
                                            }
                                            selected={
                                                state.selected
                                            }
                                        />
                                    </li>
                                );
                            }}


                            /* =============================
                               27. SEARCH INPUT
                               ============================= */

                            renderInput={(
                                params
                            ) => (
                                <TextField
                                    {...params}

                                    label={label}

                                    placeholder={
                                        placeholder
                                    }

                                    required={
                                        required
                                    }

                                    variant="outlined"

                                    error={
                                        Boolean(error)
                                    }

                                    helperText={
                                        currentHelperText
                                    }

                                    inputRef={
                                        field.ref
                                    }

                                    slotProps={
                                        textFieldSlotProps
                                    }

                                    sx={{
                                        "& .MuiOutlinedInput-root": {
                                            borderRadius: 2,
                                        },

                                        "& .MuiFormHelperText-root": {
                                            mx: 0.25,

                                            lineHeight: 1.5,
                                        },
                                    }}
                                />
                            )}


                            /* =============================
                               28. COMPONENT STYLING
                               ============================= */

                            sx={{
                                "& .MuiAutocomplete-input": {
                                    fontWeight: 600,
                                },

                                "& .MuiAutocomplete-popupIndicator": {
                                    color: "text.secondary",
                                },

                                "& .MuiAutocomplete-clearIndicator": {
                                    color: "text.secondary",
                                },
                            }}

                            slotProps={{
                                paper: {
                                    elevation: 8,

                                    sx: {
                                        mt: 0.75,

                                        borderRadius: 2,

                                        border: "1px solid",

                                        borderColor:
                                            "divider",

                                        overflow: "hidden",

                                        bgcolor:
                                            "background.paper",
                                    },
                                },

                                listbox: {
                                    sx: {
                                        maxHeight: 420,

                                        p: 0.75,

                                        "& .MuiAutocomplete-option": {
                                            minHeight: 64,

                                            px: 1,

                                            py: 0.5,

                                            mb: 0.25,

                                            borderRadius: 1.5,
                                        },

                                        "& .MuiAutocomplete-option.Mui-focused": {
                                            bgcolor: alpha(
                                                theme.palette.primary.main,
                                                0.08
                                            ),
                                        },

                                        '& .MuiAutocomplete-option[aria-selected="true"]': {
                                            bgcolor: alpha(
                                                theme.palette.primary.main,
                                                0.12
                                            ),
                                        },

                                        '& .MuiAutocomplete-option[aria-disabled="true"]': {
                                            opacity: 0.55,
                                        },
                                    },
                                },
                            }}
                        />


                        {/* =================================
                            29. SELECTED LOCATION DETAILS
                            ================================= */}

                        {showSelectedDetails &&
                            currentValue && (
                                <SelectedLocationSummary
                                    option={currentValue}
                                />
                            )}


                        {/* =================================
                            30. LOCATION AVAILABILITY COUNTS
                            ================================= */}

                        {showLocationCount && (
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                flexWrap="wrap"
                                gap={0.75}
                                sx={{
                                    px: 0.25,
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={0.5}
                                >
                                    <LocationOnRounded
                                        sx={{
                                            fontSize: 15,

                                            color:
                                                "text.secondary",
                                        }}
                                    />

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {statistics.total.toLocaleString(
                                            "en-US"
                                        )}

                                        {statistics.total === 1
                                            ? " location"
                                            : " locations"}
                                    </Typography>
                                </Stack>

                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={0.5}
                                >
                                    <Box
                                        sx={{
                                            width: 7,

                                            height: 7,

                                            borderRadius:
                                                "50%",

                                            bgcolor:
                                                "success.main",
                                        }}
                                    />

                                    <Typography
                                        variant="caption"
                                        color="success.main"
                                        fontWeight={700}
                                    >
                                        {statistics.available.toLocaleString(
                                            "en-US"
                                        )}
                                        {" "}available
                                    </Typography>
                                </Stack>

                                {selectableLocations.length >
                                    safeResultLimit && (
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Up to {safeResultLimit}
                                        {" "}results
                                    </Typography>
                                )}
                            </Stack>
                        )}

                    </Stack>
                );
            }}
        />
    );
}