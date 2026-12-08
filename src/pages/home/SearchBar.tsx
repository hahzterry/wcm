import {
    SearchRounded,
    RefreshRounded,
    EditRounded,
    SettingsRounded,
    LocationOnRounded,
    Inventory2Rounded,
    ViewInArRounded,
    CategoryRounded,
    LocalShippingRounded,
    ClearRounded,
    CheckCircleOutlineRounded,
    KeyboardRounded,
    ArrowOutwardRounded,
    FilterListRounded,
} from "@mui/icons-material";

import {
    TextField,
    Paper,
    Stack,
    Box,
    IconButton,
    Autocomplete,
    Typography,
    Chip,
    Tooltip,
    Button,
    InputAdornment,
    Popover,
    FormControlLabel,
    Switch,
    Divider,
    alpha,
    useTheme,
} from "@mui/material";

import type { InventoryMapModel } from "../../types/inventory";
import type { LocationMapElementModel } from "../../types/location";
import type { ShelfMapElementModel } from "../../types/shelf";

import {
    inventoriesAtom,
    mapLocationsAtom,
    selectedLocationsAtom,
    shelvesAtom,
} from "../../store";

import {
    useAtomValue,
    useSetAtom,
} from "jotai";

import {
    useEffect,
    useMemo,
    useState,
    useRef,
    useCallback,
    type ReactElement,
} from "react";

import { useNavigate } from "react-router";

/* =========================================================
   WCM INTELLIGENCE
   Enterprise Warehouse Intelligence Search
   ========================================================= */

const MAX_SEARCH_RESULTS = 20;
const EXTENDED_SEARCH_RESULTS = 50;

const SEARCH_CATEGORIES = [
    "Location",
    "Rack",
    "Inventory",
    "Material",
    "Supplier",
] as const;

type SearchCategory = typeof SEARCH_CATEGORIES[number];

type SearchFilter = "All" | SearchCategory;

interface WarehouseSearchResult {
    id: string;
    code: string;
    type: SearchCategory;
    locationCodes: string[];
}

/* =========================================================
   CATEGORY CONFIGURATION

   ReactElement is required by the MUI Chip icon property.
   ========================================================= */

interface SearchCategoryConfig {
    label: string;
    plural: string;
    color: string;
    darkColor: string;
    icon: ReactElement;
}

const CATEGORY_CONFIG: Record<
    SearchCategory,
    SearchCategoryConfig
> = {
    Location: {
        label: "Location",
        plural: "Locations",
        color: "#2563EB",
        darkColor: "#93C5FD",
        icon: <LocationOnRounded fontSize="small" />,
    },

    Rack: {
        label: "Rack",
        plural: "Racks",
        color: "#7C3AED",
        darkColor: "#C4B5FD",
        icon: <ViewInArRounded fontSize="small" />,
    },

    Inventory: {
        label: "Inventory",
        plural: "Inventory",
        color: "#059669",
        darkColor: "#6EE7B7",
        icon: <Inventory2Rounded fontSize="small" />,
    },

    Material: {
        label: "Material",
        plural: "Materials",
        color: "#B45309",
        darkColor: "#FCD34D",
        icon: <CategoryRounded fontSize="small" />,
    },

    Supplier: {
        label: "Supplier",
        plural: "Suppliers",
        color: "#0891B2",
        darkColor: "#67E8F9",
        icon: <LocalShippingRounded fontSize="small" />,
    },
};

/* =========================================================
   SEARCH NORMALIZATION
   ========================================================= */

function normalizeCode(value: unknown): string {
    if (
        typeof value !== "string" &&
        typeof value !== "number"
    ) {
        return "";
    }

    return String(value).trim();
}

function normalizeSearch(value: unknown): string {
    return normalizeCode(value).toLowerCase();
}

/* =========================================================
   OPTIMIZED WAREHOUSE SEARCH INDEX
   ========================================================= */

function buildSearchIndex(
    locations: LocationMapElementModel[],
    shelves: ShelfMapElementModel[],
    inventories: InventoryMapModel[]
): WarehouseSearchResult[] {
    const records = new Map<
        string,
        {
            code: string;
            type: SearchCategory;
            locationCodes: Set<string>;
        }
    >();

    const shelfLocationIndex = new Map<
        string,
        Set<string>
    >();

    const validLocationCodes = new Set<string>();

    const addRecord = (
        type: SearchCategory,
        rawCode: unknown,
        rawLocationCode: unknown
    ) => {
        const code = normalizeCode(rawCode);
        const locationCode = normalizeCode(rawLocationCode);

        if (!code || !locationCode) {
            return;
        }

        if (!validLocationCodes.has(locationCode)) {
            return;
        }

        const key = JSON.stringify([type, code]);

        let record = records.get(key);

        if (!record) {
            record = {
                code,
                type,
                locationCodes: new Set<string>(),
            };

            records.set(key, record);
        }

        record.locationCodes.add(locationCode);
    };

    /* Index mapped warehouse locations */

    for (const location of locations) {
        const code = normalizeCode(location.code);

        if (code) {
            validLocationCodes.add(code);
        }
    }

    for (const code of validLocationCodes) {
        addRecord("Location", code, code);
    }

    /* Index racks and assigned locations */

    for (const shelf of shelves) {
        const shelfCode = normalizeCode(shelf.code);
        const locationCode = normalizeCode(shelf.locationCode);

        if (
            !shelfCode ||
            !locationCode ||
            !validLocationCodes.has(locationCode)
        ) {
            continue;
        }

        let assignedLocations =
            shelfLocationIndex.get(shelfCode);

        if (!assignedLocations) {
            assignedLocations = new Set<string>();

            shelfLocationIndex.set(
                shelfCode,
                assignedLocations
            );
        }

        assignedLocations.add(locationCode);

        addRecord("Rack", shelfCode, locationCode);
    }

    /* Index inventory, materials and suppliers */

    for (const inventory of inventories) {
        const shelfCode = normalizeCode(inventory.shelfCode);

        const assignedLocations =
            shelfLocationIndex.get(shelfCode);

        if (!assignedLocations) {
            continue;
        }

        for (const locationCode of assignedLocations) {
            addRecord(
                "Inventory",
                inventory.code,
                locationCode
            );

            addRecord(
                "Material",
                inventory.materialCode,
                locationCode
            );

            addRecord(
                "Supplier",
                inventory.supplierCode,
                locationCode
            );
        }
    }

    return Array.from(
        records.entries(),
        ([id, record]) => ({
            id,
            code: record.code,
            type: record.type,
            locationCodes: Array.from(
                record.locationCodes
            ),
        })
    );
}

/* =========================================================
   INTELLIGENT SEARCH RANKING
   ========================================================= */

function getSearchScore(
    code: string,
    query: string,
    exactMatch: boolean
): number {
    const normalizedCode = normalizeSearch(code);

    if (normalizedCode === query) {
        return 1000;
    }

    if (exactMatch) {
        return -1;
    }

    if (normalizedCode.startsWith(query)) {
        return 800;
    }

    if (normalizedCode.includes(query)) {
        return 500;
    }

    return -1;
}

/* =========================================================
   SEARCH ENGINE
   ========================================================= */

function searchWarehouse(
    query: string,
    index: WarehouseSearchResult[],
    category: SearchFilter,
    exactMatch: boolean,
    resultLimit: number
): WarehouseSearchResult[] {
    const keyword = normalizeSearch(query);

    if (!keyword) {
        return [];
    }

    return index
        .filter(
            (record) =>
                category === "All" ||
                record.type === category
        )
        .map((record) => ({
            record,
            score: getSearchScore(
                record.code,
                keyword,
                exactMatch
            ),
        }))
        .filter((item) => item.score >= 0)
        .sort((a, b) => {
            if (a.score !== b.score) {
                return b.score - a.score;
            }

            const categoryDifference =
                SEARCH_CATEGORIES.indexOf(a.record.type) -
                SEARCH_CATEGORIES.indexOf(b.record.type);

            if (categoryDifference !== 0) {
                return categoryDifference;
            }

            return a.record.code.localeCompare(
                b.record.code,
                undefined,
                {
                    numeric: true,
                    sensitivity: "base",
                }
            );
        })
        .slice(0, resultLimit)
        .map((item) => item.record);
}

/* =========================================================
   SEARCH MATCH HIGHLIGHTING
   ========================================================= */

function HighlightedCode({
    code,
    query,
}: {
    code: string;
    query: string;
}) {
    const keyword = normalizeSearch(query);

    const startIndex = code
        .toLowerCase()
        .indexOf(keyword);

    if (!keyword || startIndex < 0) {
        return <>{code}</>;
    }

    const before = code.slice(0, startIndex);

    const match = code.slice(
        startIndex,
        startIndex + keyword.length
    );

    const after = code.slice(
        startIndex + keyword.length
    );

    return (
        <>
            {before}

            <Box
                component="mark"
                sx={{
                    bgcolor: "transparent",
                    color: "primary.main",
                    fontWeight: 800,
                }}
            >
                {match}
            </Box>

            {after}
        </>
    );
}

/* =========================================================
   MAIN WAREHOUSE SEARCH COMPONENT
   ========================================================= */

export function SearchBar() {
    const theme = useTheme();
    const navigate = useNavigate();

    const darkMode = theme.palette.mode === "dark";

    /* Existing warehouse state */

    const locations = useAtomValue(mapLocationsAtom);
    const shelves = useAtomValue(shelvesAtom);
    const inventories = useAtomValue(inventoriesAtom);

    const setSelectedLocations = useSetAtom(
        selectedLocationsAtom
    );

    /* Search state */

    const [open, setOpen] = useState(false);

    const [inputValue, setInputValue] = useState("");

    const [selectedResultId, setSelectedResultId] =
        useState<string | null>(null);

    const [category, setCategory] =
        useState<SearchFilter>("All");

    const [exactMatch, setExactMatch] = useState(false);

    const [
        showExtendedResults,
        setShowExtendedResults,
    ] = useState(false);

    const [settingsAnchor, setSettingsAnchor] =
        useState<HTMLElement | null>(null);

    const searchInputRef =
        useRef<HTMLInputElement | null>(null);

    /* Enterprise theme */

    const colors = {
        surface: darkMode ? "#111C30" : "#FFFFFF",

        background: darkMode ? "#0B1220" : "#F8FAFC",

        border: darkMode ? "#334155" : "#E2E8F0",

        text: darkMode ? "#F8FAFC" : "#0F172A",

        muted: darkMode ? "#94A3B8" : "#64748B",

        primary: darkMode ? "#60A5FA" : "#2563EB",

        success: darkMode ? "#34D399" : "#059669",
    };

    /* =====================================================
       MEMOIZED SEARCH INDEX
       ===================================================== */

    const searchIndex = useMemo(
        () =>
            buildSearchIndex(
                locations ?? [],
                shelves ?? [],
                inventories ?? []
            ),
        [locations, shelves, inventories]
    );

    /* =====================================================
       COMPUTED SEARCH RESULTS
       ===================================================== */

    const options = useMemo(
        () =>
            searchWarehouse(
                inputValue,
                searchIndex,
                category,
                exactMatch,
                showExtendedResults
                    ? EXTENDED_SEARCH_RESULTS
                    : MAX_SEARCH_RESULTS
            ),
        [
            inputValue,
            searchIndex,
            category,
            exactMatch,
            showExtendedResults,
        ]
    );

    /* =====================================================
       DERIVED SELECTION

       Derive the selected record from its ID rather than
       resetting local React state inside an effect.
       ===================================================== */

    const currentSelectedResult = useMemo(() => {
        if (!selectedResultId) {
            return null;
        }

        return (
            searchIndex.find(
                (record) => record.id === selectedResultId
            ) ?? null
        );
    }, [selectedResultId, searchIndex]);

    /* Keep the external warehouse map synchronized */

    useEffect(() => {
        if (!selectedResultId) {
            return;
        }

        setSelectedLocations(
            currentSelectedResult?.locationCodes ?? []
        );
    }, [
        selectedResultId,
        currentSelectedResult,
        setSelectedLocations,
    ]);

    /* =====================================================
       KEYBOARD SHORTCUTS
       ===================================================== */

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            const shortcut =
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === "k";

            if (!shortcut) {
                return;
            }

            event.preventDefault();

            searchInputRef.current?.focus();

            setOpen(true);
        };

        window.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, []);

    /* =====================================================
       SELECT SEARCH RESULT
       ===================================================== */

    const handleSelect = useCallback(
        (result: WarehouseSearchResult | null) => {
            setSelectedResultId(result?.id ?? null);

            setSelectedLocations(
                result?.locationCodes ?? []
            );

            if (result) {
                setInputValue(result.code);
            }

            setOpen(false);
        },
        [setSelectedLocations]
    );

    /* =====================================================
       CLEAR SEARCH
       ===================================================== */

    const handleClear = useCallback(() => {
        setInputValue("");
        setSelectedResultId(null);
        setSelectedLocations([]);
        setOpen(false);
    }, [setSelectedLocations]);

    /* =====================================================
       CHANGE SEARCH CATEGORY
       ===================================================== */

    const handleCategoryChange = (
        nextCategory: SearchFilter
    ) => {
        setCategory(nextCategory);
        setSelectedResultId(null);
        setSelectedLocations([]);

        searchInputRef.current?.focus();

        setOpen(true);
    };

    /* =====================================================
       REFRESH APPLICATION
       ===================================================== */

    const handleRefresh = () => {
        window.location.reload();
    };

    /* =====================================================
       RESET SEARCH PREFERENCES
       ===================================================== */

    const handleResetPreferences = () => {
        setExactMatch(false);
        setShowExtendedResults(false);
        setCategory("All");
        setSelectedResultId(null);
        setSelectedLocations([]);
    };

    const settingsOpen = Boolean(settingsAnchor);

    const indexedRecordCount = searchIndex.length;

    const matchingLocationCount =
        currentSelectedResult?.locationCodes.length ?? 0;

    const actionButtonStyle = {
        width: 52,
        height: 52,
        borderRadius: 2.5,
        border: `1px solid ${colors.border}`,
        bgcolor: colors.surface,
    };

    /* =====================================================
       ENTERPRISE SEARCH INTERFACE
       ===================================================== */

    return (
        <Box
            component="section"
            aria-label="Warehouse inventory search"
            sx={{
                position: "relative",
                width: "100%",
                minWidth: 0,
                boxSizing: "border-box",
            }}
        >
            <Stack spacing={2}>
                {/* Search heading */}

                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1.5}
                >
                    <Box
                        sx={{
                            width: 44,
                            height: 44,
                            borderRadius: 2.5,
                            display: "grid",
                            placeItems: "center",
                            bgcolor: alpha(colors.primary, 0.12),
                            color: colors.primary,
                            flexShrink: 0,
                        }}
                    >
                        <SearchRounded
                            sx={{ fontSize: 26 }}
                        />
                    </Box>

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                            variant="subtitle1"
                            sx={{
                                fontWeight: 800,
                                letterSpacing: "-0.3px",
                            }}
                        >
                            Warehouse Intelligence Search
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Find inventory, racks, materials
                            and storage locations.
                        </Typography>
                    </Box>

                    <Chip
                        label={`${indexedRecordCount.toLocaleString(
                            "en-US"
                        )} indexed records`}
                        size="small"
                        sx={{
                            display: {
                                xs: "none",
                                md: "inline-flex",
                            },
                            fontWeight: 700,
                            color: colors.primary,
                            bgcolor: alpha(colors.primary, 0.08),
                        }}
                    />
                </Stack>

                {/* Search input and action buttons */}

                <Stack
                    direction={{
                        xs: "column",
                        sm: "row",
                    }}
                    spacing={1.25}
                    alignItems="stretch"
                >
                    <Autocomplete<
                        WarehouseSearchResult,
                        false,
                        false,
                        false
                    >
                        open={open}
                        onOpen={() => setOpen(true)}
                        onClose={() => setOpen(false)}
                        value={currentSelectedResult}
                        inputValue={inputValue}
                        onInputChange={(
                            _,
                            newInputValue,
                            reason
                        ) => {
                            if (reason === "input") {
                                setInputValue(newInputValue);
                                setSelectedResultId(null);
                                setSelectedLocations([]);
                                setOpen(true);
                                return;
                            }

                            if (reason === "clear") {
                                handleClear();
                            }
                        }}
                        onChange={(_, option) => {
                            handleSelect(option);
                        }}
                        options={options}
                        filterOptions={(items) => items}
                        fullWidth
                        autoHighlight
                        clearOnEscape
                        clearOnBlur={false}
                        forcePopupIcon={false}
                        getOptionKey={(option) => option.id}
                        getOptionLabel={(option) => option.code}
                        isOptionEqualToValue={(option, value) =>
                            option.id === value.id
                        }
                        noOptionsText={
                            !inputValue.trim()
                                ? "Enter a warehouse code to begin searching."
                                : "No matching warehouse records found."
                        }
                        sx={{
                            flex: 1,
                            minWidth: 0,

                            "& .MuiOutlinedInput-root": {
                                borderRadius: 3,
                                minHeight: 54,
                                bgcolor: colors.surface,
                                transition:
                                    "box-shadow 160ms ease",

                                "& fieldset": {
                                    borderColor: colors.border,
                                },

                                "&:hover fieldset": {
                                    borderColor: colors.primary,
                                },

                                "&.Mui-focused": {
                                    boxShadow: `0 0 0 3px ${alpha(
                                        colors.primary,
                                        0.12
                                    )}`,
                                },
                            },
                        }}
                        renderOption={(props, option) => {
                            const config =
                                CATEGORY_CONFIG[option.type];

                            const color = darkMode
                                ? config.darkColor
                                : config.color;

                            const {
                                key,
                                ...optionProps
                            } = props;

                            return (
                                <Box
                                    component="li"
                                    {...optionProps}
                                    key={key}
                                    sx={{
                                        py: "12px !important",
                                        px: "14px !important",
                                        borderBottom:
                                            `1px solid ${colors.border}`,

                                        "&:last-child": {
                                            borderBottom: "none",
                                        },
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={1.5}
                                        sx={{
                                            width: "100%",
                                            minWidth: 0,
                                        }}
                                    >
                                        <Box
                                            sx={{
                                                width: 40,
                                                height: 40,
                                                borderRadius: 2,
                                                display: "grid",
                                                placeItems: "center",
                                                bgcolor: alpha(
                                                    color,
                                                    0.12
                                                ),
                                                color,
                                                flexShrink: 0,
                                            }}
                                        >
                                            {config.icon}
                                        </Box>

                                        <Box
                                            sx={{
                                                flex: 1,
                                                minWidth: 0,
                                            }}
                                        >
                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    fontWeight: 750,
                                                    overflowWrap:
                                                        "anywhere",
                                                }}
                                            >
                                                <HighlightedCode
                                                    code={option.code}
                                                    query={inputValue}
                                                />
                                            </Typography>

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                {
                                                    option.locationCodes
                                                        .length
                                                }{" "}
                                                matching{" "}
                                                {
                                                    option.locationCodes
                                                        .length === 1
                                                        ? "location"
                                                        : "locations"
                                                }
                                            </Typography>
                                        </Box>

                                        <Chip
                                            label={config.label}
                                            size="small"
                                            sx={{
                                                height: 25,
                                                fontSize: 11,
                                                fontWeight: 700,
                                                color,
                                                bgcolor: alpha(
                                                    color,
                                                    0.1
                                                ),
                                            }}
                                        />

                                        <ArrowOutwardRounded
                                            sx={{
                                                fontSize: 17,
                                                color: colors.muted,
                                            }}
                                        />
                                    </Stack>
                                </Box>
                            );
                        }}
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                inputRef={searchInputRef}
                                size="small"
                                variant="outlined"
                                placeholder="Search locations, inventory, racks..."
                                inputProps={{
                                    ...params.inputProps,
                                    "aria-label":
                                        "Search warehouse records",
                                }}
                                InputProps={{
                                    ...params.InputProps,

                                    startAdornment: (
                                        <>
                                            <InputAdornment
                                                position="start"
                                            >
                                                <SearchRounded
                                                    sx={{
                                                        color:
                                                            colors.primary,
                                                    }}
                                                />
                                            </InputAdornment>

                                            {
                                                params.InputProps
                                                    .startAdornment
                                            }
                                        </>
                                    ),

                                    endAdornment: (
                                        <>
                                            {!inputValue && (
                                                <Box
                                                    sx={{
                                                        display: {
                                                            xs: "none",
                                                            md: "flex",
                                                        },
                                                        alignItems:
                                                            "center",
                                                        gap: 0.5,
                                                        px: 0.75,
                                                        py: 0.4,
                                                        borderRadius: 1,
                                                        bgcolor:
                                                            colors.background,
                                                        border:
                                                            `1px solid ${colors.border}`,
                                                    }}
                                                >
                                                    <KeyboardRounded
                                                        sx={{
                                                            fontSize: 14,
                                                            color:
                                                                colors.muted,
                                                        }}
                                                    />

                                                    <Typography
                                                        variant="caption"
                                                        color="text.secondary"
                                                    >
                                                        Ctrl / ⌘ K
                                                    </Typography>
                                                </Box>
                                            )}

                                            {
                                                params.InputProps
                                                    .endAdornment
                                            }
                                        </>
                                    ),
                                }}
                            />
                        )}
                    />

                    {/* Action buttons */}

                    <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                    >
                        <Tooltip title="Search preferences">
                            <IconButton
                                aria-label="Search preferences"
                                onClick={(event) => {
                                    setSettingsAnchor(
                                        event.currentTarget
                                    );
                                }}
                                sx={{
                                    ...actionButtonStyle,
                                    color: colors.muted,

                                    "&:hover": {
                                        color: colors.primary,
                                        bgcolor: alpha(
                                            colors.primary,
                                            0.08
                                        ),
                                    },
                                }}
                            >
                                <SettingsRounded />
                            </IconButton>
                        </Tooltip>

                        <Tooltip title="Edit warehouse layout">
                            <IconButton
                                aria-label="Edit warehouse layout"
                                onClick={() => navigate("/editor")}
                                sx={{
                                    ...actionButtonStyle,
                                    color: colors.primary,
                                    bgcolor: alpha(
                                        colors.primary,
                                        0.06
                                    ),

                                    "&:hover": {
                                        bgcolor: alpha(
                                            colors.primary,
                                            0.14
                                        ),
                                    },
                                }}
                            >
                                <EditRounded />
                            </IconButton>
                        </Tooltip>

                        <Tooltip title="Reload warehouse application">
                            <IconButton
                                aria-label="Reload warehouse application"
                                onClick={handleRefresh}
                                sx={{
                                    ...actionButtonStyle,
                                    color: colors.success,
                                    bgcolor: alpha(
                                        colors.success,
                                        0.06
                                    ),

                                    "&:hover": {
                                        bgcolor: alpha(
                                            colors.success,
                                            0.14
                                        ),
                                    },
                                }}
                            >
                                <RefreshRounded />
                            </IconButton>
                        </Tooltip>
                    </Stack>
                </Stack>

                {/* Search category filters */}

                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                    flexWrap="wrap"
                    useFlexGap
                >
                    <FilterListRounded
                        sx={{
                            fontSize: 19,
                            color: colors.muted,
                        }}
                    />

                    <Chip
                        label="All"
                        clickable
                        aria-pressed={category === "All"}
                        onClick={() =>
                            handleCategoryChange("All")
                        }
                        sx={{
                            fontWeight: 700,

                            color:
                                category === "All"
                                    ? "#FFFFFF"
                                    : colors.muted,

                            bgcolor:
                                category === "All"
                                    ? "#2563EB"
                                    : colors.background,

                            "&:hover": {
                                bgcolor:
                                    category === "All"
                                        ? "#1D4ED8"
                                        : alpha(
                                            colors.primary,
                                            0.12
                                        ),
                            },
                        }}
                    />

                    {SEARCH_CATEGORIES.map((item) => {
                        const config = CATEGORY_CONFIG[item];

                        const active = category === item;

                        const color = darkMode
                            ? config.darkColor
                            : config.color;

                        return (
                            <Chip
                                key={item}
                                label={config.plural}
                                icon={config.icon}
                                clickable
                                aria-pressed={active}
                                onClick={() =>
                                    handleCategoryChange(item)
                                }
                                sx={{
                                    fontWeight: 650,
                                    color,

                                    bgcolor: alpha(
                                        color,
                                        active ? 0.2 : 0.07
                                    ),

                                    border: `1px solid ${
                                        active
                                            ? color
                                            : "transparent"
                                    }`,

                                    "& .MuiChip-icon": {
                                        color,
                                    },

                                    "&:hover": {
                                        bgcolor: alpha(
                                            color,
                                            0.18
                                        ),
                                    },
                                }}
                            />
                        );
                    })}
                </Stack>

                {/* Search selection feedback */}

                {currentSelectedResult ? (
                    <Paper
                        elevation={0}
                        sx={{
                            p: 1.5,
                            borderRadius: 2.5,
                            bgcolor: alpha(
                                colors.success,
                                0.07
                            ),
                            border: `1px solid ${alpha(
                                colors.success,
                                0.25
                            )}`,
                        }}
                    >
                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1.25}
                        >
                            <CheckCircleOutlineRounded
                                sx={{
                                    color: colors.success,
                                }}
                            />

                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Typography
                                    variant="body2"
                                    sx={{
                                        fontWeight: 750,
                                        color: colors.success,
                                    }}
                                >
                                    {matchingLocationCount}{" "}
                                    {matchingLocationCount === 1
                                        ? "location selected"
                                        : "locations selected"}
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{
                                        overflowWrap: "anywhere",
                                    }}
                                >
                                    {currentSelectedResult.type}
                                    {": "}
                                    {currentSelectedResult.code}
                                </Typography>
                            </Box>

                            <Button
                                size="small"
                                startIcon={<ClearRounded />}
                                onClick={handleClear}
                                sx={{
                                    textTransform: "none",
                                    fontWeight: 700,
                                    color: colors.success,
                                }}
                            >
                                Clear
                            </Button>
                        </Stack>
                    </Paper>
                ) : (
                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={0.75}
                    >
                        <LocationOnRounded
                            sx={{
                                fontSize: 17,
                                color: colors.muted,
                            }}
                        />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            {inputValue.trim()
                                ? `${options.length} search results displayed. Select a result to locate it on the warehouse map.`
                                : "Select a search result to highlight its warehouse locations."}
                        </Typography>
                    </Stack>
                )}
            </Stack>

            {/* =================================================
                SEARCH PREFERENCES
               ================================================= */}

            <Popover
                open={settingsOpen}
                anchorEl={settingsAnchor}
                onClose={() => setSettingsAnchor(null)}
                anchorOrigin={{
                    vertical: "bottom",
                    horizontal: "right",
                }}
                transformOrigin={{
                    vertical: "top",
                    horizontal: "right",
                }}
                slotProps={{
                    paper: {
                        sx: {
                            mt: 1,
                            width: 310,
                            maxWidth: "calc(100vw - 24px)",
                            borderRadius: 3,
                            border: `1px solid ${colors.border}`,
                            boxShadow:
                                "0 12px 40px rgba(15,23,42,0.14)",
                        },
                    },
                }}
            >
                <Stack spacing={1.5} sx={{ p: 2 }}>
                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={1}
                    >
                        <SettingsRounded
                            sx={{
                                color: colors.primary,
                            }}
                        />

                        <Typography
                            variant="subtitle1"
                            fontWeight={800}
                        >
                            Search preferences
                        </Typography>
                    </Stack>

                    <Divider />

                    <FormControlLabel
                        control={
                            <Switch
                                checked={exactMatch}
                                onChange={(event) => {
                                    setExactMatch(
                                        event.target.checked
                                    );
                                }}
                            />
                        }
                        label={
                            <Box>
                                <Typography
                                    variant="body2"
                                    fontWeight={700}
                                >
                                    Exact match only
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Match complete warehouse codes.
                                </Typography>
                            </Box>
                        }
                    />

                    <FormControlLabel
                        control={
                            <Switch
                                checked={showExtendedResults}
                                onChange={(event) => {
                                    setShowExtendedResults(
                                        event.target.checked
                                    );
                                }}
                            />
                        }
                        label={
                            <Box>
                                <Typography
                                    variant="body2"
                                    fontWeight={700}
                                >
                                    Extended results
                                </Typography>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Display up to 50 results
                                    instead of 20.
                                </Typography>
                            </Box>
                        }
                    />

                    <Divider />

                    <Button
                        fullWidth
                        variant="outlined"
                        onClick={handleResetPreferences}
                        sx={{
                            textTransform: "none",
                            borderRadius: 2,
                            fontWeight: 700,
                        }}
                    >
                        Reset preferences
                    </Button>

                    <Button
                        fullWidth
                        variant="contained"
                        onClick={() => setSettingsAnchor(null)}
                        sx={{
                            textTransform: "none",
                            borderRadius: 2,
                            fontWeight: 700,
                            boxShadow: "none",
                        }}
                    >
                        Done
                    </Button>
                </Stack>
            </Popover>
        </Box>
    );
}