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
    WarehouseRounded,
    LocationOnRounded,
    SearchRounded,
    CheckCircleOutlineRounded,
    InfoOutlined,
} from "@mui/icons-material";

import {
    useMemo,
    useState,
} from "react";

import {
    Controller,
    useFormContext,
} from "react-hook-form";

import { useAtomValue } from "jotai";

import { areasAtom } from "../store";

import type { Area } from "../types/area";

import { textFieldSlotProps } from "./props";


/* =========================================================
   WCM INTELLIGENCE
   WAREHOUSE AREA AUTOCOMPLETE

   Features:
   - English localization
   - Area code and name search
   - Intelligent search ranking
   - Duplicate protection
   - Responsive dropdown
   - React Hook Form integration
   - Dark mode support
   - Master data visibility
   ========================================================= */


/* =========================================================
   1. CONFIGURATION
   ========================================================= */

const DEFAULT_RESULT_LIMIT = 50;

const DEFAULT_LABEL = "Warehouse area";

const DEFAULT_PLACEHOLDER =
    "Search area code or name";


/* =========================================================
   2. COMPONENT TYPES
   ========================================================= */

interface AreaAutocompleteProps {
    label?: string;

    required: boolean;

    disabled?: boolean;

    placeholder?: string;

    helperText?: string;

    resultLimit?: number;

    showAreaCount?: boolean;
}

interface AreaFormValues {
    areaCode: string;
}

interface RankedArea {
    area: Area;
    score: number;
}


/* =========================================================
   3. SEARCH UTILITIES
   ========================================================= */

const areaCollator = new Intl.Collator(
    "en-US",
    {
        numeric: true,
        sensitivity: "base",
    }
);

function normalizeSearch(
    value: string | null | undefined
): string {
    return (value ?? "")
        .trim()
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "");
}

function getAreaName(area: Area): string {
    return area.name?.trim() || "";
}

function getAreaCode(area: Area): string {
    return area.code?.trim() || "";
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
            200,
            Math.floor(value)
        )
    );
}


/* =========================================================
   4. AREA INDEX

   Remove duplicate area codes and invalid records.
   Preserve the original area objects.
   ========================================================= */

function buildAreaIndex(
    areas: Area[]
): Area[] {
    const index = new Map<string, Area>();

    for (const area of areas) {
        const code = getAreaCode(area);

        if (!code) {
            continue;
        }

        if (!index.has(area.code)) {
            index.set(area.code, area);
        }
    }

    return Array.from(
        index.values()
    ).sort(
        (first, second) =>
            areaCollator.compare(
                first.code,
                second.code
            )
    );
}


/* =========================================================
   5. SEARCH RANKING

   Lower scores represent stronger matches.

   0: Exact area code
   1: Exact area name
   2: Area code starts with query
   3: Area name starts with query
   4: Area code contains query
   5: Area name contains query
   6: Multiple search terms match
   ========================================================= */

function getSearchScore(
    area: Area,
    query: string
): number {
    const code = normalizeSearch(
        area.code
    );

    const name = normalizeSearch(
        area.name
    );

    if (!query) {
        return 0;
    }

    if (code === query) {
        return 0;
    }

    if (name === query) {
        return 1;
    }

    if (code.startsWith(query)) {
        return 2;
    }

    if (name.startsWith(query)) {
        return 3;
    }

    if (code.includes(query)) {
        return 4;
    }

    if (name.includes(query)) {
        return 5;
    }

    const terms = query
        .split(/\s+/)
        .filter(Boolean);

    const searchableText =
        `${code} ${name}`;

    if (
        terms.length > 1 &&
        terms.every(
            (term) =>
                searchableText.includes(term)
        )
    ) {
        return 6;
    }

    return Number.POSITIVE_INFINITY;
}


/* =========================================================
   6. SEARCH ENGINE
   ========================================================= */

function searchAreas(
    areas: Area[],
    inputValue: string,
    resultLimit: number
): Area[] {
    const query = normalizeSearch(
        inputValue
    );

    const limit = getSafeResultLimit(
        resultLimit
    );

    if (!query) {
        return areas.slice(0, limit);
    }

    const results: RankedArea[] = [];

    for (const area of areas) {
        const score = getSearchScore(
            area,
            query
        );

        if (Number.isFinite(score)) {
            results.push({
                area,
                score,
            });
        }
    }

    results.sort(
        (first, second) => {
            if (
                first.score !== second.score
            ) {
                return (
                    first.score -
                    second.score
                );
            }

            return areaCollator.compare(
                first.area.code,
                second.area.code
            );
        }
    );

    return results
        .slice(0, limit)
        .map(
            (result) => result.area
        );
}


/* =========================================================
   7. SEARCH MATCH HIGHLIGHTING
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

    const before = text.slice(
        0,
        index
    );

    const match = text.slice(
        index,
        index + cleanQuery.length
    );

    const after = text.slice(
        index + cleanQuery.length
    );

    return (
        <>
            {before}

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
                {match}
            </Box>

            {after}
        </>
    );
}


/* =========================================================
   8. AREA OPTION CONTENT
   ========================================================= */

function AreaOptionContent({
    area,
    query,
    selected,
}: {
    area: Area;
    query: string;
    selected: boolean;
}) {
    const theme = useTheme();

    const name = getAreaName(area);

    return (
        <Stack
            direction="row"
            alignItems="center"
            spacing={1.25}
            sx={{
                width: "100%",
                minWidth: 0,
                py: 0.5,
            }}
        >
            {/* Warehouse area icon */}

            <Box
                sx={{
                    width: 38,
                    height: 38,
                    flexShrink: 0,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: 1.5,

                    color: selected
                        ? "success.main"
                        : "primary.main",

                    bgcolor: alpha(
                        selected
                            ? theme.palette.success.main
                            : theme.palette.primary.main,
                        0.1
                    ),
                }}
            >
                <WarehouseRounded
                    fontSize="small"
                />
            </Box>


            {/* Area identification */}

            <Box
                sx={{
                    flex: 1,
                    minWidth: 0,
                }}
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
                        text={area.code}
                        query={query}
                    />
                </Typography>

                <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                        display: "block",
                        overflowWrap:
                            "anywhere",
                    }}
                >
                    {name ? (
                        <HighlightedText
                            text={name}
                            query={query}
                        />
                    ) : (
                        "No area name configured"
                    )}
                </Typography>
            </Box>


            {/* Area classification */}

            {selected ? (
                <CheckCircleOutlineRounded
                    color="success"
                    fontSize="small"
                />
            ) : (
                <Chip
                    size="small"
                    label="Area"
                    variant="outlined"
                    sx={{
                        height: 23,
                        fontSize: 10,
                        fontWeight: 700,
                        flexShrink: 0,
                    }}
                />
            )}
        </Stack>
    );
}


/* =========================================================
   9. EMPTY SEARCH STATE
   ========================================================= */

function EmptyAreaState({
    hasAreas,
    query,
}: {
    hasAreas: boolean;
    query: string;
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
            {hasAreas ? (
                <SearchRounded
                    color="disabled"
                    sx={{
                        fontSize: 30,
                    }}
                />
            ) : (
                <WarehouseRounded
                    color="disabled"
                    sx={{
                        fontSize: 30,
                    }}
                />
            )}

            <Typography
                variant="body2"
                fontWeight={700}
                color="text.primary"
            >
                {hasAreas
                    ? "No matching warehouse areas"
                    : "No warehouse areas available"}
            </Typography>

            <Typography
                variant="caption"
                color="text.secondary"
            >
                {hasAreas
                    ? query.trim()
                        ? "Try a different area code or name."
                        : "Search using an area code or name."
                    : "Warehouse area master data is empty or has not been loaded."}
            </Typography>
        </Stack>
    );
}


/* =========================================================
   10. MAIN AREA AUTOCOMPLETE
   ========================================================= */

export function AreaAutocomplete({
    label = DEFAULT_LABEL,

    required,

    disabled = false,

    placeholder = DEFAULT_PLACEHOLDER,

    helperText,

    resultLimit = DEFAULT_RESULT_LIMIT,

    showAreaCount = true,

}: AreaAutocompleteProps) {

    const theme = useTheme();

    const areas = useAtomValue(
        areasAtom
    );

    const { control } =
        useFormContext<AreaFormValues>();

    const [open, setOpen] =
        useState(false);


    /* =====================================================
       11. MEMOIZED AREA INDEX
       ===================================================== */

    const areaIndex = useMemo(
        () => buildAreaIndex(areas),
        [areas]
    );

    const areaLookup = useMemo(
        () =>
            new Map(
                areaIndex.map(
                    (area) => [
                        area.code,
                        area,
                    ] as const
                )
            ),
        [areaIndex]
    );

    const safeResultLimit =
        getSafeResultLimit(
            resultLimit
        );

    const hasAreas =
        areaIndex.length > 0;


    /* =====================================================
       12. REACT HOOK FORM CONTROLLER
       ===================================================== */

    return (
        <Controller
            name="areaCode"
            control={control}

            render={({
                field,
                fieldState: { error },
            }) => {

                const selectedCode =
                    field.value ?? "";

                const selectedArea =
                    areaLookup.get(
                        selectedCode
                    ) ?? null;

                const missingArea =
                    selectedCode.length > 0 &&
                    selectedArea === null;

                const isDisabled =
                    disabled ||
                    Boolean(field.disabled);


                /* =========================================
                   Preserve a stored area code when its
                   master-data record is unavailable.
                   ========================================= */

                const fallbackArea: Area | null =
                    missingArea
                        ? {
                            code: selectedCode,
                            name: "",
                            type: "",
                        }
                        : null;

                const currentValue =
                    selectedArea ??
                    fallbackArea;

                const availableOptions =
                    fallbackArea
                        ? [
                            fallbackArea,
                            ...areaIndex,
                        ]
                        : areaIndex;


                /* =========================================
                   13. HELPER TEXT
                   ========================================= */

                const currentHelperText =
                    error?.message ??
                    (
                        missingArea
                            ? "The selected area code is not present in the current warehouse area data."
                            : helperText
                    ) ??
                    (
                        !hasAreas
                            ? "No warehouse area master data is available."
                            : selectedArea
                                ? getAreaName(
                                    selectedArea
                                ) ||
                                "Warehouse area selected."
                                : "Search by warehouse area code or name."
                    );


                /* =========================================
                   14. AUTOCOMPLETE INTERFACE
                   ========================================= */

                return (
                    <Stack spacing={0.75}>

                        <Autocomplete
                            open={
                                open &&
                                !isDisabled
                            }

                            onOpen={() => {
                                setOpen(true);
                            }}

                            onClose={() => {
                                setOpen(false);
                            }}

                            disabled={isDisabled}

                            value={currentValue}

                            options={
                                availableOptions
                            }

                            fullWidth

                            size="small"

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
                               15. SEARCH FILTERING

                               MUI manages the input text.
                               This prevents synchronization
                               problems after reset/setValue.
                               ============================= */

                            filterOptions={(
                                options,
                                state
                            ) =>
                                searchAreas(
                                    options,
                                    state.inputValue,
                                    safeResultLimit
                                )
                            }


                            /* =============================
                               16. SELECTION HANDLING
                               ============================= */

                            onChange={(
                                _,
                                option
                            ) => {
                                field.onChange(
                                    option?.code ?? ""
                                );
                            }}

                            onBlur={
                                field.onBlur
                            }

                            noOptionsText={
                                <EmptyAreaState
                                    hasAreas={
                                        hasAreas
                                    }
                                    query=""
                                />
                            }

                            clearText="Clear warehouse area"

                            closeText="Close warehouse areas"

                            openText="Show warehouse areas"


                            /* =============================
                               17. DROPDOWN OPTIONS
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
                                        <AreaOptionContent
                                            area={option}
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
                               18. SEARCH INPUT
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

                                    variant="outlined"

                                    required={
                                        required
                                    }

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
                               19. COMPONENT STYLING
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

                                "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
                                    borderColor:
                                        "primary.main",
                                },
                            }}

                            slotProps={{
                                paper: {
                                    elevation: 6,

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
                                        maxHeight: 340,
                                        p: 0.75,

                                        "& .MuiAutocomplete-option": {
                                            minHeight: 56,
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

                                        '& .MuiAutocomplete-option[aria-selected="true"].Mui-focused': {
                                            bgcolor: alpha(
                                                theme.palette.primary.main,
                                                0.16
                                            ),
                                        },
                                    },
                                },
                            }}
                        />


                        {/* =================================
                            20. SELECTED AREA SUMMARY
                            ================================= */}

                        {selectedArea && (
                            <Box
                                sx={{
                                    p: 1,
                                    borderRadius: 1.5,
                                    border: "1px solid",

                                    borderColor: alpha(
                                        theme.palette.success.main,
                                        0.25
                                    ),

                                    bgcolor: alpha(
                                        theme.palette.success.main,
                                        0.045
                                    ),
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={1}
                                >
                                    <LocationOnRounded
                                        color="success"
                                        fontSize="small"
                                    />

                                    <Box
                                        sx={{
                                            flex: 1,
                                            minWidth: 0,
                                        }}
                                    >
                                        <Typography
                                            variant="caption"
                                            fontWeight={800}
                                            color="success.main"
                                        >
                                            Selected warehouse area
                                        </Typography>

                                        <Typography
                                            variant="body2"
                                            fontWeight={700}
                                            sx={{
                                                overflowWrap:
                                                    "anywhere",
                                            }}
                                        >
                                            {
                                                selectedArea.code
                                            }

                                            {
                                                getAreaName(
                                                    selectedArea
                                                )
                                                    ? ` · ${getAreaName(selectedArea)}`
                                                    : ""
                                            }
                                        </Typography>
                                    </Box>

                                    <CheckCircleOutlineRounded
                                        color="success"
                                        fontSize="small"
                                    />
                                </Stack>
                            </Box>
                        )}


                        {/* =================================
                            21. MISSING MASTER DATA WARNING
                            ================================= */}

                        {missingArea && (
                            <Box
                                sx={{
                                    p: 1,
                                    borderRadius: 1.5,
                                    border: "1px solid",

                                    borderColor: alpha(
                                        theme.palette.warning.main,
                                        0.3
                                    ),

                                    bgcolor: alpha(
                                        theme.palette.warning.main,
                                        0.06
                                    ),
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="flex-start"
                                    spacing={1}
                                >
                                    <InfoOutlined
                                        color="warning"
                                        fontSize="small"
                                    />

                                    <Box>
                                        <Typography
                                            variant="caption"
                                            fontWeight={800}
                                            color="warning.main"
                                        >
                                            Area record unavailable
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            sx={{
                                                display: "block",
                                            }}
                                        >
                                            The stored area code
                                            has been preserved.
                                            Verify the warehouse
                                            area master data
                                            before saving.
                                        </Typography>
                                    </Box>
                                </Stack>
                            </Box>
                        )}


                        {/* =================================
                            22. AREA MASTER DATA COUNT
                            ================================= */}

                        {showAreaCount && (
                            <Stack
                                direction="row"
                                alignItems="center"
                                justifyContent="space-between"
                                spacing={1}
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
                                            fontSize: 14,
                                            color:
                                                "text.secondary",
                                        }}
                                    />

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {
                                            areaIndex.length.toLocaleString(
                                                "en-US"
                                            )
                                        }

                                        {
                                            areaIndex.length === 1
                                                ? " warehouse area"
                                                : " warehouse areas"
                                        }
                                    </Typography>
                                </Stack>

                                {areaIndex.length >
                                    safeResultLimit && (
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Up to {
                                            safeResultLimit
                                        } results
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