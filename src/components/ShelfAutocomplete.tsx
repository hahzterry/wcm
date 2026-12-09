import {
    Alert,
    Autocomplete,
    Box,
    Chip,
    Divider,
    Stack,
    TextField,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import {
    WarehouseRounded,
    LocationOnRounded,
    LocationOffRounded,
    Inventory2Rounded,
    LocalShippingRounded,
    CheckCircleOutlineRounded,
    WarningAmberRounded,
    BlockRounded,
    SearchRounded,
    CategoryRounded,
    QrCode2Rounded,
} from "@mui/icons-material";

import { useMemo } from "react";

import {
    Controller,
    useFormContext,
} from "react-hook-form";

import { useAtomValue } from "jotai";

import {
    shelvesAtom,
    inventoriesAtom,
    transportTasksAtom,
} from "../store";

import type {
    ShelfMapElementModel,
} from "../types/shelf";

import {
    transportTaskStatuses,
} from "../types/enums";

import {
    textFieldSlotProps,
} from "./props";


/* =========================================================
   WCM INTELLIGENCE
   SMART WAREHOUSE RACK AUTOCOMPLETE

   Operational rack search and selection.

   Features:
   - Rack identification
   - Inventory intelligence
   - Location assignment visibility
   - Transport task awareness
   - Operational restrictions
   - Intelligent search ranking
   - React Hook Form integration
   ========================================================= */


/* =========================================================
   1. CONFIGURATION
   ========================================================= */

const DEFAULT_RESULT_LIMIT = 50;

const ACTIVE_TASK_STATUSES = new Set<number>([
    transportTaskStatuses.pending,
    transportTaskStatuses.executing,
    transportTaskStatuses.renewable,
    transportTaskStatuses.exceptional,
]);

const rackCollator = new Intl.Collator("en-US", {
    numeric: true,
    sensitivity: "base",
});

const quantityFormatter = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 3,
});


/* =========================================================
   2. COMPONENT TYPES
   ========================================================= */

interface ShelfAutocompleteProps {
    label?: string;
    required: boolean;
    disabled?: boolean;

    placeholder?: string;
    helperText?: string;

    resultLimit?: number;

    enabledOnly?: boolean;
    unassignedOnly?: boolean;
    inventoryOnly?: boolean;

    preventActiveTaskSelection?: boolean;
    preventDisabledSelection?: boolean;

    showSelectedDetails?: boolean;
    showRackCount?: boolean;
}

interface ShelfFormValues {
    shelfCode: string;
}

type RackStatus =
    | "assigned"
    | "unassigned"
    | "reserved"
    | "in-transit"
    | "exception"
    | "disabled"
    | "unknown";

interface InventoryRecord {
    code: string;
    shelfCode?: string | null;
    materialCode?: string | null;
    supplierCode?: string | null;
    qty: number;
}

interface TransportRecord {
    code: string;
    shelfCode?: string | null;
    status: number;
    startLocationCode?: string | null;
    endLocationCode?: string | null;
}

interface RackOption {
    code: string;
    model: string;
    enabled: boolean;

    locationCode: string | null;

    inventoryRecords: number;
    totalQuantity: number;
    invalidQuantityRecords: number;

    materialCodes: string[];
    inventoryCodes: string[];
    supplierCodes: string[];

    activeTasks: number;
    pendingTasks: number;
    executingTasks: number;
    renewableTasks: number;
    exceptionalTasks: number;

    sourceLocations: string[];
    destinationLocations: string[];

    status: RackStatus;
    missing: boolean;

    searchableText: string;
}

interface RankedRack {
    option: RackOption;
    score: number;
}


/* =========================================================
   3. OPERATIONAL STATUS CONFIGURATION
   ========================================================= */

const STATUS_CONFIG = {
    assigned: {
        label: "Assigned",
        color: "#2563EB",
        background: "#DBEAFE",
        darkColor: "#60A5FA",
        darkBackground: "#1E3A5F",
        description:
            "This rack is assigned to a warehouse storage location.",
    },

    unassigned: {
        label: "Unassigned",
        color: "#D97706",
        background: "#FEF3C7",
        darkColor: "#FBBF24",
        darkBackground: "#78350F",
        description:
            "This rack does not have an assigned storage location.",
    },

    reserved: {
        label: "Movement Pending",
        color: "#D97706",
        background: "#FEF3C7",
        darkColor: "#FBBF24",
        darkBackground: "#78350F",
        description:
            "A pending transport task is associated with this rack.",
    },

    "in-transit": {
        label: "In Transit",
        color: "#7C3AED",
        background: "#EDE9FE",
        darkColor: "#C4B5FD",
        darkBackground: "#4C1D95",
        description:
            "An executing or renewable transport task is associated with this rack.",
    },

    exception: {
        label: "Exception",
        color: "#DC2626",
        background: "#FEE2E2",
        darkColor: "#F87171",
        darkBackground: "#7F1D1D",
        description:
            "This rack has a transport exception requiring attention.",
    },

    disabled: {
        label: "Disabled",
        color: "#64748B",
        background: "#E2E8F0",
        darkColor: "#94A3B8",
        darkBackground: "#334155",
        description:
            "This rack is disabled for normal warehouse operations.",
    },

    unknown: {
        label: "Missing Record",
        color: "#D97706",
        background: "#FEF3C7",
        darkColor: "#FBBF24",
        darkBackground: "#78350F",
        description:
            "The selected rack code is missing from the current rack master data.",
    },
};


/* =========================================================
   4. GENERAL UTILITIES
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

function getSafeResultLimit(value: number): number {
    if (!Number.isFinite(value)) {
        return DEFAULT_RESULT_LIMIT;
    }

    return Math.max(
        1,
        Math.min(200, Math.floor(value))
    );
}

function formatQuantity(value: number): string {
    return Number.isFinite(value)
        ? quantityFormatter.format(value)
        : "—";
}

function uniqueCodes(
    values: Array<string | null | undefined>
): string[] {
    return Array.from(
        new Set(
            values.filter(
                (value): value is string =>
                    typeof value === "string" &&
                    value.trim().length > 0
            )
        )
    ).sort(rackCollator.compare);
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
   5. RACK STATUS DETECTION
   ========================================================= */

function getRackStatus(
    rack: ShelfMapElementModel,
    tasks: TransportRecord[]
): RackStatus {
    if (!rack.enabled) {
        return "disabled";
    }

    if (
        tasks.some(
            (task) =>
                task.status ===
                transportTaskStatuses.exceptional
        )
    ) {
        return "exception";
    }

    if (
        tasks.some(
            (task) =>
                task.status ===
                    transportTaskStatuses.executing ||
                task.status ===
                    transportTaskStatuses.renewable
        )
    ) {
        return "in-transit";
    }

    if (
        tasks.some(
            (task) =>
                task.status ===
                transportTaskStatuses.pending
        )
    ) {
        return "reserved";
    }

    return rack.locationCode
        ? "assigned"
        : "unassigned";
}


/* =========================================================
   6. BUILD RACK SEARCH INDEX

   Index inventory and transport records once instead
   of repeatedly filtering them for every rack.
   ========================================================= */

function buildRackIndex(
    racks: ShelfMapElementModel[],
    inventories: InventoryRecord[],
    transportTasks: TransportRecord[]
): RackOption[] {
    const inventoryIndex =
        new Map<string, InventoryRecord[]>();

    const taskIndex =
        new Map<string, TransportRecord[]>();

    for (const inventory of inventories) {
        appendToIndex(
            inventoryIndex,
            inventory.shelfCode,
            inventory
        );
    }

    for (const task of transportTasks) {
        if (!ACTIVE_TASK_STATUSES.has(task.status)) {
            continue;
        }

        appendToIndex(
            taskIndex,
            task.shelfCode,
            task
        );
    }

    const uniqueRacks = new Map<string, RackOption>();

    for (const rack of racks) {
        if (!rack.code?.trim()) {
            continue;
        }

        if (uniqueRacks.has(rack.code)) {
            continue;
        }

        const rackInventories =
            inventoryIndex.get(rack.code) ?? [];

        const rackTasks =
            taskIndex.get(rack.code) ?? [];

        let totalQuantity = 0;
        let invalidQuantityRecords = 0;

        for (const inventory of rackInventories) {
            if (
                Number.isFinite(inventory.qty) &&
                inventory.qty >= 0
            ) {
                totalQuantity += inventory.qty;
            } else {
                invalidQuantityRecords++;
            }
        }

        const materialCodes = uniqueCodes(
            rackInventories.map(
                (inventory) => inventory.materialCode
            )
        );

        const inventoryCodes = uniqueCodes(
            rackInventories.map(
                (inventory) => inventory.code
            )
        );

        const supplierCodes = uniqueCodes(
            rackInventories.map(
                (inventory) => inventory.supplierCode
            )
        );

        const pendingTasks = rackTasks.filter(
            (task) =>
                task.status ===
                transportTaskStatuses.pending
        ).length;

        const executingTasks = rackTasks.filter(
            (task) =>
                task.status ===
                transportTaskStatuses.executing
        ).length;

        const renewableTasks = rackTasks.filter(
            (task) =>
                task.status ===
                transportTaskStatuses.renewable
        ).length;

        const exceptionalTasks = rackTasks.filter(
            (task) =>
                task.status ===
                transportTaskStatuses.exceptional
        ).length;

        const sourceLocations = uniqueCodes(
            rackTasks.map(
                (task) => task.startLocationCode
            )
        );

        const destinationLocations = uniqueCodes(
            rackTasks.map(
                (task) => task.endLocationCode
            )
        );

        const status = getRackStatus(
            rack,
            rackTasks
        );

        const searchableText = normalizeSearch(
            [
                rack.code,
                rack.model,
                rack.locationCode ?? "",
                rack.enabled ? "enabled" : "disabled",
                STATUS_CONFIG[status].label,
                ...materialCodes,
                ...inventoryCodes,
                ...supplierCodes,
                ...sourceLocations,
                ...destinationLocations,
            ].join(" ")
        );

        uniqueRacks.set(rack.code, {
            code: rack.code,
            model: rack.model ?? "",
            enabled: rack.enabled,

            locationCode:
                rack.locationCode || null,

            inventoryRecords:
                rackInventories.length,

            totalQuantity,
            invalidQuantityRecords,

            materialCodes,
            inventoryCodes,
            supplierCodes,

            activeTasks: rackTasks.length,
            pendingTasks,
            executingTasks,
            renewableTasks,
            exceptionalTasks,

            sourceLocations,
            destinationLocations,

            status,
            missing: false,
            searchableText,
        });
    }

    return Array.from(uniqueRacks.values()).sort(
        (first, second) =>
            rackCollator.compare(
                first.code,
                second.code
            )
    );
}


/* =========================================================
   7. MISSING RACK RECORD

   Preserve stored form values when master data is
   temporarily unavailable.
   ========================================================= */

function createMissingRackOption(
    code: string
): RackOption {
    return {
        code,
        model: "",
        enabled: false,

        locationCode: null,

        inventoryRecords: 0,
        totalQuantity: 0,
        invalidQuantityRecords: 0,

        materialCodes: [],
        inventoryCodes: [],
        supplierCodes: [],

        activeTasks: 0,
        pendingTasks: 0,
        executingTasks: 0,
        renewableTasks: 0,
        exceptionalTasks: 0,

        sourceLocations: [],
        destinationLocations: [],

        status: "unknown",
        missing: true,

        searchableText: normalizeSearch(code),
    };
}


/* =========================================================
   8. INTELLIGENT SEARCH RANKING
   ========================================================= */

function getSearchScore(
    option: RackOption,
    query: string
): number {
    if (!query) {
        return 0;
    }

    const code = normalizeSearch(option.code);

    const model = normalizeSearch(option.model);

    const location = normalizeSearch(
        option.locationCode
    );

    const materials =
        option.materialCodes.map(normalizeSearch);

    const inventories =
        option.inventoryCodes.map(normalizeSearch);

    const suppliers =
        option.supplierCodes.map(normalizeSearch);

    // Exact rack code.
    if (code === query) {
        return 0;
    }

    // Exact storage location.
    if (location === query) {
        return 1;
    }

    // Exact inventory label.
    if (inventories.includes(query)) {
        return 2;
    }

    // Exact material code.
    if (materials.includes(query)) {
        return 3;
    }

    // Exact supplier code.
    if (suppliers.includes(query)) {
        return 4;
    }

    // Exact rack model.
    if (model === query) {
        return 5;
    }

    // Rack code prefix.
    if (code.startsWith(query)) {
        return 6;
    }

    // Partial rack code.
    if (code.includes(query)) {
        return 7;
    }

    // Location prefix.
    if (location.startsWith(query)) {
        return 8;
    }

    // Rack model match.
    if (model.includes(query)) {
        return 9;
    }

    // Other indexed operational information.
    if (option.searchableText.includes(query)) {
        return 10;
    }

    // Multiple search terms.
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
        return 11;
    }

    return Number.POSITIVE_INFINITY;
}


/* =========================================================
   9. RACK SEARCH ENGINE
   ========================================================= */

function searchRacks(
    options: RackOption[],
    inputValue: string,
    resultLimit: number
): RackOption[] {
    const query = normalizeSearch(inputValue);

    const limit = getSafeResultLimit(resultLimit);

    if (!query) {
        return options.slice(0, limit);
    }

    const results: RankedRack[] = [];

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

    results.sort((first, second) => {
        if (first.score !== second.score) {
            return first.score - second.score;
        }

        return rackCollator.compare(
            first.option.code,
            second.option.code
        );
    });

    return results
        .slice(0, limit)
        .map((result) => result.option);
}


/* =========================================================
   10. OPERATIONAL STATUS ICON
   ========================================================= */

function RackStatusIcon({
    status,
}: {
    status: RackStatus;
}) {
    switch (status) {
        case "assigned":
            return (
                <WarehouseRounded fontSize="small" />
            );

        case "unassigned":
            return (
                <LocationOffRounded fontSize="small" />
            );

        case "reserved":
        case "in-transit":
            return (
                <LocalShippingRounded fontSize="small" />
            );

        case "exception":
        case "unknown":
            return (
                <WarningAmberRounded fontSize="small" />
            );

        case "disabled":
            return (
                <BlockRounded fontSize="small" />
            );

        default:
            return (
                <WarehouseRounded fontSize="small" />
            );
    }
}


/* =========================================================
   11. STATUS CHIP
   ========================================================= */

function RackStatusChip({
    status,
}: {
    status: RackStatus;
}) {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const config = STATUS_CONFIG[status];

    return (
        <Chip
            size="small"
            label={config.label}
            sx={{
                height: 24,

                color: darkMode
                    ? config.darkColor
                    : config.color,

                bgcolor: darkMode
                    ? config.darkBackground
                    : config.background,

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
   12. SEARCH MATCH HIGHLIGHTING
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
        .indexOf(cleanQuery.toLowerCase());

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
   13. RACK DROPDOWN OPTION
   ========================================================= */

function RackOptionContent({
    option,
    query,
    selected,
}: {
    option: RackOption;
    query: string;
    selected: boolean;
}) {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const config = STATUS_CONFIG[option.status];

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
            {/* Rack status icon */}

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
                <RackStatusIcon
                    status={option.status}
                />
            </Box>

            <Box
                sx={{
                    flex: 1,
                    minWidth: 0,
                }}
            >
                <Stack spacing={0.6}>

                    {/* Rack code and status */}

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

                        <RackStatusChip
                            status={option.status}
                        />
                    </Stack>

                    {/* Missing master data */}

                    {option.missing ? (
                        <Typography
                            variant="caption"
                            color="warning.main"
                        >
                            Rack master-data record unavailable
                        </Typography>
                    ) : (
                        <>
                            {/* Rack model */}

                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={0.5}
                            >
                                <CategoryRounded
                                    sx={{
                                        fontSize: 15,
                                        color: "text.secondary",
                                    }}
                                />

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Model:{" "}

                                    <HighlightedText
                                        text={
                                            option.model ||
                                            "Not configured"
                                        }
                                        query={query}
                                    />
                                </Typography>
                            </Stack>

                            {/* Assigned storage location */}

                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={0.5}
                            >
                                {option.locationCode ? (
                                    <LocationOnRounded
                                        sx={{
                                            fontSize: 15,
                                            color: "primary.main",
                                        }}
                                    />
                                ) : (
                                    <LocationOffRounded
                                        sx={{
                                            fontSize: 15,
                                            color: "warning.main",
                                        }}
                                    />
                                )}

                                <Typography
                                    variant="caption"
                                    fontWeight={600}
                                    color={
                                        option.locationCode
                                            ? "text.primary"
                                            : "warning.main"
                                    }
                                >
                                    <HighlightedText
                                        text={
                                            option.locationCode ||
                                            "No assigned location"
                                        }
                                        query={query}
                                    />
                                </Typography>
                            </Stack>

                            {/* Inventory summary */}

                            <Stack
                                direction="row"
                                alignItems="center"
                                flexWrap="wrap"
                                gap={0.75}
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
                                    {
                                        option.inventoryRecords
                                            .toLocaleString("en-US")
                                    }
                                    {" "}records
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    ·
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {
                                        option.materialCodes.length
                                    }
                                    {" "}materials
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    ·
                                </Typography>

                                <Typography
                                    variant="caption"
                                    fontWeight={700}
                                >
                                    {
                                        formatQuantity(
                                            option.totalQuantity
                                        )
                                    }
                                    {" "}qty
                                </Typography>
                            </Stack>

                            {/* Material identification */}

                            {option.materialCodes.length > 0 && (
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{
                                        overflowWrap: "anywhere",
                                    }}
                                >
                                    Materials:{" "}

                                    <HighlightedText
                                        text={
                                            option.materialCodes
                                                .slice(0, 3)
                                                .join(", ")
                                        }
                                        query={query}
                                    />

                                    {option.materialCodes.length > 3
                                        ? ` +${option.materialCodes.length - 3}`
                                        : ""}
                                </Typography>
                            )}

                            {/* Transport task indicators */}

                            {option.activeTasks > 0 && (
                                <Stack
                                    direction="row"
                                    flexWrap="wrap"
                                    gap={0.5}
                                >
                                    {option.pendingTasks > 0 && (
                                        <Chip
                                            size="small"
                                            variant="outlined"
                                            color="warning"
                                            label={
                                                `${option.pendingTasks} pending`
                                            }
                                            sx={{
                                                height: 22,
                                                fontSize: 10,
                                            }}
                                        />
                                    )}

                                    {option.executingTasks > 0 && (
                                        <Chip
                                            size="small"
                                            variant="outlined"
                                            color="secondary"
                                            label={
                                                `${option.executingTasks} executing`
                                            }
                                            sx={{
                                                height: 22,
                                                fontSize: 10,
                                            }}
                                        />
                                    )}

                                    {option.renewableTasks > 0 && (
                                        <Chip
                                            size="small"
                                            variant="outlined"
                                            color="warning"
                                            label={
                                                `${option.renewableTasks} ready to continue`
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
                                            variant="outlined"
                                            color="error"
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

                            {/* Destination visibility */}

                            {option.destinationLocations.length > 0 && (
                                <Typography
                                    variant="caption"
                                    color="secondary.main"
                                    fontWeight={600}
                                >
                                    Destination:{" "}

                                    {
                                        option.destinationLocations
                                            .slice(0, 2)
                                            .join(", ")
                                    }

                                    {option.destinationLocations.length > 2
                                        ? ` +${option.destinationLocations.length - 2}`
                                        : ""}
                                </Typography>
                            )}

                            {/* Inventory data warning */}

                            {option.invalidQuantityRecords > 0 && (
                                <Typography
                                    variant="caption"
                                    color="warning.main"
                                >
                                    {
                                        option.invalidQuantityRecords
                                    }
                                    {" "}invalid quantity records
                                </Typography>
                            )}
                        </>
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
   14. SELECTED RACK METRIC
   ========================================================= */

function RackMetric({
    label,
    value,
}: {
    label: string;
    value: string | number;
}) {
    return (
        <Box
            sx={{
                p: 1,
                minWidth: 0,
                borderRadius: 1.5,
                bgcolor: "background.paper",
                border: "1px solid",
                borderColor: "divider",
            }}
        >
            <Typography
                variant="caption"
                color="text.secondary"
            >
                {label}
            </Typography>

            <Typography
                variant="body2"
                fontWeight={800}
                sx={{
                    mt: 0.25,
                    overflowWrap: "anywhere",
                    fontVariantNumeric: "tabular-nums",
                }}
            >
                {value}
            </Typography>
        </Box>
    );
}


/* =========================================================
   15. SELECTED RACK SUMMARY
   ========================================================= */

function SelectedRackSummary({
    option,
}: {
    option: RackOption;
}) {
    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const config = STATUS_CONFIG[option.status];

    const color = darkMode
        ? config.darkColor
        : config.color;

    if (option.missing) {
        return (
            <Alert severity="warning">
                <Typography
                    variant="body2"
                    fontWeight={700}
                >
                    Rack record unavailable
                </Typography>

                <Typography variant="caption">
                    The stored rack code {option.code} has
                    been preserved. Verify the rack master
                    data before saving.
                </Typography>
            </Alert>
        );
    }

    return (
        <Box
            sx={{
                p: 1.5,
                borderRadius: 2,
                border: "1px solid",

                borderColor: alpha(color, 0.3),

                bgcolor: alpha(color, 0.045),
            }}
        >
            <Stack spacing={1.25}>

                {/* Selected rack heading */}

                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                >
                    <Box
                        sx={{
                            width: 38,
                            height: 38,
                            display: "grid",
                            placeItems: "center",
                            borderRadius: 1.5,
                            color,
                            bgcolor: alpha(color, 0.12),
                            flexShrink: 0,
                        }}
                    >
                        <WarehouseRounded />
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
                            sx={{ color }}
                        >
                            Selected warehouse rack
                        </Typography>

                        <Typography
                            variant="subtitle2"
                            fontWeight={800}
                            sx={{
                                overflowWrap: "anywhere",
                            }}
                        >
                            {option.code}
                        </Typography>
                    </Box>

                    <RackStatusChip
                        status={option.status}
                    />
                </Stack>

                <Divider />

                {/* Rack identification */}

                <Stack spacing={0.75}>
                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={0.75}
                    >
                        <QrCode2Rounded
                            fontSize="small"
                            color="action"
                        />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Rack model
                        </Typography>

                        <Box sx={{ flex: 1 }} />

                        <Typography
                            variant="body2"
                            fontWeight={700}
                        >
                            {option.model || "Not configured"}
                        </Typography>
                    </Stack>

                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={0.75}
                    >
                        <LocationOnRounded
                            fontSize="small"
                            color="action"
                        />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Storage location
                        </Typography>

                        <Box sx={{ flex: 1 }} />

                        <Typography
                            variant="body2"
                            fontWeight={700}
                            color={
                                option.locationCode
                                    ? "primary.main"
                                    : "warning.main"
                            }
                        >
                            {
                                option.locationCode ||
                                "Unassigned"
                            }
                        </Typography>
                    </Stack>

                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={0.75}
                    >
                        <CheckCircleOutlineRounded
                            fontSize="small"
                            color="action"
                        />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Operational status
                        </Typography>

                        <Box sx={{ flex: 1 }} />

                        <Typography
                            variant="body2"
                            fontWeight={700}
                            color={
                                option.enabled
                                    ? "success.main"
                                    : "error.main"
                            }
                        >
                            {
                                option.enabled
                                    ? "Enabled"
                                    : "Disabled"
                            }
                        </Typography>
                    </Stack>
                </Stack>

                {/* Inventory metrics */}

                <Box
                    sx={{
                        display: "grid",

                        gridTemplateColumns: {
                            xs: "repeat(2, minmax(0, 1fr))",
                            sm: "repeat(4, minmax(0, 1fr))",
                        },

                        gap: 0.75,
                    }}
                >
                    <RackMetric
                        label="Records"
                        value={
                            option.inventoryRecords
                                .toLocaleString("en-US")
                        }
                    />

                    <RackMetric
                        label="Materials"
                        value={
                            option.materialCodes.length
                                .toLocaleString("en-US")
                        }
                    />

                    <RackMetric
                        label="Quantity"
                        value={
                            formatQuantity(
                                option.totalQuantity
                            )
                        }
                    />

                    <RackMetric
                        label="Active tasks"
                        value={option.activeTasks}
                    />
                </Box>

                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    Quantity is the sum of recorded inventory
                    quantities. Units of measure may differ.
                </Typography>

                {/* Material preview */}

                {option.materialCodes.length > 0 && (
                    <Box>
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            fontWeight={700}
                        >
                            Stored materials
                        </Typography>

                        <Stack
                            direction="row"
                            flexWrap="wrap"
                            gap={0.5}
                            sx={{ mt: 0.75 }}
                        >
                            {option.materialCodes
                                .slice(0, 6)
                                .map((materialCode) => (
                                    <Chip
                                        key={materialCode}
                                        size="small"
                                        variant="outlined"
                                        label={materialCode}
                                        sx={{
                                            height: 24,
                                            fontSize: 11,
                                        }}
                                    />
                                ))}

                            {option.materialCodes.length > 6 && (
                                <Chip
                                    size="small"
                                    label={
                                        `+${option.materialCodes.length - 6} more`
                                    }
                                />
                            )}
                        </Stack>
                    </Box>
                )}

                {/* Transport task warning */}

                {option.activeTasks > 0 && (
                    <Alert
                        severity={
                            option.exceptionalTasks > 0
                                ? "error"
                                : "info"
                        }
                    >
                        <Typography
                            variant="body2"
                            fontWeight={700}
                        >
                            Active transport activity
                        </Typography>

                        <Typography variant="caption">
                            This rack has {option.activeTasks}
                            {" "}active transport{" "}
                            {
                                option.activeTasks === 1
                                    ? "task"
                                    : "tasks"
                            }.
                            Verify movement restrictions before
                            changing its assignment.
                        </Typography>

                        {option.destinationLocations.length > 0 && (
                            <Typography
                                variant="caption"
                                sx={{
                                    display: "block",
                                    mt: 0.5,
                                    fontWeight: 700,
                                }}
                            >
                                Destination:{" "}

                                {
                                    option.destinationLocations
                                        .join(", ")
                                }
                            </Typography>
                        )}
                    </Alert>
                )}

                {/* Unassigned inventory warning */}

                {!option.locationCode &&
                    option.inventoryRecords > 0 && (
                        <Alert severity="warning">
                            This rack contains inventory but
                            does not have an assigned storage
                            location.
                        </Alert>
                    )}

                {/* Invalid inventory quantity warning */}

                {option.invalidQuantityRecords > 0 && (
                    <Alert severity="warning">
                        {
                            option.invalidQuantityRecords
                        }
                        {" "}inventory records contain invalid
                        quantities and were excluded from the
                        displayed quantity total.
                    </Alert>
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
   16. EMPTY SEARCH STATE
   ========================================================= */

function EmptyRackState({
    hasRacks,
    hasFilteredRacks,
}: {
    hasRacks: boolean;
    hasFilteredRacks: boolean;
}) {
    return (
        <Stack
            alignItems="center"
            spacing={1}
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
                color="text.primary"
            >
                {!hasRacks
                    ? "No warehouse racks available"
                    : !hasFilteredRacks
                        ? "No racks meet the current filters"
                        : "No matching warehouse racks"}
            </Typography>

            <Typography
                variant="caption"
                color="text.secondary"
            >
                {!hasRacks
                    ? "Rack master data is empty or has not been loaded."
                    : !hasFilteredRacks
                        ? "Review the current rack selection restrictions."
                        : "Try another rack code, location, model or material."}
            </Typography>
        </Stack>
    );
}


/* =========================================================
   17. MAIN SHELF AUTOCOMPLETE
   ========================================================= */

export function ShelfAutocomplete({
    label = "Warehouse rack",

    required,

    disabled = false,

    placeholder =
        "Search rack, location or material",

    helperText,

    resultLimit = DEFAULT_RESULT_LIMIT,

    enabledOnly = false,

    unassignedOnly = false,

    inventoryOnly = false,

    preventActiveTaskSelection = false,

    preventDisabledSelection = false,

    showSelectedDetails = true,

    showRackCount = true,

}: ShelfAutocompleteProps) {
    const theme = useTheme();

    const { control } =
        useFormContext<ShelfFormValues>();

    const racks = useAtomValue(shelvesAtom);

    const inventories =
        useAtomValue(inventoriesAtom);

    const transportTasks =
        useAtomValue(transportTasksAtom);


    /* =====================================================
       18. MEMOIZED RACK INDEX
       ===================================================== */

    const rackIndex = useMemo(
        () =>
            buildRackIndex(
                racks,
                inventories,
                transportTasks
            ),
        [
            racks,
            inventories,
            transportTasks,
        ]
    );

    const rackLookup = useMemo(
        () =>
            new Map(
                rackIndex.map(
                    (option) =>
                        [option.code, option] as const
                )
            ),
        [rackIndex]
    );


    /* =====================================================
       19. OPTIONAL RACK FILTERING
       ===================================================== */

    const selectableRacks = useMemo(
        () =>
            rackIndex.filter((option) => {
                if (
                    enabledOnly &&
                    !option.enabled
                ) {
                    return false;
                }

                if (
                    unassignedOnly &&
                    option.locationCode
                ) {
                    return false;
                }

                if (
                    inventoryOnly &&
                    option.inventoryRecords === 0
                ) {
                    return false;
                }

                return true;
            }),
        [
            rackIndex,
            enabledOnly,
            unassignedOnly,
            inventoryOnly,
        ]
    );


    /* =====================================================
       20. RACK STATISTICS
       ===================================================== */

    const statistics = useMemo(() => {
        const counts = {
            total: rackIndex.length,

            enabled: 0,
            disabled: 0,

            assigned: 0,
            unassigned: 0,

            withInventory: 0,
            withActiveTasks: 0,

            exceptions: 0,
        };

        for (const rack of rackIndex) {
            if (rack.enabled) {
                counts.enabled++;
            } else {
                counts.disabled++;
            }

            if (rack.locationCode) {
                counts.assigned++;
            } else {
                counts.unassigned++;
            }

            if (rack.inventoryRecords > 0) {
                counts.withInventory++;
            }

            if (rack.activeTasks > 0) {
                counts.withActiveTasks++;
            }

            if (rack.exceptionalTasks > 0) {
                counts.exceptions++;
            }
        }

        return counts;
    }, [rackIndex]);

    const safeResultLimit =
        getSafeResultLimit(resultLimit);


    /* =====================================================
       21. OPERATIONAL SELECTION RESTRICTIONS
       ===================================================== */

    function isRackRestricted(
        option: RackOption
    ): boolean {
        if (option.missing) {
            return true;
        }

        if (
            enabledOnly &&
            !option.enabled
        ) {
            return true;
        }

        if (
            preventDisabledSelection &&
            !option.enabled
        ) {
            return true;
        }

        if (
            unassignedOnly &&
            option.locationCode
        ) {
            return true;
        }

        if (
            inventoryOnly &&
            option.inventoryRecords === 0
        ) {
            return true;
        }

        if (
            preventActiveTaskSelection &&
            option.activeTasks > 0
        ) {
            return true;
        }

        return false;
    }


    /* =====================================================
       22. REACT HOOK FORM CONTROLLER
       ===================================================== */

    return (
        <Controller
            name="shelfCode"
            control={control}

            render={({
                field,
                fieldState: { error },
            }) => {
                const selectedCode =
                    field.value ?? "";

                const selectedRack =
                    rackLookup.get(selectedCode) ?? null;

                const missingRack =
                    selectedCode.length > 0 &&
                    selectedRack === null;

                const fallbackRack =
                    missingRack
                        ? createMissingRackOption(
                            selectedCode
                        )
                        : null;

                const currentValue =
                    selectedRack ?? fallbackRack;

                const isDisabled =
                    disabled ||
                    Boolean(field.disabled);


                /* =========================================
                   Preserve existing selected values even
                   when filters exclude the current rack.
                   ========================================= */

                const selectedOutsideFilter =
                    currentValue !== null &&
                    !selectableRacks.some(
                        (option) =>
                            option.code === currentValue.code
                    );

                const availableOptions =
                    selectedOutsideFilter && currentValue
                        ? [
                            currentValue,
                            ...selectableRacks,
                        ]
                        : selectableRacks;

                const selectedRestricted =
                    currentValue !== null &&
                    isRackRestricted(currentValue);


                /* =========================================
                   23. HELPER TEXT
                   ========================================= */

                const currentHelperText =
                    error?.message ??
                    (
                        missingRack
                            ? "The selected rack is missing from the current warehouse data."
                            : selectedRestricted
                                ? "The selected rack does not meet the current operational restrictions."
                                : helperText
                    ) ??
                    "Search by rack code, model, location, inventory or material.";


                /* =========================================
                   24. MAIN AUTOCOMPLETE INTERFACE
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


                            /* =============================
                               25. SELECTION RESTRICTIONS
                               ============================= */

                            getOptionDisabled={
                                isRackRestricted
                            }


                            /* =============================
                               26. INTELLIGENT SEARCH
                               ============================= */

                            filterOptions={(
                                options,
                                state
                            ) =>
                                searchRacks(
                                    options,
                                    state.inputValue,
                                    safeResultLimit
                                )
                            }


                            /* =============================
                               27. FORM SYNCHRONIZATION

                               Preserve the original
                               shelfCode form contract.
                               ============================= */

                            onChange={(_, option) => {
                                if (
                                    option &&
                                    isRackRestricted(option)
                                ) {
                                    return;
                                }

                                field.onChange(
                                    option?.code ?? ""
                                );
                            }}

                            onBlur={field.onBlur}

                            clearText="Clear warehouse rack"

                            closeText="Close warehouse racks"

                            openText="Show warehouse racks"

                            noOptionsText={
                                <EmptyRackState
                                    hasRacks={
                                        rackIndex.length > 0
                                    }
                                    hasFilteredRacks={
                                        selectableRacks.length > 0
                                    }
                                />
                            }


                            /* =============================
                               28. RACK OPTION RENDERING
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
                                        <RackOptionContent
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
                               29. SEARCH INPUT
                               ============================= */

                            renderInput={(params) => (
                                <TextField
                                    {...params}

                                    label={label}

                                    placeholder={placeholder}

                                    required={required}

                                    variant="outlined"

                                    error={Boolean(error)}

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


                            /* =============================
                               30. COMPONENT STYLING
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
                                        borderColor: "divider",
                                        overflow: "hidden",
                                        bgcolor: "background.paper",
                                    },
                                },

                                listbox: {
                                    sx: {
                                        maxHeight: 420,
                                        p: 0.75,

                                        "& .MuiAutocomplete-option": {
                                            minHeight: 70,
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
                            31. SELECTED RACK RESTRICTION
                            ================================= */}

                        {selectedRestricted &&
                            !missingRack && (
                                <Alert severity="warning">
                                    The selected rack does not
                                    meet the current selection
                                    restrictions. Verify the
                                    rack before submitting.
                                </Alert>
                            )}


                        {/* =================================
                            32. SELECTED RACK DETAILS
                            ================================= */}

                        {showSelectedDetails &&
                            currentValue && (
                                <SelectedRackSummary
                                    option={currentValue}
                                />
                            )}


                        {/* =================================
                            33. RACK STATISTICS FOOTER
                            ================================= */}

                        {showRackCount && (
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                flexWrap="wrap"
                                gap={0.75}
                                sx={{ px: 0.25 }}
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
                                        {
                                            statistics.total
                                                .toLocaleString("en-US")
                                        }

                                        {
                                            statistics.total === 1
                                                ? " rack"
                                                : " racks"
                                        }
                                    </Typography>
                                </Stack>

                                <Typography
                                    variant="caption"
                                    color="success.main"
                                    fontWeight={700}
                                >
                                    {
                                        statistics.enabled
                                            .toLocaleString("en-US")
                                    }
                                    {" "}enabled
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="warning.main"
                                >
                                    {
                                        statistics.unassigned
                                            .toLocaleString("en-US")
                                    }
                                    {" "}unassigned
                                </Typography>

                                {statistics.exceptions > 0 && (
                                    <Typography
                                        variant="caption"
                                        color="error.main"
                                        fontWeight={700}
                                    >
                                        {
                                            statistics.exceptions
                                        }
                                        {" "}with exceptions
                                    </Typography>
                                )}

                                {selectableRacks.length >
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