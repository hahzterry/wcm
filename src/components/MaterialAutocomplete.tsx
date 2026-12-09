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

import Inventory2Rounded from
    "@mui/icons-material/Inventory2Rounded";

import CategoryRounded from
    "@mui/icons-material/CategoryRounded";

import WarehouseRounded from
    "@mui/icons-material/WarehouseRounded";

import LocationOnRounded from
    "@mui/icons-material/LocationOnRounded";

import BusinessRounded from
    "@mui/icons-material/BusinessRounded";

import LocalShippingRounded from
    "@mui/icons-material/LocalShippingRounded";

import WarningAmberRounded from
    "@mui/icons-material/WarningAmberRounded";

import CheckCircleOutlineRounded from
    "@mui/icons-material/CheckCircleOutlineRounded";

import SearchRounded from
    "@mui/icons-material/SearchRounded";

import { useMemo } from "react";

import {
    Controller,
    useFormContext,
} from "react-hook-form";

import { useAtomValue } from "jotai";

import {
    materialsAtom,
    inventoriesAtom,
    shelvesAtom,
    transportTasksAtom,
    supplersAtom,
} from "../store";

import {
    transportTaskStatuses,
} from "../types/enums";

import type { Material } from "../types/material";

import { textFieldSlotProps } from "./props";


/* =========================================================
   WCM INTELLIGENCE
   MATERIAL INTELLIGENCE SELECTOR

   Material identification, inventory visibility,
   supplier traceability, batch tracking, warehouse
   location intelligence and transport awareness.

   All operational information is derived from the
   currently loaded warehouse store.
   ========================================================= */


/* =========================================================
   1. CONFIGURATION
   ========================================================= */

const DEFAULT_RESULT_LIMIT = 50;

const MAX_RESULT_LIMIT = 200;

const ACTIVE_TASK_STATUSES = new Set<number>([
    transportTaskStatuses.pending,
    transportTaskStatuses.executing,
    transportTaskStatuses.renewable,
    transportTaskStatuses.exceptional,
]);

const collator = new Intl.Collator("en-US", {
    numeric: true,
    sensitivity: "base",
});

const quantityFormatter = new Intl.NumberFormat(
    "en-US",
    {
        maximumFractionDigits: 3,
    }
);


/* =========================================================
   2. COMPONENT TYPES
   ========================================================= */

export interface MaterialAutocompleteProps {
    label?: string;

    required: boolean;

    disabled?: boolean;

    placeholder?: string;

    helperText?: string;

    resultLimit?: number;

    inventoryOnly?: boolean;

    showSelectedDetails?: boolean;

    showMaterialCount?: boolean;
}

interface MaterialFormValues {
    materialCode: string;
}

interface InventoryRecord {
    code: string;

    materialCode?: string | null;

    supplierCode?: string | null;

    shelfCode?: string | null;

    batchNo?: string | null;

    qty: number;
}

interface RackRecord {
    code: string;

    locationCode?: string | null;

    enabled: boolean;
}

interface SupplierRecord {
    code: string;

    name?: string | null;
}

interface TransportRecord {
    code: string;

    shelfCode?: string | null;

    status: number;
}

type MaterialStatus =
    | "in-stock"
    | "no-inventory"
    | "zero-quantity"
    | "in-transit"
    | "attention"
    | "unknown";

interface MaterialOption {
    code: string;

    name: string;

    displayName: string;

    inventoryRecords: number;

    totalQuantity: number;

    invalidQuantityRecords: number;

    inventoryCodes: string[];

    supplierCodes: string[];

    supplierNames: string[];

    batchNumbers: string[];

    rackCodes: string[];

    locationCodes: string[];

    missingRackCodes: string[];

    unassignedRackCodes: string[];

    disabledRackCodes: string[];

    missingSupplierCodes: string[];

    unlinkedInventoryRecords: number;

    activeTasks: number;

    executingTasks: number;

    exceptionalTasks: number;

    status: MaterialStatus;

    missing: boolean;

    normalizedCode: string;

    normalizedName: string;

    searchableText: string;

    searchableCodes: Set<string>;
}


/* =========================================================
   3. STATUS CONFIGURATION

   These statuses are inferred from loaded warehouse
   records. They are not authoritative WMS availability
   or inventory allocation statuses.
   ========================================================= */

const STATUS_CONFIG = {
    "in-stock": {
        label: "Inventory Present",

        color: "#059669",

        darkColor: "#34D399",

        background: "#D1FAE5",

        darkBackground: "#064E3B",

        description:
            "Positive recorded inventory quantity is associated with this material.",
    },

    "no-inventory": {
        label: "No Inventory",

        color: "#64748B",

        darkColor: "#94A3B8",

        background: "#E2E8F0",

        darkBackground: "#334155",

        description:
            "No associated inventory records were found in the loaded warehouse data.",
    },

    "zero-quantity": {
        label: "Zero Quantity",

        color: "#64748B",

        darkColor: "#CBD5E1",

        background: "#E2E8F0",

        darkBackground: "#334155",

        description:
            "Inventory records exist, but their valid recorded quantity totals zero.",
    },

    "in-transit": {
        label: "Rack Movement",

        color: "#7C3AED",

        darkColor: "#C4B5FD",

        background: "#EDE9FE",

        darkBackground: "#4C1D95",

        description:
            "One or more associated racks have executing transport tasks.",
    },

    attention: {
        label: "Requires Review",

        color: "#D97706",

        darkColor: "#FBBF24",

        background: "#FEF3C7",

        darkBackground: "#78350F",

        description:
            "Associated inventory, supplier, rack or transport records require review.",
    },

    unknown: {
        label: "Missing Record",

        color: "#DC2626",

        darkColor: "#F87171",

        background: "#FEE2E2",

        darkBackground: "#7F1D1D",

        description:
            "The selected material is missing from the current material master data.",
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

function formatQuantity(value: number): string {
    return Number.isFinite(value)
        ? quantityFormatter.format(value)
        : "—";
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
    ).sort(collator.compare);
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

function formatCodePreview(
    codes: string[],
    limit = 3
): string {

    if (codes.length === 0) {
        return "None";
    }

    const visible = codes
        .slice(0, limit)
        .join(", ");

    const remaining = codes.length - limit;

    return remaining > 0
        ? `${visible} +${remaining} more`
        : visible;
}


/* =========================================================
   5. MATERIAL INTELLIGENCE INDEX
   ========================================================= */

function buildMaterialIndex(
    materials: readonly Material[],

    inventories: readonly InventoryRecord[],

    racks: readonly RackRecord[],

    suppliers: readonly SupplierRecord[],

    transportTasks: readonly TransportRecord[]
): MaterialOption[] {

    const inventoryIndex =
        new Map<string, InventoryRecord[]>();

    const rackIndex =
        new Map<string, RackRecord>();

    const supplierIndex =
        new Map<string, SupplierRecord>();

    const taskIndex =
        new Map<string, TransportRecord[]>();


    /* Index inventory by material code. */

    for (const inventory of inventories) {
        appendToIndex(
            inventoryIndex,
            inventory.materialCode,
            inventory
        );
    }


    /* Index warehouse racks. */

    for (const rack of racks) {

        if (!rackIndex.has(rack.code)) {
            rackIndex.set(rack.code, rack);
        }
    }


    /* Index supplier master data. */

    for (const supplier of suppliers) {

        if (!supplierIndex.has(supplier.code)) {
            supplierIndex.set(
                supplier.code,
                supplier
            );
        }
    }


    /* Index active transport tasks by rack. */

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


    /* Build unique material options. */

    const result =
        new Map<string, MaterialOption>();

    for (const material of materials) {

        if (!material.code?.trim()) {
            continue;
        }

        if (result.has(material.code)) {
            continue;
        }

        const materialInventories =
            inventoryIndex.get(material.code) ?? [];

        let totalQuantity = 0;

        let invalidQuantityRecords = 0;

        let unlinkedInventoryRecords = 0;


        /* Calculate inventory quantities. */

        for (const inventory of materialInventories) {

            if (
                Number.isFinite(inventory.qty) &&
                inventory.qty >= 0
            ) {
                totalQuantity += inventory.qty;
            } else {
                invalidQuantityRecords++;
            }

            if (!inventory.shelfCode?.trim()) {
                unlinkedInventoryRecords++;
            }
        }


        /* Inventory identification. */

        const inventoryCodes = uniqueCodes(
            materialInventories.map(
                (inventory) => inventory.code
            )
        );


        /* Supplier traceability. */

        const supplierCodes = uniqueCodes(
            materialInventories.map(
                (inventory) => inventory.supplierCode
            )
        );

        const supplierNames = uniqueCodes(
            supplierCodes.map(
                (code) => supplierIndex.get(code)?.name
            )
        );

        const missingSupplierCodes =
            supplierCodes.filter(
                (code) => !supplierIndex.has(code)
            );


        /* Batch traceability. */

        const batchNumbers = uniqueCodes(
            materialInventories.map(
                (inventory) => inventory.batchNo
            )
        );


        /* Rack identification. */

        const rackCodes = uniqueCodes(
            materialInventories.map(
                (inventory) => inventory.shelfCode
            )
        );

        const locationCodes: string[] = [];

        const missingRackCodes: string[] = [];

        const unassignedRackCodes: string[] = [];

        const disabledRackCodes: string[] = [];

        const relatedTasks =
            new Map<string, TransportRecord>();


        /* Resolve rack and storage assignments. */

        for (const rackCode of rackCodes) {

            const rack = rackIndex.get(rackCode);

            const rackTasks =
                taskIndex.get(rackCode) ?? [];

            for (const task of rackTasks) {
                relatedTasks.set(task.code, task);
            }

            if (!rack) {

                missingRackCodes.push(rackCode);

                continue;
            }

            if (rack.locationCode?.trim()) {

                locationCodes.push(
                    rack.locationCode
                );

            } else {

                unassignedRackCodes.push(
                    rackCode
                );
            }

            if (!rack.enabled) {

                disabledRackCodes.push(
                    rackCode
                );
            }
        }


        /* Calculate transport activity. */

        const activeTasks = relatedTasks.size;

        let executingTasks = 0;

        let exceptionalTasks = 0;

        for (const task of relatedTasks.values()) {

            if (
                task.status ===
                transportTaskStatuses.executing
            ) {
                executingTasks++;
            }

            if (
                task.status ===
                transportTaskStatuses.exceptional
            ) {
                exceptionalTasks++;
            }
        }


        /* Determine whether unassigned racks have
           associated active movement tasks. */

        const unassignedWithoutTasks =
            unassignedRackCodes.filter(
                (rackCode) =>
                    (taskIndex.get(rackCode)?.length ?? 0) === 0
            );


        /* Operational review conditions. */

        const requiresReview =
            invalidQuantityRecords > 0 ||
            unlinkedInventoryRecords > 0 ||
            missingRackCodes.length > 0 ||
            disabledRackCodes.length > 0 ||
            missingSupplierCodes.length > 0 ||
            unassignedWithoutTasks.length > 0 ||
            exceptionalTasks > 0;


        /* Determine material status. */

        let status: MaterialStatus = "no-inventory";

        if (requiresReview) {

            status = "attention";

        } else if (executingTasks > 0) {

            status = "in-transit";

        } else if (totalQuantity > 0) {

            status = "in-stock";

        } else if (materialInventories.length > 0) {

            status = "zero-quantity";
        }


        /* Material identification. */

        const name = material.name ?? "";

        const displayName = name.trim()
            ? `${material.code} — ${name}`
            : material.code;

        const uniqueLocations =
            uniqueCodes(locationCodes);


        /* Precompute searchable information. */

        const searchableCodes = new Set(
            [
                ...inventoryCodes,

                ...supplierCodes,

                ...batchNumbers,

                ...rackCodes,

                ...uniqueLocations,
            ].map(normalizeSearch)
        );

        const searchableText = normalizeSearch(
            [
                material.code,

                name,

                ...inventoryCodes,

                ...supplierCodes,

                ...supplierNames,

                ...batchNumbers,

                ...rackCodes,

                ...uniqueLocations,

                STATUS_CONFIG[status].label,
            ].join(" ")
        );


        /* Save material intelligence record. */

        result.set(material.code, {
            code: material.code,

            name,

            displayName,

            inventoryRecords:
                materialInventories.length,

            totalQuantity,

            invalidQuantityRecords,

            inventoryCodes,

            supplierCodes,

            supplierNames,

            batchNumbers,

            rackCodes,

            locationCodes: uniqueLocations,

            missingRackCodes,

            unassignedRackCodes,

            disabledRackCodes,

            missingSupplierCodes,

            unlinkedInventoryRecords,

            activeTasks,

            executingTasks,

            exceptionalTasks,

            status,

            missing: false,

            normalizedCode:
                normalizeSearch(material.code),

            normalizedName:
                normalizeSearch(name),

            searchableText,

            searchableCodes,
        });
    }

    return Array
        .from(result.values())
        .sort(
            (first, second) =>
                collator.compare(
                    first.code,
                    second.code
                )
        );
}


/* =========================================================
   6. MISSING MATERIAL PROTECTION

   Use a dedicated UI option instead of constructing
   an incomplete Material object.

   This avoids missing required master-data properties.
   ========================================================= */

function createMissingMaterialOption(
    code: string
): MaterialOption {

    return {
        code,

        name: "",

        displayName: code,

        inventoryRecords: 0,

        totalQuantity: 0,

        invalidQuantityRecords: 0,

        inventoryCodes: [],

        supplierCodes: [],

        supplierNames: [],

        batchNumbers: [],

        rackCodes: [],

        locationCodes: [],

        missingRackCodes: [],

        unassignedRackCodes: [],

        disabledRackCodes: [],

        missingSupplierCodes: [],

        unlinkedInventoryRecords: 0,

        activeTasks: 0,

        executingTasks: 0,

        exceptionalTasks: 0,

        status: "unknown",

        missing: true,

        normalizedCode: normalizeSearch(code),

        normalizedName: "",

        searchableText: normalizeSearch(code),

        searchableCodes: new Set<string>(),
    };
}


/* =========================================================
   7. INTELLIGENT SEARCH RANKING
   ========================================================= */

function getSearchScore(
    option: MaterialOption,
    query: string
): number {

    if (!query) {
        return 0;
    }

    if (option.normalizedCode === query) {
        return 0;
    }

    if (option.normalizedName === query) {
        return 1;
    }

    if (option.normalizedCode.startsWith(query)) {
        return 2;
    }

    if (option.normalizedName.startsWith(query)) {
        return 3;
    }

    if (option.searchableCodes.has(query)) {
        return 4;
    }

    if (option.normalizedCode.includes(query)) {
        return 5;
    }

    if (option.normalizedName.includes(query)) {
        return 6;
    }

    if (option.searchableText.includes(query)) {
        return 7;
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
        return 8;
    }

    return Number.POSITIVE_INFINITY;
}


/* =========================================================
   8. MATERIAL SEARCH ENGINE
   ========================================================= */

function searchMaterials(
    options: MaterialOption[],
    inputValue: string,
    resultLimit: number
): MaterialOption[] {

    const query = normalizeSearch(inputValue);

    const limit = getSafeResultLimit(resultLimit);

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
   9. STATUS ICON
   ========================================================= */

function MaterialStatusIcon({
    status,
}: {
    status: MaterialStatus;
}) {

    switch (status) {

        case "in-stock":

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

        case "attention":
        case "unknown":

            return (
                <WarningAmberRounded
                    fontSize="small"
                />
            );

        default:

            return (
                <CategoryRounded
                    fontSize="small"
                />
            );
    }
}


/* =========================================================
   10. STATUS CHIP
   ========================================================= */

function MaterialStatusChip({
    status,
}: {
    status: MaterialStatus;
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
   11. SEARCH HIGHLIGHTING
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
   12. MATERIAL DROPDOWN OPTION
   ========================================================= */

function MaterialOptionContent({
    option,
    query,
    selected,
}: {
    option: MaterialOption;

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

            {/* Material icon */}

            <Box
                sx={{
                    width: 42,

                    height: 42,

                    flexShrink: 0,

                    display: "grid",

                    placeItems: "center",

                    borderRadius: 1.5,

                    color,

                    bgcolor: background,
                }}
            >
                <MaterialStatusIcon
                    status={option.status}
                />
            </Box>


            {/* Material information */}

            <Box
                sx={{
                    flex: 1,

                    minWidth: 0,
                }}
            >
                <Stack spacing={0.6}>

                    {/* Identification */}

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

                        <MaterialStatusChip
                            status={option.status}
                        />
                    </Stack>

                    {option.name && (
                        <Typography
                            variant="body2"

                            color="text.secondary"

                            sx={{
                                overflowWrap: "anywhere",
                            }}
                        >
                            <HighlightedText
                                text={option.name}

                                query={query}
                            />
                        </Typography>
                    )}

                    {option.missing ? (

                        <Typography
                            variant="caption"

                            color="error.main"
                        >
                            Material master-data record unavailable
                        </Typography>

                    ) : (

                        <>

                            {/* Inventory metrics */}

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

                                    fontWeight={800}
                                >
                                    {formatQuantity(
                                        option.totalQuantity
                                    )}
                                    {" "}qty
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
                                    {option.inventoryRecords}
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
                                    {option.batchNumbers.length}
                                    {" "}batches
                                </Typography>
                            </Stack>


                            {/* Warehouse footprint */}

                            <Stack
                                direction="row"

                                alignItems="center"

                                flexWrap="wrap"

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

                                            color: "primary.main",
                                        }}
                                    />

                                    <Typography
                                        variant="caption"

                                        color="text.secondary"
                                    >
                                        {option.rackCodes.length}
                                        {" "}rack references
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
                                        {option.locationCodes.length}
                                        {" "}locations
                                    </Typography>
                                </Stack>

                                <Stack
                                    direction="row"

                                    alignItems="center"

                                    spacing={0.5}
                                >
                                    <BusinessRounded
                                        sx={{
                                            fontSize: 15,

                                            color: "text.secondary",
                                        }}
                                    />

                                    <Typography
                                        variant="caption"

                                        color="text.secondary"
                                    >
                                        {option.supplierCodes.length}
                                        {" "}suppliers
                                    </Typography>
                                </Stack>
                            </Stack>


                            {/* Supplier preview */}

                            {option.supplierCodes.length > 0 && (
                                <Typography
                                    variant="caption"

                                    color="text.secondary"

                                    sx={{
                                        overflowWrap: "anywhere",
                                    }}
                                >
                                    Suppliers:{" "}

                                    <HighlightedText
                                        text={formatCodePreview(
                                            option.supplierCodes
                                        )}

                                        query={query}
                                    />
                                </Typography>
                            )}


                            {/* Batch preview */}

                            {option.batchNumbers.length > 0 && (
                                <Typography
                                    variant="caption"

                                    color="text.secondary"

                                    sx={{
                                        overflowWrap: "anywhere",
                                    }}
                                >
                                    Batches:{" "}

                                    <HighlightedText
                                        text={formatCodePreview(
                                            option.batchNumbers
                                        )}

                                        query={query}
                                    />
                                </Typography>
                            )}


                            {/* Location preview */}

                            {option.locationCodes.length > 0 && (
                                <Typography
                                    variant="caption"

                                    color="primary.main"

                                    fontWeight={600}

                                    sx={{
                                        overflowWrap: "anywhere",
                                    }}
                                >
                                    Locations:{" "}

                                    <HighlightedText
                                        text={formatCodePreview(
                                            option.locationCodes
                                        )}

                                        query={query}
                                    />
                                </Typography>
                            )}


                            {/* Operational indicators */}

                            <Stack
                                direction="row"

                                flexWrap="wrap"

                                gap={0.5}
                            >
                                {option.activeTasks > 0 && (
                                    <Chip
                                        size="small"

                                        variant="outlined"

                                        color="secondary"

                                        label={
                                            `${option.activeTasks} active rack tasks`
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
                                            `${option.exceptionalTasks} task exceptions`
                                        }

                                        sx={{
                                            height: 22,

                                            fontSize: 10,
                                        }}
                                    />
                                )}

                                {option.unassignedRackCodes.length > 0 && (
                                    <Chip
                                        size="small"

                                        variant="outlined"

                                        color="warning"

                                        label={
                                            `${option.unassignedRackCodes.length} unassigned racks`
                                        }

                                        sx={{
                                            height: 22,

                                            fontSize: 10,
                                        }}
                                    />
                                )}

                                {option.missingRackCodes.length > 0 && (
                                    <Chip
                                        size="small"

                                        variant="outlined"

                                        color="warning"

                                        label={
                                            `${option.missingRackCodes.length} missing rack records`
                                        }

                                        sx={{
                                            height: 22,

                                            fontSize: 10,
                                        }}
                                    />
                                )}
                            </Stack>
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
   13. MATERIAL METRIC CARD
   ========================================================= */

function MaterialMetric({
    label,
    value,
}: {
    label: string;

    value: string | number;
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
                variant="subtitle1"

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
   14. CODE COLLECTION
   ========================================================= */

function CodeCollection({
    label,
    codes,
    limit = 6,
}: {
    label: string;

    codes: string[];

    limit?: number;
}) {

    if (codes.length === 0) {
        return null;
    }

    return (
        <Box>
            <Typography
                variant="caption"

                fontWeight={700}

                color="text.secondary"
            >
                {label}
            </Typography>

            <Stack
                direction="row"

                flexWrap="wrap"

                gap={0.5}

                sx={{ mt: 0.75 }}
            >
                {codes
                    .slice(0, limit)
                    .map((code) => (
                        <Chip
                            key={code}

                            size="small"

                            variant="outlined"

                            label={code}

                            sx={{
                                height: 24,

                                fontSize: 11,

                                maxWidth: "100%",
                            }}
                        />
                    ))}

                {codes.length > limit && (
                    <Chip
                        size="small"

                        label={
                            `+${codes.length - limit} more`
                        }
                    />
                )}
            </Stack>
        </Box>
    );
}


/* =========================================================
   15. SELECTED MATERIAL INTELLIGENCE PANEL
   ========================================================= */

function SelectedMaterialSummary({
    option,
}: {
    option: MaterialOption;
}) {

    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const config = STATUS_CONFIG[option.status];

    const color = darkMode
        ? config.darkColor
        : config.color;


    /* Preserve existing material codes even when
       master data is unavailable. */

    if (option.missing) {

        return (
            <Alert severity="warning">

                <Typography
                    variant="body2"

                    fontWeight={800}
                >
                    Material record unavailable
                </Typography>

                <Typography variant="caption">
                    Material code {option.code} has been
                    preserved. Verify the material master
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
            <Stack spacing={1.5}>

                {/* Material header */}

                <Stack
                    direction="row"

                    alignItems="center"

                    flexWrap="wrap"

                    gap={1}
                >
                    <Box
                        sx={{
                            width: 44,

                            height: 44,

                            display: "grid",

                            placeItems: "center",

                            borderRadius: 1.5,

                            color,

                            bgcolor: alpha(color, 0.12),

                            flexShrink: 0,
                        }}
                    >
                        <CategoryRounded />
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
                            Material intelligence
                        </Typography>

                        <Typography
                            variant="subtitle2"

                            fontWeight={800}

                            sx={{
                                overflowWrap: "anywhere",
                            }}
                        >
                            {option.displayName}
                        </Typography>
                    </Box>

                    <MaterialStatusChip
                        status={option.status}
                    />
                </Stack>

                <Divider />


                {/* Inventory overview */}

                <Stack
                    direction="row"

                    alignItems="center"

                    spacing={0.75}
                >
                    <Inventory2Rounded
                        fontSize="small"

                        color="action"
                    />

                    <Typography
                        variant="body2"

                        fontWeight={800}
                    >
                        Inventory overview
                    </Typography>
                </Stack>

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
                    <MaterialMetric
                        label="Recorded quantity"

                        value={formatQuantity(
                            option.totalQuantity
                        )}
                    />

                    <MaterialMetric
                        label="Inventory records"

                        value={option.inventoryRecords}
                    />

                    <MaterialMetric
                        label="Unique batches"

                        value={option.batchNumbers.length}
                    />

                    <MaterialMetric
                        label="Suppliers"

                        value={option.supplierCodes.length}
                    />

                    <MaterialMetric
                        label="Rack references"

                        value={option.rackCodes.length}
                    />

                    <MaterialMetric
                        label="Storage locations"

                        value={option.locationCodes.length}
                    />

                    <MaterialMetric
                        label="Active rack tasks"

                        value={option.activeTasks}
                    />

                    <MaterialMetric
                        label="Executing tasks"

                        value={option.executingTasks}
                    />

                    <MaterialMetric
                        label="Task exceptions"

                        value={option.exceptionalTasks}
                    />
                </Box>

                <Typography
                    variant="caption"

                    color="text.secondary"
                >
                    Quantities are calculated from valid
                    inventory records in the loaded warehouse
                    data. Units of measure may differ.
                </Typography>


                {/* Batch traceability */}

                {option.batchNumbers.length > 0 && (
                    <>
                        <Divider />

                        <Stack
                            direction="row"

                            alignItems="center"

                            spacing={0.75}
                        >
                            <CategoryRounded
                                fontSize="small"

                                color="action"
                            />

                            <Typography
                                variant="body2"

                                fontWeight={800}
                            >
                                Batch traceability
                            </Typography>
                        </Stack>

                        <CodeCollection
                            label="Associated batch numbers"

                            codes={option.batchNumbers}
                        />

                        <CodeCollection
                            label="Inventory labels"

                            codes={option.inventoryCodes}

                            limit={5}
                        />
                    </>
                )}


                {/* Inventory labels without batch data */}

                {option.batchNumbers.length === 0 &&
                    option.inventoryCodes.length > 0 && (

                        <CodeCollection
                            label="Inventory labels"

                            codes={option.inventoryCodes}

                            limit={5}
                        />
                    )}


                {/* Supplier traceability */}

                {option.supplierCodes.length > 0 && (
                    <>
                        <Divider />

                        <Stack
                            direction="row"

                            alignItems="center"

                            spacing={0.75}
                        >
                            <BusinessRounded
                                fontSize="small"

                                color="action"
                            />

                            <Typography
                                variant="body2"

                                fontWeight={800}
                            >
                                Supplier traceability
                            </Typography>
                        </Stack>

                        <CodeCollection
                            label="Supplier codes"

                            codes={option.supplierCodes}
                        />

                        <CodeCollection
                            label="Supplier names"

                            codes={option.supplierNames}
                        />
                    </>
                )}


                {/* Warehouse footprint */}

                {option.rackCodes.length > 0 && (
                    <>
                        <Divider />

                        <Stack
                            direction="row"

                            alignItems="center"

                            spacing={0.75}
                        >
                            <WarehouseRounded
                                fontSize="small"

                                color="action"
                            />

                            <Typography
                                variant="body2"

                                fontWeight={800}
                            >
                                Warehouse footprint
                            </Typography>
                        </Stack>

                        <CodeCollection
                            label="Associated rack codes"

                            codes={option.rackCodes}
                        />

                        <CodeCollection
                            label="Assigned storage locations"

                            codes={option.locationCodes}
                        />
                    </>
                )}


                {/* Transport activity */}

                {option.activeTasks > 0 && (
                    <Alert
                        icon={<LocalShippingRounded />}

                        severity={
                            option.exceptionalTasks > 0
                                ? "warning"
                                : "info"
                        }
                    >
                        <Typography
                            variant="body2"

                            fontWeight={700}
                        >
                            Associated rack movement
                        </Typography>

                        <Typography variant="caption">
                            {option.activeTasks}
                            {" "}active transport tasks are
                            associated with racks containing
                            this material.
                        </Typography>

                        {option.executingTasks > 0 && (
                            <Typography
                                variant="caption"

                                sx={{
                                    display: "block",

                                    mt: 0.5,
                                }}
                            >
                                {option.executingTasks}
                                {" "}tasks are currently
                                executing.
                            </Typography>
                        )}

                        {option.exceptionalTasks > 0 && (
                            <Typography
                                variant="caption"

                                fontWeight={700}

                                sx={{
                                    display: "block",

                                    mt: 0.5,
                                }}
                            >
                                {option.exceptionalTasks}
                                {" "}transport exceptions
                                require review.
                            </Typography>
                        )}
                    </Alert>
                )}


                {/* Unassigned racks */}

                {option.unassignedRackCodes.length > 0 && (
                    <Alert severity="warning">

                        <Typography
                            variant="body2"

                            fontWeight={700}
                        >
                            Unassigned inventory racks
                        </Typography>

                        <Typography variant="caption">
                            {option.unassignedRackCodes.length}
                            {" "}associated racks do not have
                            assigned storage locations.
                            Some may be undergoing transport.
                        </Typography>

                        <Typography
                            variant="caption"

                            sx={{
                                display: "block",

                                mt: 0.5,
                            }}
                        >
                            {formatCodePreview(
                                option.unassignedRackCodes,
                                5
                            )}
                        </Typography>

                    </Alert>
                )}


                {/* Missing rack records */}

                {option.missingRackCodes.length > 0 && (
                    <Alert severity="warning">

                        {option.missingRackCodes.length}
                        {" "}rack references could not be
                        matched to the loaded rack master data.

                    </Alert>
                )}


                {/* Disabled racks */}

                {option.disabledRackCodes.length > 0 && (
                    <Alert severity="warning">

                        Inventory is associated with{" "}

                        {option.disabledRackCodes.length}

                        {" "}disabled racks.

                    </Alert>
                )}


                {/* Missing supplier records */}

                {option.missingSupplierCodes.length > 0 && (
                    <Alert severity="warning">

                        {option.missingSupplierCodes.length}
                        {" "}supplier references could not be
                        matched to the loaded supplier
                        master data.

                    </Alert>
                )}


                {/* Missing rack assignments */}

                {option.unlinkedInventoryRecords > 0 && (
                    <Alert severity="warning">

                        {option.unlinkedInventoryRecords}
                        {" "}inventory records do not
                        contain a rack assignment.

                    </Alert>
                )}


                {/* Invalid quantities */}

                {option.invalidQuantityRecords > 0 && (
                    <Alert severity="warning">

                        {option.invalidQuantityRecords}
                        {" "}inventory records contain invalid
                        quantities and were excluded from
                        the displayed total.

                    </Alert>
                )}


                {/* No inventory records */}

                {option.inventoryRecords === 0 && (
                    <Alert severity="info">

                        This material exists in the master
                        data but has no associated inventory
                        records in the loaded warehouse data.

                    </Alert>
                )}


                {/* Zero recorded quantity */}

                {option.status === "zero-quantity" && (
                    <Alert severity="info">

                        Inventory records exist, but their
                        valid recorded quantity totals zero.

                    </Alert>
                )}


                {/* Status explanation */}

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

function EmptyMaterialState({
    hasMaterials,
    inventoryOnly,
}: {
    hasMaterials: boolean;

    inventoryOnly: boolean;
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

                sx={{
                    fontSize: 32,
                }}
            />

            <Typography
                variant="body2"

                fontWeight={800}
            >
                {!hasMaterials
                    ? "No materials available"
                    : inventoryOnly
                        ? "No matching materials with inventory"
                        : "No matching materials"}
            </Typography>

            <Typography
                variant="caption"

                color="text.secondary"
            >
                {!hasMaterials
                    ? "Material master data is empty or has not been loaded."
                    : "Try another material code, name, batch, supplier, rack or location."}
            </Typography>
        </Stack>
    );
}


/* =========================================================
   17. MAIN MATERIAL AUTOCOMPLETE
   ========================================================= */

export function MaterialAutocomplete({
    label = "Material",

    required,

    disabled = false,

    placeholder =
        "Search material, batch or location",

    helperText,

    resultLimit = DEFAULT_RESULT_LIMIT,

    inventoryOnly = false,

    showSelectedDetails = true,

    showMaterialCount = true,

}: MaterialAutocompleteProps) {

    const theme = useTheme();

    const { control } =
        useFormContext<MaterialFormValues>();


    /* =====================================================
       18. WAREHOUSE DATA
       ===================================================== */

    const materials =
        useAtomValue(materialsAtom);

    const inventories =
        useAtomValue(inventoriesAtom);

    const racks =
        useAtomValue(shelvesAtom);

    // Preserve the existing store export spelling.
    const suppliers =
        useAtomValue(supplersAtom);

    const transportTasks =
        useAtomValue(transportTasksAtom);


    /* =====================================================
       19. MEMOIZED MATERIAL INTELLIGENCE
       ===================================================== */

    const materialIndex = useMemo(
        () =>
            buildMaterialIndex(
                materials,

                inventories,

                racks,

                suppliers,

                transportTasks
            ),

        [
            materials,

            inventories,

            racks,

            suppliers,

            transportTasks,
        ]
    );

    const materialLookup = useMemo(
        () =>
            new Map(
                materialIndex.map(
                    (option) =>
                        [option.code, option] as const
                )
            ),

        [materialIndex]
    );


    /* =====================================================
       20. OPTIONAL INVENTORY FILTER
       ===================================================== */

    const selectableMaterials = useMemo(
        () =>
            inventoryOnly
                ? materialIndex.filter(
                    (option) =>
                        option.inventoryRecords > 0
                )
                : materialIndex,

        [
            materialIndex,

            inventoryOnly,
        ]
    );


    /* =====================================================
       21. MATERIAL STATISTICS
       ===================================================== */

    const statistics = useMemo(() => {

        const counts = {
            total: materialIndex.length,

            withInventory: 0,

            withoutInventory: 0,

            withPositiveQuantity: 0,

            requiresReview: 0,

            rackMovement: 0,
        };

        for (const material of materialIndex) {

            if (material.inventoryRecords > 0) {

                counts.withInventory++;

            } else {

                counts.withoutInventory++;
            }

            if (material.totalQuantity > 0) {

                counts.withPositiveQuantity++;
            }

            if (material.status === "attention") {

                counts.requiresReview++;
            }

            if (material.executingTasks > 0) {

                counts.rackMovement++;
            }
        }

        return counts;

    }, [materialIndex]);

    const safeResultLimit =
        getSafeResultLimit(resultLimit);


    /* =====================================================
       22. SELECTION RESTRICTIONS
       ===================================================== */

    function isMaterialRestricted(
        option: MaterialOption
    ): boolean {

        if (option.missing) {
            return true;
        }

        if (
            inventoryOnly &&
            option.inventoryRecords === 0
        ) {
            return true;
        }

        return false;
    }


    /* =====================================================
       23. REACT HOOK FORM INTEGRATION
       ===================================================== */

    return (
        <Controller
            name="materialCode"

            control={control}

            render={({
                field,

                fieldState: { error },
            }) => {

                const selectedCode =
                    field.value ?? "";

                const selectedMaterial =
                    materialLookup.get(
                        selectedCode
                    ) ?? null;

                const missingMaterial =
                    selectedCode.length > 0 &&
                    selectedMaterial === null;

                const fallbackMaterial =
                    missingMaterial
                        ? createMissingMaterialOption(
                            selectedCode
                        )
                        : null;

                const currentValue =
                    selectedMaterial ??
                    fallbackMaterial;

                const isDisabled =
                    disabled ||
                    Boolean(field.disabled);


                /* Preserve selected values when the
                   inventory filter excludes them. */

                const selectedOutsideFilter =
                    currentValue !== null &&
                    (
                        currentValue.missing ||
                        (
                            inventoryOnly &&
                            currentValue.inventoryRecords === 0
                        )
                    );

                const availableOptions =
                    selectedOutsideFilter &&
                    currentValue
                        ? [
                            currentValue,

                            ...selectableMaterials,
                        ]
                        : selectableMaterials;

                const selectedRestricted =
                    currentValue !== null &&
                    isMaterialRestricted(currentValue);


                /* =========================================
                   24. HELPER TEXT
                   ========================================= */

                const currentHelperText =
                    error?.message ??
                    (
                        missingMaterial

                            ? "The selected material is missing from the current master data."

                            : selectedRestricted

                                ? "The selected material does not meet the current inventory filter."

                                : helperText
                    ) ??
                    (
                        inventoryOnly

                            ? "Showing materials with associated inventory records."

                            : "Search by material code, name, batch, supplier, rack or location."
                    );


                /* =========================================
                   25. MAIN AUTOCOMPLETE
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
                               26. SELECTION RESTRICTIONS
                               ============================= */

                            getOptionDisabled={
                                isMaterialRestricted
                            }


                            /* =============================
                               27. INTELLIGENT SEARCH
                               ============================= */

                            filterOptions={(
                                options,

                                state
                            ) =>
                                searchMaterials(
                                    options,

                                    state.inputValue,

                                    safeResultLimit
                                )
                            }


                            /* =============================
                               28. FORM SYNCHRONIZATION

                               Preserve the original
                               materialCode field contract.
                               ============================= */

                            onChange={(_, option) => {

                                if (
                                    option &&
                                    isMaterialRestricted(
                                        option
                                    )
                                ) {
                                    return;
                                }

                                field.onChange(
                                    option?.code ?? ""
                                );
                            }}

                            onBlur={field.onBlur}

                            clearText="Clear material"

                            closeText="Close materials"

                            openText="Show materials"

                            noOptionsText={
                                <EmptyMaterialState
                                    hasMaterials={
                                        materialIndex.length > 0
                                    }

                                    inventoryOnly={
                                        inventoryOnly
                                    }
                                />
                            }


                            /* =============================
                               29. MATERIAL OPTION RENDERING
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
                                        <MaterialOptionContent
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
                               30. SEARCH INPUT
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
                               31. COMPONENT STYLING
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
                                        maxHeight: 440,

                                        p: 0.75,

                                        "& .MuiAutocomplete-option": {
                                            minHeight: 72,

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
                           32. FILTER WARNING
                           ============================= */}

                        {selectedRestricted &&
                            !missingMaterial && (

                                <Alert severity="warning">

                                    The selected material does
                                    not meet the current
                                    inventory filter.

                                </Alert>
                            )}


                        {/* =============================
                           33. SELECTED MATERIAL DETAILS
                           ============================= */}

                        {showSelectedDetails &&
                            currentValue && (

                                <SelectedMaterialSummary
                                    option={currentValue}
                                />
                            )}


                        {/* =============================
                           34. MATERIAL STATISTICS FOOTER
                           ============================= */}

                        {showMaterialCount && (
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
                                        {statistics.total.toLocaleString(
                                            "en-US"
                                        )}

                                        {statistics.total === 1
                                            ? " material"
                                            : " materials"}
                                    </Typography>
                                </Stack>

                                <Typography
                                    variant="caption"

                                    color="success.main"

                                    fontWeight={700}
                                >
                                    {statistics.withInventory.toLocaleString(
                                        "en-US"
                                    )}
                                    {" "}with inventory
                                </Typography>

                                <Typography
                                    variant="caption"

                                    color="text.secondary"
                                >
                                    {statistics.withoutInventory.toLocaleString(
                                        "en-US"
                                    )}
                                    {" "}without inventory
                                </Typography>

                                {statistics.requiresReview > 0 && (
                                    <Typography
                                        variant="caption"

                                        color="warning.main"

                                        fontWeight={700}
                                    >
                                        {statistics.requiresReview.toLocaleString(
                                            "en-US"
                                        )}
                                        {" "}require review
                                    </Typography>
                                )}

                                {statistics.rackMovement > 0 && (
                                    <Typography
                                        variant="caption"

                                        color="secondary.main"

                                        fontWeight={700}
                                    >
                                        {statistics.rackMovement}
                                        {" "}with rack movement
                                    </Typography>
                                )}

                                {selectableMaterials.length >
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