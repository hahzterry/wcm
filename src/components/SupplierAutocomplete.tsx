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
    BusinessRounded,
    Inventory2Rounded,
    WarehouseRounded,
    LocationOnRounded,
    LocalShippingRounded,
    CheckCircleOutlineRounded,
    WarningAmberRounded,
    SearchRounded,
    CategoryRounded,
} from "@mui/icons-material";

import { useMemo } from "react";

import {
    Controller,
    useFormContext,
} from "react-hook-form";

import { useAtomValue } from "jotai";

import {
    supplersAtom,
    inventoriesAtom,
    shelvesAtom,
    transportTasksAtom,
} from "../store";

import type { Supplier } from "../types/supplier";

import { transportTaskStatuses } from "../types/enums";

import { textFieldSlotProps } from "./props";

import { getDisplayName } from "../utils";


/* =========================================================
   WCM INTELLIGENCE
   SMART SUPPLIER AUTOCOMPLETE

   Supplier search and warehouse inventory intelligence.

   Features:
   - Supplier identification
   - Inventory traceability
   - Material visibility
   - Rack and location intelligence
   - Transport activity awareness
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

const supplierCollator = new Intl.Collator("en-US", {
    numeric: true,
    sensitivity: "base",
});

const quantityFormatter = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 3,
});


/* =========================================================
   2. COMPONENT TYPES
   ========================================================= */

interface SupplierAutocompleteProps {
    label?: string;
    required: boolean;
    disabled?: boolean;

    placeholder?: string;
    helperText?: string;

    resultLimit?: number;

    inventoryOnly?: boolean;

    showSelectedDetails?: boolean;
    showSupplierCount?: boolean;
}

interface SupplierFormValues {
    supplierCode: string;
}

interface InventoryRecord {
    code: string;
    supplierCode?: string | null;
    materialCode?: string | null;
    shelfCode?: string | null;
    qty: number;
}

interface RackRecord {
    code: string;
    locationCode?: string | null;
    enabled: boolean;
}

interface TransportRecord {
    code: string;
    shelfCode?: string | null;
    status: number;
}

type SupplierStatus =
    | "inventory-present"
    | "no-inventory"
    | "attention"
    | "unknown";

interface SupplierOption {
    code: string;
    name: string;
    displayName: string;

    inventoryRecords: number;
    totalQuantity: number;
    invalidQuantityRecords: number;

    materialCodes: string[];
    inventoryCodes: string[];

    rackCodes: string[];
    locationCodes: string[];

    unassignedRackCodes: string[];
    missingRackCodes: string[];
    disabledRackCodes: string[];

    unlinkedInventoryRecords: number;

    activeTasks: number;
    exceptionalTasks: number;

    status: SupplierStatus;

    missing: boolean;

    searchableText: string;
}

interface RankedSupplier {
    option: SupplierOption;
    score: number;
}


/* =========================================================
   3. SUPPLIER STATUS CONFIGURATION

   These statuses describe warehouse inventory conditions,
   not supplier performance or commercial risk.
   ========================================================= */

const STATUS_CONFIG = {
    "inventory-present": {
        label: "Inventory Present",
        color: "#059669",
        background: "#D1FAE5",
        darkColor: "#34D399",
        darkBackground: "#064E3B",
        description:
            "Inventory records are associated with this supplier.",
    },

    "no-inventory": {
        label: "No Inventory",
        color: "#64748B",
        background: "#E2E8F0",
        darkColor: "#94A3B8",
        darkBackground: "#334155",
        description:
            "No inventory records are associated with this supplier in the current warehouse data.",
    },

    attention: {
        label: "Inventory Review",
        color: "#D97706",
        background: "#FEF3C7",
        darkColor: "#FBBF24",
        darkBackground: "#78350F",
        description:
            "Associated inventory or rack conditions require review.",
    },

    unknown: {
        label: "Missing Record",
        color: "#DC2626",
        background: "#FEE2E2",
        darkColor: "#F87171",
        darkBackground: "#7F1D1D",
        description:
            "The selected supplier is missing from the current supplier master data.",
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
    ).sort(supplierCollator.compare);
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

    const preview = codes
        .slice(0, limit)
        .join(", ");

    const remaining = codes.length - limit;

    return remaining > 0
        ? `${preview} +${remaining} more`
        : preview;
}


/* =========================================================
   5. BUILD SUPPLIER INTELLIGENCE INDEX

   Connect supplier master data with:
   - Inventory records
   - Materials
   - Warehouse racks
   - Storage locations
   - Active transport tasks
   ========================================================= */

function buildSupplierIndex(
    suppliers: Supplier[],
    inventories: InventoryRecord[],
    racks: RackRecord[],
    transportTasks: TransportRecord[]
): SupplierOption[] {

    const inventoryIndex =
        new Map<string, InventoryRecord[]>();

    const rackIndex =
        new Map<string, RackRecord>();

    const taskIndex =
        new Map<string, TransportRecord[]>();

    for (const inventory of inventories) {
        appendToIndex(
            inventoryIndex,
            inventory.supplierCode,
            inventory
        );
    }

    for (const rack of racks) {
        if (!rackIndex.has(rack.code)) {
            rackIndex.set(rack.code, rack);
        }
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

    const uniqueSuppliers =
        new Map<string, SupplierOption>();

    for (const supplier of suppliers) {

        if (!supplier.code?.trim()) {
            continue;
        }

        if (uniqueSuppliers.has(supplier.code)) {
            continue;
        }

        const supplierInventories =
            inventoryIndex.get(supplier.code) ?? [];

        let totalQuantity = 0;

        let invalidQuantityRecords = 0;

        let unlinkedInventoryRecords = 0;

        for (const inventory of supplierInventories) {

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

        const materialCodes = uniqueCodes(
            supplierInventories.map(
                (inventory) => inventory.materialCode
            )
        );

        const inventoryCodes = uniqueCodes(
            supplierInventories.map(
                (inventory) => inventory.code
            )
        );

        const rackCodes = uniqueCodes(
            supplierInventories.map(
                (inventory) => inventory.shelfCode
            )
        );

        const locationCodes: string[] = [];

        const unassignedRackCodes: string[] = [];

        const missingRackCodes: string[] = [];

        const disabledRackCodes: string[] = [];

        const relatedTasks =
            new Map<string, TransportRecord>();

        for (const rackCode of rackCodes) {

            const rack = rackIndex.get(rackCode);

            if (!rack) {
                missingRackCodes.push(rackCode);
            } else {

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

            const rackTasks =
                taskIndex.get(rackCode) ?? [];

            for (const task of rackTasks) {
                relatedTasks.set(task.code, task);
            }
        }

        const exceptionalTasks = Array
            .from(relatedTasks.values())
            .filter(
                (task) =>
                    task.status ===
                    transportTaskStatuses.exceptional
            ).length;

        const uniqueLocations =
            uniqueCodes(locationCodes);

        const hasInventoryIssues =
            invalidQuantityRecords > 0 ||
            unlinkedInventoryRecords > 0 ||
            unassignedRackCodes.length > 0 ||
            missingRackCodes.length > 0 ||
            disabledRackCodes.length > 0 ||
            exceptionalTasks > 0;

        let status: SupplierStatus =
            "no-inventory";

        if (hasInventoryIssues) {
            status = "attention";
        } else if (supplierInventories.length > 0) {
            status = "inventory-present";
        }

        const name = supplier.name ?? "";

        const displayName =
            getDisplayName(
                supplier.code,
                supplier.name
            ) || supplier.code;

        const searchableText = normalizeSearch(
            [
                supplier.code,
                name,
                displayName,
                ...materialCodes,
                ...inventoryCodes,
                ...rackCodes,
                ...uniqueLocations,
                STATUS_CONFIG[status].label,
            ].join(" ")
        );

        uniqueSuppliers.set(supplier.code, {
            code: supplier.code,

            name,

            displayName,

            inventoryRecords:
                supplierInventories.length,

            totalQuantity,

            invalidQuantityRecords,

            materialCodes,

            inventoryCodes,

            rackCodes,

            locationCodes: uniqueLocations,

            unassignedRackCodes,

            missingRackCodes,

            disabledRackCodes,

            unlinkedInventoryRecords,

            activeTasks: relatedTasks.size,

            exceptionalTasks,

            status,

            missing: false,

            searchableText,
        });
    }

    return Array
        .from(uniqueSuppliers.values())
        .sort(
            (first, second) =>
                supplierCollator.compare(
                    first.code,
                    second.code
                )
        );
}


/* =========================================================
   6. MISSING SUPPLIER RECORD

   Preserve the stored supplier code if master data is
   temporarily unavailable.
   ========================================================= */

function createMissingSupplierOption(
    code: string
): SupplierOption {
    return {
        code,

        name: "",

        displayName: code,

        inventoryRecords: 0,

        totalQuantity: 0,

        invalidQuantityRecords: 0,

        materialCodes: [],

        inventoryCodes: [],

        rackCodes: [],

        locationCodes: [],

        unassignedRackCodes: [],

        missingRackCodes: [],

        disabledRackCodes: [],

        unlinkedInventoryRecords: 0,

        activeTasks: 0,

        exceptionalTasks: 0,

        status: "unknown",

        missing: true,

        searchableText: normalizeSearch(code),
    };
}


/* =========================================================
   7. INTELLIGENT SEARCH RANKING
   ========================================================= */

function getSearchScore(
    option: SupplierOption,
    query: string
): number {

    if (!query) {
        return 0;
    }

    const code = normalizeSearch(option.code);

    const name = normalizeSearch(option.name);

    const materials =
        option.materialCodes.map(normalizeSearch);

    const inventories =
        option.inventoryCodes.map(normalizeSearch);

    const racks =
        option.rackCodes.map(normalizeSearch);

    const locations =
        option.locationCodes.map(normalizeSearch);

    // Exact supplier code.
    if (code === query) {
        return 0;
    }

    // Exact supplier name.
    if (name === query) {
        return 1;
    }

    // Supplier code prefix.
    if (code.startsWith(query)) {
        return 2;
    }

    // Supplier name prefix.
    if (name.startsWith(query)) {
        return 3;
    }

    // Exact material code.
    if (materials.includes(query)) {
        return 4;
    }

    // Exact inventory label.
    if (inventories.includes(query)) {
        return 5;
    }

    // Exact rack code.
    if (racks.includes(query)) {
        return 6;
    }

    // Exact warehouse location.
    if (locations.includes(query)) {
        return 7;
    }

    // Partial supplier code.
    if (code.includes(query)) {
        return 8;
    }

    // Partial supplier name.
    if (name.includes(query)) {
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
   8. SUPPLIER SEARCH ENGINE
   ========================================================= */

function searchSuppliers(
    options: SupplierOption[],
    inputValue: string,
    resultLimit: number
): SupplierOption[] {

    const query = normalizeSearch(inputValue);

    const limit = getSafeResultLimit(resultLimit);

    if (!query) {
        return options.slice(0, limit);
    }

    const results: RankedSupplier[] = [];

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

        return supplierCollator.compare(
            first.option.code,
            second.option.code
        );
    });

    return results
        .slice(0, limit)
        .map((result) => result.option);
}


/* =========================================================
   9. SUPPLIER STATUS ICON
   ========================================================= */

function SupplierStatusIcon({
    status,
}: {
    status: SupplierStatus;
}) {
    switch (status) {

        case "inventory-present":
            return (
                <Inventory2Rounded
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

        case "no-inventory":
        default:
            return (
                <BusinessRounded
                    fontSize="small"
                />
            );
    }
}


/* =========================================================
   10. SUPPLIER STATUS CHIP
   ========================================================= */

function SupplierStatusChip({
    status,
}: {
    status: SupplierStatus;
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
   11. SEARCH MATCH HIGHLIGHTING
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
   12. SUPPLIER DROPDOWN OPTION
   ========================================================= */

function SupplierOptionContent({
    option,
    query,
    selected,
}: {
    option: SupplierOption;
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

            {/* Supplier status icon */}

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
                <SupplierStatusIcon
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

                    {/* Supplier identification */}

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

                        <SupplierStatusChip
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
                            Supplier master-data record unavailable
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
                                    color="text.secondary"
                                >
                                    {option.inventoryRecords.toLocaleString(
                                        "en-US"
                                    )}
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
                                    {option.materialCodes.length}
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
                                    {formatQuantity(
                                        option.totalQuantity
                                    )}
                                    {" "}qty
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
                            </Stack>

                            {/* Material preview */}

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
                                        text={formatCodePreview(
                                            option.materialCodes
                                        )}
                                        query={query}
                                    />
                                </Typography>
                            )}

                            {/* Location preview */}

                            {option.locationCodes.length > 0 && (
                                <Typography
                                    variant="caption"
                                    fontWeight={600}
                                    color="primary.main"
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
                                        color="secondary"
                                        variant="outlined"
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
                                        color="error"
                                        variant="outlined"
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
                                        color="warning"
                                        variant="outlined"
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
                                        color="warning"
                                        variant="outlined"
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
   13. SUPPLIER METRIC CARD
   ========================================================= */

function SupplierMetric({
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
                variant="subtitle2"
                fontWeight={800}
                sx={{
                    mt: 0.25,

                    overflowWrap: "anywhere",

                    fontVariantNumeric:
                        "tabular-nums",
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
   15. SELECTED SUPPLIER INTELLIGENCE PANEL
   ========================================================= */

function SelectedSupplierSummary({
    option,
}: {
    option: SupplierOption;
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
                    Supplier record unavailable
                </Typography>

                <Typography variant="caption">
                    Supplier code {option.code} has been
                    preserved. Verify the supplier master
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

                {/* Supplier header */}

                <Stack
                    direction="row"
                    alignItems="center"
                    flexWrap="wrap"
                    gap={1}
                >
                    <Box
                        sx={{
                            width: 42,
                            height: 42,
                            display: "grid",
                            placeItems: "center",
                            borderRadius: 1.5,
                            color,
                            bgcolor: alpha(color, 0.12),
                            flexShrink: 0,
                        }}
                    >
                        <BusinessRounded />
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
                            Supplier intelligence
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

                    <SupplierStatusChip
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
                    <SupplierMetric
                        label="Inventory records"
                        value={
                            option.inventoryRecords
                                .toLocaleString("en-US")
                        }
                    />

                    <SupplierMetric
                        label="Unique materials"
                        value={
                            option.materialCodes.length
                                .toLocaleString("en-US")
                        }
                    />

                    <SupplierMetric
                        label="Recorded quantity"
                        value={formatQuantity(
                            option.totalQuantity
                        )}
                    />

                    <SupplierMetric
                        label="Rack references"
                        value={option.rackCodes.length}
                    />

                    <SupplierMetric
                        label="Storage locations"
                        value={option.locationCodes.length}
                    />

                    <SupplierMetric
                        label="Active rack tasks"
                        value={option.activeTasks}
                    />
                </Box>

                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    Quantity is the sum of valid recorded
                    inventory quantities. Units of measure
                    may differ.
                </Typography>

                {/* Material intelligence */}

                {option.materialCodes.length > 0 && (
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
                                Material traceability
                            </Typography>
                        </Stack>

                        <CodeCollection
                            label="Associated materials"
                            codes={option.materialCodes}
                        />

                        <CodeCollection
                            label="Inventory labels"
                            codes={option.inventoryCodes}
                            limit={4}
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

                {/* Active transport activity */}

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
                            {" "}active transport{" "}
                            {option.activeTasks === 1
                                ? "task is"
                                : "tasks are"}
                            {" "}associated with racks
                            containing this supplier's
                            inventory.
                        </Typography>

                        {option.exceptionalTasks > 0 && (
                            <Typography
                                variant="caption"
                                sx={{
                                    display: "block",
                                    mt: 0.5,
                                    fontWeight: 700,
                                }}
                            >
                                {option.exceptionalTasks}
                                {" "}transport exceptions
                                require review.
                            </Typography>
                        )}
                    </Alert>
                )}

                {/* Unassigned rack warning */}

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
                            {" "}associated racks do not
                            have assigned storage locations.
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

                {/* Missing rack master data */}

                {option.missingRackCodes.length > 0 && (
                    <Alert severity="warning">
                        {option.missingRackCodes.length}
                        {" "}rack references could not be
                        matched to the current rack master
                        data.
                    </Alert>
                )}

                {/* Disabled rack warning */}

                {option.disabledRackCodes.length > 0 && (
                    <Alert severity="warning">
                        Inventory is associated with{" "}
                        {option.disabledRackCodes.length}
                        {" "}disabled racks.
                    </Alert>
                )}

                {/* Unlinked inventory records */}

                {option.unlinkedInventoryRecords > 0 && (
                    <Alert severity="warning">
                        {option.unlinkedInventoryRecords}
                        {" "}inventory records do not
                        contain a rack assignment.
                    </Alert>
                )}

                {/* Invalid quantity warning */}

                {option.invalidQuantityRecords > 0 && (
                    <Alert severity="warning">
                        {option.invalidQuantityRecords}
                        {" "}inventory records contain
                        invalid quantities and were excluded
                        from the displayed quantity total.
                    </Alert>
                )}

                {/* Empty inventory state */}

                {option.inventoryRecords === 0 && (
                    <Alert severity="info">
                        This supplier exists in the master
                        data but currently has no associated
                        inventory records in the loaded
                        warehouse data.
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

function EmptySupplierState({
    hasSuppliers,
    inventoryOnly,
}: {
    hasSuppliers: boolean;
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
                {!hasSuppliers
                    ? "No suppliers available"
                    : inventoryOnly
                        ? "No matching suppliers with inventory"
                        : "No matching suppliers"}
            </Typography>

            <Typography
                variant="caption"
                color="text.secondary"
            >
                {!hasSuppliers
                    ? "Supplier master data is empty or has not been loaded."
                    : "Try another supplier code, name, material, rack or location."}
            </Typography>
        </Stack>
    );
}


/* =========================================================
   17. MAIN SUPPLIER AUTOCOMPLETE
   ========================================================= */

export function SupplierAutocomplete({
    label = "Supplier",

    required,

    disabled = false,

    placeholder =
        "Search supplier, material or location",

    helperText,

    resultLimit = DEFAULT_RESULT_LIMIT,

    inventoryOnly = false,

    showSelectedDetails = true,

    showSupplierCount = true,

}: SupplierAutocompleteProps) {

    const theme = useTheme();

    const { control } =
        useFormContext<SupplierFormValues>();

    // Preserve the existing store export spelling.
    const suppliers =
        useAtomValue(supplersAtom);

    const inventories =
        useAtomValue(inventoriesAtom);

    const racks =
        useAtomValue(shelvesAtom);

    const transportTasks =
        useAtomValue(transportTasksAtom);


    /* =====================================================
       18. MEMOIZED SUPPLIER INDEX
       ===================================================== */

    const supplierIndex = useMemo(
        () =>
            buildSupplierIndex(
                suppliers,
                inventories,
                racks,
                transportTasks
            ),
        [
            suppliers,
            inventories,
            racks,
            transportTasks,
        ]
    );

    const supplierLookup = useMemo(
        () =>
            new Map(
                supplierIndex.map(
                    (option) =>
                        [option.code, option] as const
                )
            ),
        [supplierIndex]
    );


    /* =====================================================
       19. OPTIONAL INVENTORY FILTER
       ===================================================== */

    const selectableSuppliers = useMemo(
        () =>
            inventoryOnly
                ? supplierIndex.filter(
                    (option) =>
                        option.inventoryRecords > 0
                )
                : supplierIndex,
        [
            supplierIndex,
            inventoryOnly,
        ]
    );


    /* =====================================================
       20. SUPPLIER STATISTICS
       ===================================================== */

    const statistics = useMemo(() => {

        const counts = {
            total: supplierIndex.length,

            withInventory: 0,

            withoutInventory: 0,

            requiresReview: 0,
        };

        for (const supplier of supplierIndex) {

            if (supplier.inventoryRecords > 0) {
                counts.withInventory++;
            } else {
                counts.withoutInventory++;
            }

            if (supplier.status === "attention") {
                counts.requiresReview++;
            }
        }

        return counts;

    }, [supplierIndex]);

    const safeResultLimit =
        getSafeResultLimit(resultLimit);


    /* =====================================================
       21. SELECTION RESTRICTIONS
       ===================================================== */

    function isSupplierRestricted(
        option: SupplierOption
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
       22. REACT HOOK FORM CONTROLLER
       ===================================================== */

    return (
        <Controller
            name="supplierCode"
            control={control}

            render={({
                field,
                fieldState: { error },
            }) => {

                const selectedCode =
                    field.value ?? "";

                const selectedSupplier =
                    supplierLookup.get(
                        selectedCode
                    ) ?? null;

                const missingSupplier =
                    selectedCode.length > 0 &&
                    selectedSupplier === null;

                const fallbackSupplier =
                    missingSupplier
                        ? createMissingSupplierOption(
                            selectedCode
                        )
                        : null;

                const currentValue =
                    selectedSupplier ??
                    fallbackSupplier;

                const isDisabled =
                    disabled ||
                    Boolean(field.disabled);


                /* =========================================
                   Preserve existing selections when
                   inventory filtering excludes them.
                   ========================================= */

                const selectedOutsideFilter =
                    currentValue !== null &&
                    !selectableSuppliers.some(
                        (option) =>
                            option.code ===
                            currentValue.code
                    );

                const availableOptions =
                    selectedOutsideFilter &&
                    currentValue
                        ? [
                            currentValue,
                            ...selectableSuppliers,
                        ]
                        : selectableSuppliers;

                const selectedRestricted =
                    currentValue !== null &&
                    isSupplierRestricted(currentValue);


                /* =========================================
                   23. HELPER TEXT
                   ========================================= */

                const currentHelperText =
                    error?.message ??
                    (
                        missingSupplier
                            ? "The selected supplier is missing from the current master data."
                            : selectedRestricted
                                ? "The selected supplier does not meet the current inventory filter."
                                : helperText
                    ) ??
                    (
                        inventoryOnly
                            ? "Showing suppliers with associated inventory records."
                            : "Search by supplier code, name, material, rack or location."
                    );


                /* =========================================
                   24. MAIN AUTOCOMPLETE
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
                                isSupplierRestricted
                            }


                            /* =============================
                               26. INTELLIGENT SEARCH
                               ============================= */

                            filterOptions={(
                                options,
                                state
                            ) =>
                                searchSuppliers(
                                    options,
                                    state.inputValue,
                                    safeResultLimit
                                )
                            }


                            /* =============================
                               27. FORM SYNCHRONIZATION

                               Preserve the existing
                               supplierCode form contract.
                               ============================= */

                            onChange={(_, option) => {

                                if (
                                    option &&
                                    isSupplierRestricted(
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

                            clearText="Clear supplier"

                            closeText="Close suppliers"

                            openText="Show suppliers"

                            noOptionsText={
                                <EmptySupplierState
                                    hasSuppliers={
                                        supplierIndex.length > 0
                                    }

                                    inventoryOnly={
                                        inventoryOnly
                                    }
                                />
                            }


                            /* =============================
                               28. SUPPLIER OPTION RENDERING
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
                                        <SupplierOptionContent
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


                        {/* =================================
                            31. SELECTION WARNING
                            ================================= */}

                        {selectedRestricted &&
                            !missingSupplier && (
                                <Alert severity="warning">
                                    The selected supplier
                                    does not meet the current
                                    inventory filter.
                                </Alert>
                            )}


                        {/* =================================
                            32. SELECTED SUPPLIER DETAILS
                            ================================= */}

                        {showSelectedDetails &&
                            currentValue && (
                                <SelectedSupplierSummary
                                    option={currentValue}
                                />
                            )}


                        {/* =================================
                            33. SUPPLIER STATISTICS FOOTER
                            ================================= */}

                        {showSupplierCount && (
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
                                        {statistics.total.toLocaleString(
                                            "en-US"
                                        )}

                                        {statistics.total === 1
                                            ? " supplier"
                                            : " suppliers"}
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

                                {selectableSuppliers.length >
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