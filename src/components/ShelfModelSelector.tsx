import {
    Alert,
    Autocomplete,
    Box,
    Button,
    Checkbox,
    Chip,
    Divider,
    LinearProgress,
    Stack,
    TextField,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import WarehouseRounded from
    "@mui/icons-material/WarehouseRounded";

import Inventory2Rounded from
    "@mui/icons-material/Inventory2Rounded";

import CheckBoxOutlineBlankRounded from
    "@mui/icons-material/CheckBoxOutlineBlankRounded";

import CheckBoxRounded from
    "@mui/icons-material/CheckBoxRounded";

import CheckCircleOutlineRounded from
    "@mui/icons-material/CheckCircleOutlineRounded";

import WarningAmberRounded from
    "@mui/icons-material/WarningAmberRounded";

import LocationOnRounded from
    "@mui/icons-material/LocationOnRounded";

import LayersRounded from
    "@mui/icons-material/LayersRounded";

import SearchRounded from
    "@mui/icons-material/SearchRounded";

import SelectAllRounded from
    "@mui/icons-material/SelectAllRounded";

import ClearAllRounded from
    "@mui/icons-material/ClearAllRounded";

import InfoOutlined from
    "@mui/icons-material/InfoOutlined";

import { useMemo } from "react";

import { useAtomValue } from "jotai";

import {
    Controller,
    useFormContext,
} from "react-hook-form";

import {
    shelfModelsAtom,
    shelvesAtom,
    mapLocationsAtom,
    inventoriesAtom,
} from "../store";

import { textFieldSlotProps } from "./props";


/* =========================================================
   WCM INTELLIGENCE
   RACK COMPATIBILITY INTELLIGENCE SELECTOR

   Warehouse storage configuration
   Rack model compatibility
   Inventory-bearing rack visibility
   Storage location intelligence
   Master-data validation
   ========================================================= */


/* =========================================================
   1. CONFIGURATION
   ========================================================= */

const DEFAULT_RESULT_LIMIT = 50;

const MAX_RESULT_LIMIT = 200;

const collator = new Intl.Collator("en-US", {
    numeric: true,
    sensitivity: "base",
});

const numberFormatter = new Intl.NumberFormat(
    "en-US"
);


/* =========================================================
   2. COMPONENT TYPES
   ========================================================= */

export interface ShelfModelSelectorProps {
    label?: string;

    required: boolean;

    disabled?: boolean;

    placeholder?: string;

    helperText?: string;

    resultLimit?: number;

    showSummary?: boolean;

    showStatistics?: boolean;

    showBulkActions?: boolean;

    showOptionDetails?: boolean;

    compact?: boolean;

    currentRackModel?: string | null;
}

interface ShelfModelFormValues {
    shelfModels: string[];
}

interface RackRecord {
    code: string;

    model: string;

    enabled: boolean;

    locationCode?: string | null;
}

interface LocationRecord {
    code: string;

    enabled: boolean;

    shelfModels: readonly string[];
}

interface InventoryRecord {
    shelfCode?: string | null;
}

type RackModelStatus =
    | "operational"
    | "unused"
    | "attention"
    | "missing";

interface RackModelOption {
    code: string;

    normalizedCode: string;

    totalRacks: number;

    enabledRacks: number;

    disabledRacks: number;

    assignedRacks: number;

    unassignedRacks: number;

    inventoryBearingRacks: number;

    compatibleLocations: number;

    enabledCompatibleLocations: number;

    disabledCompatibleLocations: number;

    incompatibleAssignedRacks: number;

    missingLocationRacks: number;

    status: RackModelStatus;

    missing: boolean;
}


/* =========================================================
   3. STATUS CONFIGURATION
   ========================================================= */

const STATUS_CONFIG = {
    operational: {
        label: "Configured",

        color: "#059669",

        darkColor: "#34D399",

        background: "#D1FAE5",

        darkBackground: "#064E3B",

        description:
            "This rack model exists in the loaded master data.",
    },

    unused: {
        label: "No Rack Records",

        color: "#64748B",

        darkColor: "#CBD5E1",

        background: "#E2E8F0",

        darkBackground: "#334155",

        description:
            "No rack records currently reference this model.",
    },

    attention: {
        label: "Requires Review",

        color: "#D97706",

        darkColor: "#FBBF24",

        background: "#FEF3C7",

        darkBackground: "#78350F",

        description:
            "One or more associated rack records require review.",
    },

    missing: {
        label: "Missing Model",

        color: "#DC2626",

        darkColor: "#F87171",

        background: "#FEE2E2",

        darkBackground: "#7F1D1D",

        description:
            "This model is missing from the loaded rack model master data.",
    },
};


/* =========================================================
   4. GENERAL UTILITIES
   ========================================================= */

function normalizeSearch(value: string): string {
    return value
        .trim()
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "");
}

function formatNumber(value: number): string {
    return numberFormatter.format(value);
}

function uniqueModels(
    values: readonly string[]
): string[] {

    return Array.from(
        new Set(
            values.filter(
                (value) =>
                    typeof value === "string" &&
                    value.trim().length > 0
            )
        )
    );
}

function getSafeResultLimit(
    value: number
): number {

    if (!Number.isFinite(value)) {
        return DEFAULT_RESULT_LIMIT;
    }

    return Math.max(
        1,
        Math.min(
            MAX_RESULT_LIMIT,
            Math.floor(value)
        )
    );
}

function createEmptyModel(
    code: string,
    missing = false
): RackModelOption {

    return {
        code,

        normalizedCode: normalizeSearch(code),

        totalRacks: 0,

        enabledRacks: 0,

        disabledRacks: 0,

        assignedRacks: 0,

        unassignedRacks: 0,

        inventoryBearingRacks: 0,

        compatibleLocations: 0,

        enabledCompatibleLocations: 0,

        disabledCompatibleLocations: 0,

        incompatibleAssignedRacks: 0,

        missingLocationRacks: 0,

        status: missing
            ? "missing"
            : "unused",

        missing,
    };
}


/* =========================================================
   5. RACK MODEL INTELLIGENCE INDEX

   Build statistics from the currently loaded warehouse
   records without modifying the original store.
   ========================================================= */

function buildRackModelIndex(
    models: readonly string[],

    racks: readonly RackRecord[],

    locations: readonly LocationRecord[],

    inventories: readonly InventoryRecord[]
): RackModelOption[] {

    const modelIndex =
        new Map<string, RackModelOption>();

    const locationIndex =
        new Map<string, LocationRecord>();

    const inventoryRackCodes =
        new Set<string>();


    /* Initialize the rack model master data. */

    for (const model of uniqueModels(models)) {

        modelIndex.set(
            model,
            createEmptyModel(model)
        );
    }


    /* Index mapped storage locations. */

    for (const location of locations) {

        if (!locationIndex.has(location.code)) {

            locationIndex.set(
                location.code,
                location
            );
        }
    }


    /* Identify racks containing inventory records. */

    for (const inventory of inventories) {

        if (inventory.shelfCode) {

            inventoryRackCodes.add(
                inventory.shelfCode
            );
        }
    }


    /* Calculate configured location compatibility. */

    for (const location of locationIndex.values()) {

        const compatibleModels =
            uniqueModels(location.shelfModels ?? []);

        for (const modelCode of compatibleModels) {

            const model =
                modelIndex.get(modelCode);

            if (!model) {
                continue;
            }

            model.compatibleLocations++;

            if (location.enabled) {

                model.enabledCompatibleLocations++;

            } else {

                model.disabledCompatibleLocations++;
            }
        }
    }


    /* Calculate rack statistics. */

    const processedRacks =
        new Set<string>();

    for (const rack of racks) {

        if (processedRacks.has(rack.code)) {
            continue;
        }

        processedRacks.add(rack.code);

        const model =
            modelIndex.get(rack.model);

        if (!model) {
            continue;
        }

        model.totalRacks++;

        if (rack.enabled) {

            model.enabledRacks++;

        } else {

            model.disabledRacks++;
        }

        if (inventoryRackCodes.has(rack.code)) {

            model.inventoryBearingRacks++;
        }


        /* Unassigned racks. */

        if (!rack.locationCode) {

            model.unassignedRacks++;

            continue;
        }


        /* Resolve assigned storage location. */

        model.assignedRacks++;

        const location =
            locationIndex.get(
                rack.locationCode
            );

        if (!location) {

            model.missingLocationRacks++;

            continue;
        }


        /* Detect existing compatibility mismatches. */

        if (
            !location.shelfModels?.includes(
                rack.model
            )
        ) {

            model.incompatibleAssignedRacks++;
        }
    }


    /* Determine inferred model status. */

    for (const model of modelIndex.values()) {

        const requiresReview =
            model.disabledRacks > 0 ||
            model.incompatibleAssignedRacks > 0 ||
            model.missingLocationRacks > 0;

        if (requiresReview) {

            model.status = "attention";

        } else if (model.totalRacks > 0) {

            model.status = "operational";

        } else {

            model.status = "unused";
        }
    }


    return Array
        .from(modelIndex.values())
        .sort(
            (first, second) =>
                collator.compare(
                    first.code,
                    second.code
                )
        );
}


/* =========================================================
   6. SEARCH RANKING
   ========================================================= */

function getSearchScore(
    option: RackModelOption,
    query: string
): number {

    if (!query) {
        return 0;
    }

    if (option.normalizedCode === query) {
        return 0;
    }

    if (option.normalizedCode.startsWith(query)) {
        return 1;
    }

    if (option.normalizedCode.includes(query)) {
        return 2;
    }

    const searchableText = normalizeSearch(
        [
            option.code,

            STATUS_CONFIG[option.status].label,

            option.totalRacks > 0
                ? "existing racks"
                : "unused",

            option.enabledRacks > 0
                ? "enabled active"
                : "",

            option.disabledRacks > 0
                ? "disabled"
                : "",

            option.unassignedRacks > 0
                ? "unassigned"
                : "",

            option.inventoryBearingRacks > 0
                ? "inventory"
                : "",

            option.incompatibleAssignedRacks > 0
                ? "incompatible exception"
                : "",
        ].join(" ")
    );

    if (searchableText.includes(query)) {
        return 3;
    }

    const terms = query
        .split(/\s+/)
        .filter(Boolean);

    if (
        terms.length > 1 &&
        terms.every(
            (term) =>
                searchableText.includes(term)
        )
    ) {
        return 4;
    }

    return Number.POSITIVE_INFINITY;
}

function searchModels(
    options: RackModelOption[],

    inputValue: string,

    resultLimit: number
): RackModelOption[] {

    const query =
        normalizeSearch(inputValue);

    const limit =
        getSafeResultLimit(resultLimit);

    if (!query) {
        return options.slice(0, limit);
    }

    return options
        .map((option) => ({
            option,

            score: getSearchScore(
                option,
                query
            ),
        }))

        .filter(
            (result) =>
                Number.isFinite(result.score)
        )

        .sort((first, second) => {

            if (first.score !== second.score) {

                return first.score - second.score;
            }

            return collator.compare(
                first.option.code,
                second.option.code
            );
        })

        .slice(0, limit)

        .map((result) => result.option);
}


/* =========================================================
   7. STATUS CHIP
   ========================================================= */

function RackModelStatusChip({
    status,
}: {
    status: RackModelStatus;
}) {

    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const config =
        STATUS_CONFIG[status];

    return (
        <Chip
            size="small"

            label={config.label}

            sx={{
                height: 24,

                fontSize: 10,

                fontWeight: 800,

                flexShrink: 0,

                color: darkMode
                    ? config.darkColor
                    : config.color,

                bgcolor: darkMode
                    ? config.darkBackground
                    : config.background,

                "& .MuiChip-label": {
                    px: 1,
                },
            }}
        />
    );
}


/* =========================================================
   8. SEARCH HIGHLIGHTING
   ========================================================= */

function HighlightedText({
    text,

    query,
}: {
    text: string;

    query: string;
}) {

    const theme = useTheme();

    const cleanQuery =
        query.trim();

    if (!cleanQuery) {
        return <>{text}</>;
    }

    const index = text
        .toLowerCase()
        .indexOf(
            cleanQuery.toLowerCase()
        );

    if (index < 0) {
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

                    fontWeight: 800,

                    color: "primary.main",

                    bgcolor: alpha(
                        theme.palette.primary.main,
                        0.15
                    ),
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
   9. RACK MODEL OPTION CONTENT
   ========================================================= */

function RackModelOptionContent({
    option,

    selected,

    query,

    showDetails,
}: {
    option: RackModelOption;

    selected: boolean;

    query: string;

    showDetails: boolean;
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

            spacing={1}

            sx={{
                width: "100%",

                minWidth: 0,

                py: 0.75,
            }}
        >

            {/* Multiple-selection indicator */}

            <Checkbox
                checked={selected}

                tabIndex={-1}

                disableRipple

                icon={
                    <CheckBoxOutlineBlankRounded
                        fontSize="small"
                    />
                }

                checkedIcon={
                    <CheckBoxRounded
                        fontSize="small"
                    />
                }

                slotProps={{
                    input: {
                        "aria-hidden": true,
                    },
                }}

                sx={{
                    p: 0.25,

                    mt: 0.75,

                    pointerEvents: "none",
                }}
            />


            {/* Rack model icon */}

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
                {option.missing ? (

                    <WarningAmberRounded
                        fontSize="small"
                    />

                ) : (

                    <WarehouseRounded
                        fontSize="small"
                    />
                )}
            </Box>


            {/* Model information */}

            <Box
                sx={{
                    flex: 1,

                    minWidth: 0,
                }}
            >
                <Stack spacing={0.75}>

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
                                overflowWrap: "anywhere",
                            }}
                        >
                            <HighlightedText
                                text={option.code}

                                query={query}
                            />
                        </Typography>

                        <RackModelStatusChip
                            status={option.status}
                        />
                    </Stack>


                    {option.missing ? (

                        <Typography
                            variant="caption"

                            color="error.main"
                        >
                            Rack model master-data record unavailable
                        </Typography>

                    ) : showDetails ? (

                        <>

                            {/* Rack and location counts */}

                            <Stack
                                direction="row"

                                flexWrap="wrap"

                                alignItems="center"

                                gap={1.25}
                            >
                                <Stack
                                    direction="row"

                                    alignItems="center"

                                    spacing={0.5}
                                >
                                    <WarehouseRounded
                                        sx={{
                                            fontSize: 15,

                                            color: "text.secondary",
                                        }}
                                    />

                                    <Typography
                                        variant="caption"

                                        fontWeight={700}
                                    >
                                        {formatNumber(
                                            option.totalRacks
                                        )}

                                        {" "}racks
                                    </Typography>
                                </Stack>

                                <Stack
                                    direction="row"

                                    alignItems="center"

                                    spacing={0.5}
                                >
                                    <LocationOnRounded
                                        sx={{
                                            fontSize: 15,

                                            color: "primary.main",
                                        }}
                                    />

                                    <Typography
                                        variant="caption"

                                        color="text.secondary"
                                    >
                                        {formatNumber(
                                            option.compatibleLocations
                                        )}

                                        {" "}compatible locations
                                    </Typography>
                                </Stack>

                                <Stack
                                    direction="row"

                                    alignItems="center"

                                    spacing={0.5}
                                >
                                    <Inventory2Rounded
                                        sx={{
                                            fontSize: 15,

                                            color: "text.secondary",
                                        }}
                                    />

                                    <Typography
                                        variant="caption"

                                        color="text.secondary"
                                    >
                                        {formatNumber(
                                            option.inventoryBearingRacks
                                        )}

                                        {" "}with inventory
                                    </Typography>
                                </Stack>
                            </Stack>


                            {/* Operational indicators */}

                            <Stack
                                direction="row"

                                flexWrap="wrap"

                                gap={0.5}
                            >
                                {option.enabledRacks > 0 && (
                                    <Chip
                                        size="small"

                                        color="success"

                                        variant="outlined"

                                        label={
                                            `${option.enabledRacks} enabled`
                                        }

                                        sx={{
                                            height: 22,

                                            fontSize: 10,
                                        }}
                                    />
                                )}

                                {option.disabledRacks > 0 && (
                                    <Chip
                                        size="small"

                                        color="warning"

                                        variant="outlined"

                                        label={
                                            `${option.disabledRacks} disabled`
                                        }

                                        sx={{
                                            height: 22,

                                            fontSize: 10,
                                        }}
                                    />
                                )}

                                {option.unassignedRacks > 0 && (
                                    <Chip
                                        size="small"

                                        variant="outlined"

                                        label={
                                            `${option.unassignedRacks} unassigned`
                                        }

                                        sx={{
                                            height: 22,

                                            fontSize: 10,
                                        }}
                                    />
                                )}

                                {option.incompatibleAssignedRacks > 0 && (
                                    <Chip
                                        size="small"

                                        color="error"

                                        variant="outlined"

                                        label={
                                            `${option.incompatibleAssignedRacks} compatibility mismatches`
                                        }

                                        sx={{
                                            height: 22,

                                            fontSize: 10,
                                        }}
                                    />
                                )}

                                {option.missingLocationRacks > 0 && (
                                    <Chip
                                        size="small"

                                        color="warning"

                                        variant="outlined"

                                        label={
                                            `${option.missingLocationRacks} missing locations`
                                        }

                                        sx={{
                                            height: 22,

                                            fontSize: 10,
                                        }}
                                    />
                                )}
                            </Stack>

                        </>

                    ) : null}

                </Stack>
            </Box>

        </Stack>
    );
}


/* =========================================================
   10. SUMMARY METRIC
   ========================================================= */

function SummaryMetric({
    label,

    value,

    color,
}: {
    label: string;

    value: number;

    color?: string;
}) {

    return (
        <Box
            sx={{
                p: 1.25,

                minWidth: 0,

                borderRadius: 1.5,

                border: "1px solid",

                borderColor: "divider",

                bgcolor: "background.paper",
            }}
        >
            <Typography
                variant="caption"

                color="text.secondary"
            >
                {label}
            </Typography>

            <Typography
                variant="h6"

                fontWeight={800}

                sx={{
                    mt: 0.25,

                    color: color ?? "text.primary",

                    fontVariantNumeric: "tabular-nums",

                    overflowWrap: "anywhere",
                }}
            >
                {formatNumber(value)}
            </Typography>
        </Box>
    );
}


/* =========================================================
   11. SELECTED MODEL INTELLIGENCE PANEL
   ========================================================= */

function CompatibilitySummary({
    selectedModels,

    totalModels,

    locations,

    currentRackModel,
}: {
    selectedModels: RackModelOption[];

    totalModels: number;

    locations: readonly LocationRecord[];

    currentRackModel?: string | null;
}) {

    const theme = useTheme();

    const knownModels =
        selectedModels.filter(
            (model) => !model.missing
        );

    const missingModels =
        selectedModels.filter(
            (model) => model.missing
        );

    const selectedCodes =
        new Set(
            knownModels.map(
                (model) => model.code
            )
        );

    const statistics =
        knownModels.reduce(
            (result, model) => {

                result.totalRacks +=
                    model.totalRacks;

                result.enabledRacks +=
                    model.enabledRacks;

                result.disabledRacks +=
                    model.disabledRacks;

                result.assignedRacks +=
                    model.assignedRacks;

                result.unassignedRacks +=
                    model.unassignedRacks;

                result.inventoryBearingRacks +=
                    model.inventoryBearingRacks;

                result.incompatibleAssignedRacks +=
                    model.incompatibleAssignedRacks;

                result.missingLocationRacks +=
                    model.missingLocationRacks;

                return result;
            },
            {
                totalRacks: 0,

                enabledRacks: 0,

                disabledRacks: 0,

                assignedRacks: 0,

                unassignedRacks: 0,

                inventoryBearingRacks: 0,

                incompatibleAssignedRacks: 0,

                missingLocationRacks: 0,
            }
        );


    /* Count unique compatible storage locations.

       A location supporting multiple selected models
       must only be counted once.
    */

    const compatibleLocationCodes =
        new Set<string>();

    const enabledLocationCodes =
        new Set<string>();

    for (const location of locations) {

        const compatible =
            (location.shelfModels ?? []).some(
                (model) =>
                    selectedCodes.has(model)
            );

        if (!compatible) {
            continue;
        }

        compatibleLocationCodes.add(
            location.code
        );

        if (location.enabled) {

            enabledLocationCodes.add(
                location.code
            );
        }
    }

    const compatibleLocations =
        compatibleLocationCodes.size;

    const enabledCompatibleLocations =
        enabledLocationCodes.size;

    const modelCoverage =
        totalModels > 0
            ? Math.min(
                100,

                Math.round(
                    knownModels.length /
                    totalModels *
                    100
                )
            )
            : 0;

    const currentRackCompatible =
        currentRackModel
            ? selectedCodes.has(currentRackModel)
            : null;


    return (
        <Box
            sx={{
                p: 1.5,

                borderRadius: 2,

                border: "1px solid",

                borderColor: alpha(
                    theme.palette.primary.main,
                    0.25
                ),

                bgcolor: alpha(
                    theme.palette.primary.main,
                    0.035
                ),
            }}
        >
            <Stack spacing={1.5}>

                {/* Header */}

                <Stack
                    direction="row"

                    alignItems="center"

                    spacing={1.25}
                >
                    <Box
                        sx={{
                            width: 44,

                            height: 44,

                            flexShrink: 0,

                            display: "grid",

                            placeItems: "center",

                            borderRadius: 1.5,

                            color: "primary.main",

                            bgcolor: alpha(
                                theme.palette.primary.main,
                                0.12
                            ),
                        }}
                    >
                        <LayersRounded />
                    </Box>

                    <Box sx={{ flex: 1 }}>
                        <Typography
                            variant="caption"

                            color="primary.main"

                            fontWeight={800}
                        >
                            Storage configuration
                        </Typography>

                        <Typography
                            variant="subtitle2"

                            fontWeight={800}
                        >
                            Rack compatibility overview
                        </Typography>
                    </Box>

                    <Chip
                        size="small"

                        color="primary"

                        variant="outlined"

                        label={
                            `${selectedModels.length} selected`
                        }
                    />
                </Stack>

                <Divider />


                {/* Model selection coverage */}

                <Box>
                    <Stack
                        direction="row"

                        justifyContent="space-between"

                        alignItems="center"

                        sx={{ mb: 0.75 }}
                    >
                        <Typography
                            variant="caption"

                            fontWeight={700}
                        >
                            Master-data model coverage
                        </Typography>

                        <Typography
                            variant="caption"

                            fontWeight={800}

                            color="primary.main"
                        >
                            {knownModels.length}
                            {" / "}
                            {totalModels}
                            {" models"}
                        </Typography>
                    </Stack>

                    <LinearProgress
                        variant="determinate"

                        value={modelCoverage}

                        aria-label="Selected rack model coverage"

                        sx={{
                            height: 7,

                            borderRadius: 10,
                        }}
                    />

                    <Typography
                        variant="caption"

                        color="text.secondary"

                        sx={{
                            display: "block",

                            mt: 0.75,
                        }}
                    >
                        {modelCoverage}% of known rack models
                        are included in this selection.
                    </Typography>
                </Box>


                {/* Rack and location statistics */}

                <Box
                    sx={{
                        display: "grid",

                        gridTemplateColumns: {
                            xs: "repeat(2, minmax(0, 1fr))",

                            sm: "repeat(3, minmax(0, 1fr))",
                        },

                        gap: 0.75,
                    }}
                >
                    <SummaryMetric
                        label="Associated racks"

                        value={statistics.totalRacks}
                    />

                    <SummaryMetric
                        label="Enabled racks"

                        value={statistics.enabledRacks}

                        color="success.main"
                    />

                    <SummaryMetric
                        label="Disabled racks"

                        value={statistics.disabledRacks}

                        color={
                            statistics.disabledRacks > 0
                                ? "warning.main"
                                : undefined
                        }
                    />

                    <SummaryMetric
                        label="Assigned racks"

                        value={statistics.assignedRacks}
                    />

                    <SummaryMetric
                        label="Unassigned racks"

                        value={statistics.unassignedRacks}
                    />

                    <SummaryMetric
                        label="Racks with inventory"

                        value={statistics.inventoryBearingRacks}
                    />

                    <SummaryMetric
                        label="Compatible locations"

                        value={compatibleLocations}
                    />

                    <SummaryMetric
                        label="Enabled compatible locations"

                        value={enabledCompatibleLocations}

                        color="success.main"
                    />

                    <SummaryMetric
                        label="Compatibility mismatches"

                        value={
                            statistics.incompatibleAssignedRacks
                        }

                        color={
                            statistics.incompatibleAssignedRacks > 0
                                ? "error.main"
                                : undefined
                        }
                    />
                </Box>


                {/* Current rack compatibility check */}

                {currentRackModel &&
                    currentRackCompatible === true && (

                        <Alert
                            severity="success"

                            icon={
                                <CheckCircleOutlineRounded />
                            }
                        >
                            <Typography
                                variant="body2"

                                fontWeight={700}
                            >
                                Current rack model included
                            </Typography>

                            <Typography variant="caption">
                                {currentRackModel} is included
                                in the selected compatible models.
                            </Typography>
                        </Alert>
                    )}

                {currentRackModel &&
                    currentRackCompatible === false && (

                        <Alert severity="error">

                            <Typography
                                variant="body2"

                                fontWeight={800}
                            >
                                Current rack compatibility warning
                            </Typography>

                            <Typography variant="caption">
                                The current rack model,
                                {" "}{currentRackModel},
                                is not included in the known
                                selected models. Review this
                                configuration before saving.
                            </Typography>

                        </Alert>
                    )}


                {/* Missing master-data records */}

                {missingModels.length > 0 && (
                    <Alert severity="warning">

                        <Typography
                            variant="body2"

                            fontWeight={800}
                        >
                            Missing rack model records
                        </Typography>

                        <Typography variant="caption">
                            The following selected models
                            are missing from the loaded
                            master data:
                        </Typography>

                        <Stack
                            direction="row"

                            flexWrap="wrap"

                            gap={0.5}

                            sx={{ mt: 0.75 }}
                        >
                            {missingModels.map((model) => (
                                <Chip
                                    key={model.code}

                                    size="small"

                                    variant="outlined"

                                    color="warning"

                                    label={model.code}
                                />
                            ))}
                        </Stack>

                    </Alert>
                )}


                {/* Existing compatibility mismatches */}

                {statistics.incompatibleAssignedRacks > 0 && (
                    <Alert severity="warning">

                        <Typography
                            variant="body2"

                            fontWeight={800}
                        >
                            Existing compatibility mismatches
                        </Typography>

                        <Typography variant="caption">
                            {statistics.incompatibleAssignedRacks}
                            {" "}associated racks are assigned
                            to locations that do not list
                            their rack model as compatible.
                        </Typography>

                    </Alert>
                )}


                {/* Missing location records */}

                {statistics.missingLocationRacks > 0 && (
                    <Alert severity="warning">

                        {statistics.missingLocationRacks}
                        {" "}associated racks reference
                        storage locations that could not
                        be found in the loaded map data.

                    </Alert>
                )}


                {/* Configuration explanation */}

                <Stack
                    direction="row"

                    alignItems="flex-start"

                    spacing={0.75}
                >
                    <InfoOutlined
                        sx={{
                            fontSize: 16,

                            mt: 0.15,

                            color: "text.secondary",
                        }}
                    />

                    <Typography
                        variant="caption"

                        color="text.secondary"
                    >
                        Compatibility is based on the rack
                        models configured for each mapped
                        storage location. These statistics
                        do not verify physical dimensions,
                        load limits, equipment clearances
                        or available storage capacity.
                    </Typography>
                </Stack>

            </Stack>
        </Box>
    );
}


/* =========================================================
   12. EMPTY SEARCH STATE
   ========================================================= */

function EmptyModelState({
    hasModels,
}: {
    hasModels: boolean;
}) {

    return (
        <Stack
            alignItems="center"

            spacing={0.75}

            sx={{
                py: 2,

                px: 1,

                textAlign: "center",
            }}
        >
            <SearchRounded
                color="disabled"

                sx={{ fontSize: 32 }}
            />

            <Typography
                variant="body2"

                fontWeight={800}
            >
                {hasModels
                    ? "No matching rack models"
                    : "No rack models available"}
            </Typography>

            <Typography
                variant="caption"

                color="text.secondary"
            >
                {hasModels
                    ? "Try another model code or operational status."
                    : "Rack model master data is empty or has not been loaded."}
            </Typography>
        </Stack>
    );
}


/* =========================================================
   13. MAIN RACK MODEL SELECTOR
   ========================================================= */

export function ShelfModelSelector({
    label = "Compatible rack models",

    required,

    disabled = false,

    placeholder = "Search and select rack models",

    helperText,

    resultLimit = DEFAULT_RESULT_LIMIT,

    showSummary = true,

    showStatistics = true,

    showBulkActions = true,

    showOptionDetails = true,

    compact = false,

    currentRackModel,

}: ShelfModelSelectorProps) {

    const theme = useTheme();

    const { control } =
        useFormContext<ShelfModelFormValues>();


    /* =====================================================
       14. WAREHOUSE STORE DATA
       ===================================================== */

    const models =
        useAtomValue(shelfModelsAtom);

    const racks =
        useAtomValue(shelvesAtom);

    const locations =
        useAtomValue(mapLocationsAtom);

    const inventories =
        useAtomValue(inventoriesAtom);


    /* =====================================================
       15. MEMOIZED MODEL INTELLIGENCE
       ===================================================== */

    const modelOptions = useMemo(
        () =>
            buildRackModelIndex(
                models,

                racks,

                locations,

                inventories
            ),

        [
            models,

            racks,

            locations,

            inventories,
        ]
    );

    const modelLookup = useMemo(
        () =>
            new Map(
                modelOptions.map(
                    (model) =>
                        [model.code, model] as const
                )
            ),

        [modelOptions]
    );


    /* =====================================================
       16. GLOBAL MODEL STATISTICS
       ===================================================== */

    const statistics = useMemo(() => {

        const result = {
            total: modelOptions.length,

            configured: 0,

            unused: 0,

            requiresReview: 0,
        };

        for (const model of modelOptions) {

            if (model.totalRacks > 0) {

                result.configured++;

            } else {

                result.unused++;
            }

            if (model.status === "attention") {

                result.requiresReview++;
            }
        }

        return result;

    }, [modelOptions]);

    const safeResultLimit =
        getSafeResultLimit(resultLimit);


    /* =====================================================
       17. REACT HOOK FORM INTEGRATION
       ===================================================== */

    return (
        <Controller
            name="shelfModels"

            control={control}

            render={({
                field,

                fieldState: { error },
            }) => {

                const selectedCodes =
                    uniqueModels(
                        Array.isArray(field.value)
                            ? field.value
                            : []
                    );

                const selectedModels =
                    selectedCodes.map(
                        (code) =>
                            modelLookup.get(code) ??
                            createEmptyModel(
                                code,
                                true
                            )
                    );

                const missingModels =
                    selectedModels.filter(
                        (model) => model.missing
                    );

                const availableOptions = [
                    ...modelOptions,

                    ...missingModels,
                ];

                const selectedKnownCount =
                    selectedModels.filter(
                        (model) => !model.missing
                    ).length;

                const allKnownSelected =
                    modelOptions.length > 0 &&
                    selectedKnownCount ===
                        modelOptions.length;

                const isDisabled =
                    disabled ||
                    Boolean(field.disabled);

                const currentRackExcluded =
                    Boolean(currentRackModel) &&
                    !selectedModels.some(
                        (model) =>
                            !model.missing &&
                            model.code === currentRackModel
                    );


                /* =========================================
                   18. SELECTION MANAGEMENT
                   ========================================= */

                function updateSelection(
                    nextCodes: string[]
                ): void {

                    if (isDisabled) {
                        return;
                    }

                    field.onChange(
                        uniqueModels(nextCodes)
                    );
                }

                function selectAllModels(): void {

                    if (isDisabled) {
                        return;
                    }

                    updateSelection([
                        ...selectedCodes,

                        ...modelOptions.map(
                            (model) => model.code
                        ),
                    ]);
                }

                function clearAllModels(): void {

                    if (isDisabled) {
                        return;
                    }

                    updateSelection([]);
                }


                /* =========================================
                   19. FIELD VALIDATION DISPLAY
                   ========================================= */

                const currentHelperText =
                    error?.message ??
                    (
                        currentRackExcluded

                            ? "The current rack model is not included in the compatible model selection."

                            : missingModels.length > 0

                                ? "Some selected rack models are missing from the current master data."

                                : helperText
                    ) ??
                    (
                        required

                            ? "Select at least one compatible rack model."

                            : "Select the rack models permitted at this storage location."
                    );


                /* =========================================
                   20. MAIN COMPONENT
                   ========================================= */

                return (
                    <Stack spacing={1}>

                        {/* =============================
                           21. BULK SELECTION CONTROLS
                           ============================= */}

                        {showBulkActions &&
                            !compact && (

                                <Stack
                                    direction="row"

                                    alignItems="center"

                                    justifyContent="space-between"

                                    flexWrap="wrap"

                                    gap={0.75}
                                >
                                    <Typography
                                        variant="caption"

                                        fontWeight={700}

                                        color="text.secondary"
                                    >
                                        {selectedCodes.length}
                                        {" "}selected
                                    </Typography>

                                    <Stack
                                        direction="row"

                                        flexWrap="wrap"

                                        spacing={0.5}
                                    >
                                        <Button
                                            type="button"

                                            size="small"

                                            variant="text"

                                            startIcon={
                                                <SelectAllRounded />
                                            }

                                            disabled={
                                                isDisabled ||
                                                allKnownSelected ||
                                                modelOptions.length === 0
                                            }

                                            onClick={
                                                selectAllModels
                                            }

                                            sx={{
                                                textTransform: "none",

                                                fontSize: 11,

                                                fontWeight: 700,
                                            }}
                                        >
                                            Select all
                                        </Button>

                                        <Button
                                            type="button"

                                            size="small"

                                            color="inherit"

                                            variant="text"

                                            startIcon={
                                                <ClearAllRounded />
                                            }

                                            disabled={
                                                isDisabled ||
                                                selectedCodes.length === 0
                                            }

                                            onClick={
                                                clearAllModels
                                            }

                                            sx={{
                                                textTransform: "none",

                                                fontSize: 11,

                                                fontWeight: 700,
                                            }}
                                        >
                                            Clear all
                                        </Button>
                                    </Stack>
                                </Stack>
                            )}


                        {/* =============================
                           22. MULTIPLE AUTOCOMPLETE
                           ============================= */}

                        <Autocomplete<
                            RackModelOption,
                            true,
                            false,
                            false
                        >
                            multiple

                            fullWidth

                            size="small"

                            disabled={isDisabled}

                            disableCloseOnSelect

                            openOnFocus

                            autoHighlight

                            forcePopupIcon

                            value={selectedModels}

                            options={availableOptions}

                            limitTags={
                                compact ? 2 : 4
                            }

                            getLimitTagsText={
                                (more) =>
                                    `+${more} more`
                            }

                            getOptionKey={
                                (option) => option.code
                            }

                            getOptionLabel={
                                (option) => option.code
                            }

                            isOptionEqualToValue={
                                (option, selected) =>
                                    option.code ===
                                    selected.code
                            }

                            getOptionDisabled={
                                (option) =>
                                    option.missing
                            }


                            /* =========================
                               23. INTELLIGENT SEARCH
                               ========================= */

                            filterOptions={(
                                options,

                                state
                            ) =>
                                searchModels(
                                    options,

                                    state.inputValue,

                                    safeResultLimit
                                )
                            }


                            /* =========================
                               24. FORM SYNCHRONIZATION
                               ========================= */

                            onChange={(_, nextOptions) => {

                                updateSelection(
                                    nextOptions.map(
                                        (option) =>
                                            option.code
                                    )
                                );
                            }}

                            onBlur={field.onBlur}

                            clearText="Clear rack models"

                            closeText="Close rack models"

                            openText="Show rack models"

                            noOptionsText={
                                <EmptyModelState
                                    hasModels={
                                        modelOptions.length > 0
                                    }
                                />
                            }


                            /* =========================
                               25. DROPDOWN OPTIONS
                               ========================= */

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
                                        <RackModelOptionContent
                                            option={option}

                                            selected={
                                                state.selected
                                            }

                                            query={
                                                state.inputValue
                                            }

                                            showDetails={
                                                showOptionDetails &&
                                                !compact
                                            }
                                        />
                                    </li>
                                );
                            }}


                            /* =========================
                               26. SELECTED MODEL CHIPS
                               ========================= */

                            renderTags={(
                                selected,

                                getTagProps
                            ) =>
                                selected.map(
                                    (option, index) => {

                                        const {
                                            key,

                                            ...tagProps
                                        } = getTagProps({
                                            index,
                                        });

                                        return (
                                            <Chip
                                                key={key}

                                                {...tagProps}

                                                size="small"

                                                label={
                                                    option.code
                                                }

                                                color={
                                                    option.missing

                                                        ? "warning"

                                                        : "primary"
                                                }

                                                variant={
                                                    option.missing

                                                        ? "outlined"

                                                        : "filled"
                                                }

                                                icon={
                                                    option.missing

                                                        ? (
                                                            <WarningAmberRounded
                                                                fontSize="small"
                                                            />
                                                        )

                                                        : (
                                                            <WarehouseRounded
                                                                fontSize="small"
                                                            />
                                                        )
                                                }

                                                sx={{
                                                    fontWeight: 700,

                                                    borderRadius: 1.25,

                                                    maxWidth: "100%",
                                                }}
                                            />
                                        );
                                    }
                                )
                            }


                            /* =========================
                               27. INPUT FIELD
                               ========================= */

                            renderInput={(params) => (
                                <TextField
                                    {...params}

                                    label={label}

                                    placeholder={
                                        selectedCodes.length === 0

                                            ? placeholder

                                            : "Add rack model"
                                    }

                                    required={
                                        required &&
                                        selectedCodes.length === 0
                                    }

                                    variant="outlined"

                                    error={
                                        Boolean(error) ||
                                        currentRackExcluded
                                    }

                                    helperText={
                                        currentHelperText
                                    }

                                    inputRef={field.ref}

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


                            /* =========================
                               28. THEME AND STYLING
                               ========================= */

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

                                        borderColor: "divider",

                                        bgcolor: "background.paper",

                                        overflow: "hidden",
                                    },
                                },

                                listbox: {
                                    sx: {
                                        maxHeight: 440,

                                        p: 0.75,

                                        "& .MuiAutocomplete-option": {
                                            minHeight:
                                                compact
                                                    ? 44
                                                    : 64,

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


                        {/* =============================
                           29. EMPTY REQUIRED SELECTION
                           ============================= */}

                        {required &&
                            selectedCodes.length === 0 &&
                            !compact &&
                            !error && (

                                <Alert
                                    severity="info"

                                    icon={<InfoOutlined />}
                                >
                                    Select the rack models
                                    that this storage location
                                    is configured to support.
                                </Alert>
                            )}


                        {/* =============================
                           30. COMPACT MODE WARNINGS
                           ============================= */}

                        {(
                            compact ||
                            !showSummary
                        ) &&
                            currentRackExcluded && (

                                <Alert severity="error">

                                    The current rack model,
                                    {" "}{currentRackModel},
                                    is not included in the
                                    known compatible models.

                                </Alert>
                            )}

                        {(
                            compact ||
                            !showSummary
                        ) &&
                            missingModels.length > 0 && (

                                <Alert severity="warning">

                                    {missingModels.length}
                                    {" "}selected rack model
                                    records are missing
                                    from the master data.

                                </Alert>
                            )}


                        {/* =============================
                           31. COMPATIBILITY SUMMARY
                           ============================= */}

                        {showSummary &&
                            !compact &&
                            (
                                selectedModels.length > 0 ||
                                currentRackExcluded
                            ) && (

                                <CompatibilitySummary
                                    selectedModels={
                                        selectedModels
                                    }

                                    totalModels={
                                        modelOptions.length
                                    }

                                    locations={locations}

                                    currentRackModel={
                                        currentRackModel
                                    }
                                />
                            )}


                        {/* =============================
                           32. MASTER-DATA STATISTICS
                           ============================= */}

                        {showStatistics &&
                            !compact && (

                                <Stack
                                    direction="row"

                                    alignItems="center"

                                    flexWrap="wrap"

                                    gap={1}

                                    sx={{
                                        px: 0.25,
                                    }}
                                >
                                    <Stack
                                        direction="row"

                                        alignItems="center"

                                        spacing={0.5}
                                    >
                                        <WarehouseRounded
                                            sx={{
                                                fontSize: 15,

                                                color: "text.secondary",
                                            }}
                                        />

                                        <Typography
                                            variant="caption"

                                            color="text.secondary"
                                        >
                                            {formatNumber(
                                                statistics.total
                                            )}

                                            {" models"}
                                        </Typography>
                                    </Stack>

                                    <Typography
                                        variant="caption"

                                        color="success.main"

                                        fontWeight={700}
                                    >
                                        {statistics.configured}
                                        {" "}with rack records
                                    </Typography>

                                    <Typography
                                        variant="caption"

                                        color="text.secondary"
                                    >
                                        {statistics.unused}
                                        {" "}without rack records
                                    </Typography>

                                    {statistics.requiresReview > 0 && (
                                        <Typography
                                            variant="caption"

                                            color="warning.main"

                                            fontWeight={700}
                                        >
                                            {statistics.requiresReview}
                                            {" "}require review
                                        </Typography>
                                    )}

                                    {availableOptions.length >
                                        safeResultLimit && (

                                            <Typography
                                                variant="caption"

                                                color="text.secondary"
                                            >
                                                Up to {safeResultLimit}
                                                {" "}search results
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