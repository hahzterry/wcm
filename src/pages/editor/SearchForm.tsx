import {
    Alert,
    Box,
    Button,
    Chip,
    Divider,
    LinearProgress,
    Paper,
    Stack,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import {
    SearchRounded,
    WarehouseRounded,
    LocationOnRounded,
    LayersRounded,
    CheckCircleOutlineRounded,
    BlockRounded,
    RestartAltRounded,
    FilterAltRounded,
    InfoOutlined,
    GridViewRounded,
} from "@mui/icons-material";

import {
    useForm,
    FormProvider,
    useWatch,
} from "react-hook-form";

import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

import {
    useEffect,
    useMemo,
    useRef,
    type ReactNode,
} from "react";

import { AreaAutocomplete } from "../../components/AreaAutocomplete";
import { LocationAutocomplete } from "../../components/LocationAutocomplete";

import type { LocationModel } from "../../types/location";


/* =========================================================
   WCM INTELLIGENCE
   WAREHOUSE LOCATION FINDER

   - English localization
   - Live location filtering
   - Warehouse area intelligence
   - Location availability statistics
   - Active filter management
   - Duplicate notification prevention
   - Dark mode support
   ========================================================= */

const MAX_CODE_LENGTH = 50;

const schema = yup.object({
    areaCode: yup
        .string()
        .max(
            MAX_CODE_LENGTH,
            "Area codes cannot exceed 50 characters."
        )
        .default(""),

    locationCode: yup
        .string()
        .max(
            MAX_CODE_LENGTH,
            "Location codes cannot exceed 50 characters."
        )
        .default(""),
}).required();

type FormValues = yup.InferType<typeof schema>;

interface Props {
    locations: LocationModel[];

    notify: (
        areaCode: string,
        locationCode: string
    ) => void;
}

interface MetricProps {
    label: string;
    value: number;
    icon: ReactNode;
    color: string;
}

interface FilterValues {
    areaCode: string;
    locationCode: string;
}

const DEFAULT_VALUES: FormValues = {
    areaCode: "",
    locationCode: "",
};


/* =========================================================
   DISPLAY UTILITIES
   ========================================================= */

function formatNumber(value: number): string {
    return new Intl.NumberFormat("en-US").format(value);
}

function normalizeCode(value: unknown): string {
    return typeof value === "string" ? value : "";
}


/* =========================================================
   LOCATION METRIC CARD
   ========================================================= */

function LocationMetric({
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
                p: 1.25,
                minWidth: 0,
                borderRadius: 2,
                borderColor: alpha(color, 0.2),
                bgcolor: alpha(color, 0.035),
            }}
        >
            <Stack spacing={0.75}>
                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        color,
                    }}
                >
                    {icon}
                </Box>

                <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={650}
                >
                    {label}
                </Typography>

                <Typography
                    variant="h6"
                    color={color}
                    fontWeight={800}
                    sx={{
                        lineHeight: 1.2,
                        fontVariantNumeric: "tabular-nums",
                        overflowWrap: "anywhere",
                    }}
                >
                    {formatNumber(value)}
                </Typography>
            </Stack>
        </Paper>
    );
}


/* =========================================================
   MAIN WAREHOUSE LOCATION SEARCH FORM
   ========================================================= */

export function SearchForm({
    locations,
    notify,
}: Props) {
    const theme = useTheme();

    const darkMode = theme.palette.mode === "dark";

    const colors = {
        primary: darkMode ? "#60A5FA" : "#2563EB",
        location: darkMode ? "#C4B5FD" : "#7C3AED",
        success: darkMode ? "#34D399" : "#059669",
        warning: darkMode ? "#FBBF24" : "#B45309",
        error: darkMode ? "#F87171" : "#DC2626",
        neutral: darkMode ? "#CBD5E1" : "#475569",
        background: darkMode ? "#0B1220" : "#F8FAFC",
    };


    /* =====================================================
       FORM CONFIGURATION
       ===================================================== */

    const methods = useForm<FormValues>({
        resolver: yupResolver(schema),
        mode: "onChange",
        reValidateMode: "onChange",
        defaultValues: DEFAULT_VALUES,
    });

    const {
        control,
        reset,
        setValue,
        formState: { errors },
    } = methods;

    const watchedAreaCode = useWatch({
        control,
        name: "areaCode",
    });

    const watchedLocationCode = useWatch({
        control,
        name: "locationCode",
    });

    const areaCode = normalizeCode(watchedAreaCode);

    const locationCode = normalizeCode(
        watchedLocationCode
    );

    const filtersValid =
        areaCode.length <= MAX_CODE_LENGTH &&
        locationCode.length <= MAX_CODE_LENGTH;

    const hasActiveFilters =
        areaCode !== "" || locationCode !== "";

    const activeFilterCount =
        Number(areaCode !== "") +
        Number(locationCode !== "");


    /* =====================================================
       NOTIFICATION MANAGEMENT

       Preserve the original callback contract while
       preventing repeated notifications for unchanged
       filter values.
       ===================================================== */

    const lastNotification =
        useRef<FilterValues | null>(null);

    useEffect(() => {
        if (!filtersValid) {
            return;
        }

        const previous = lastNotification.current;

        if (
            previous?.areaCode === areaCode &&
            previous?.locationCode === locationCode
        ) {
            return;
        }

        lastNotification.current = {
            areaCode,
            locationCode,
        };

        notify(areaCode, locationCode);
    }, [
        areaCode,
        locationCode,
        filtersValid,
        notify,
    ]);


    /* =====================================================
       WAREHOUSE LOCATION INDEX
       ===================================================== */

    const locationIndex = useMemo(() => {
        const areas = new Set<string>();

        let enabledCount = 0;
        let disabledCount = 0;

        for (const location of locations) {
            if (location.areaCode) {
                areas.add(location.areaCode);
            }

            if (location.enabled) {
                enabledCount += 1;
            } else {
                disabledCount += 1;
            }
        }

        return {
            total: locations.length,
            areas: areas.size,
            enabled: enabledCount,
            disabled: disabledCount,
        };
    }, [locations]);


    /* =====================================================
       AREA-SPECIFIC LOCATION OPTIONS

       Restrict the location dropdown to the selected
       warehouse area.
       ===================================================== */

    const areaLocations = useMemo(() => {
        if (!areaCode) {
            return locations;
        }

        return locations.filter(
            (location) =>
                location.areaCode === areaCode
        );
    }, [locations, areaCode]);


    /* =====================================================
       LIVE LOCATION FILTERING

       Preserve exact area and location code matching.
       ===================================================== */

    const matchingLocations = useMemo(() => {
        return areaLocations.filter(
            (location) =>
                !locationCode ||
                location.code === locationCode
        );
    }, [areaLocations, locationCode]);


    /* =====================================================
       FILTERED LOCATION STATISTICS
       ===================================================== */

    const matchingStatistics = useMemo(() => {
        let enabled = 0;
        let disabled = 0;

        const areas = new Set<string>();

        for (const location of matchingLocations) {
            if (location.enabled) {
                enabled += 1;
            } else {
                disabled += 1;
            }

            if (location.areaCode) {
                areas.add(location.areaCode);
            }
        }

        return {
            total: matchingLocations.length,
            enabled,
            disabled,
            areas: areas.size,
        };
    }, [matchingLocations]);

    const matchingPercentage =
        locationIndex.total > 0
            ? Math.round(
                (
                    matchingStatistics.total /
                    locationIndex.total
                ) * 100
            )
            : 0;


    /* =====================================================
       LOCATION FILTER CONFLICT DETECTION
       ===================================================== */

    const locationFilterConflict =
        Boolean(areaCode) &&
        Boolean(locationCode) &&
        !areaLocations.some(
            (location) =>
                location.code === locationCode
        );

    const selectedAreaExists =
        !areaCode ||
        locations.some(
            (location) =>
                location.areaCode === areaCode
        );

    const selectedLocationExists =
        !locationCode ||
        locations.some(
            (location) =>
                location.code === locationCode
        );


    /* =====================================================
       FILTER MANAGEMENT
       ===================================================== */

    const handleReset = () => {
        reset({
            areaCode: "",
            locationCode: "",
        });
    };

    const handleClearArea = () => {
        setValue("areaCode", "", {
            shouldValidate: true,
            shouldDirty: true,
        });
    };

    const handleClearLocation = () => {
        setValue("locationCode", "", {
            shouldValidate: true,
            shouldDirty: true,
        });
    };


    /* =====================================================
       RESULT STATUS
       ===================================================== */

    const resultColor =
        !filtersValid
            ? colors.error
            : matchingStatistics.total > 0
                ? colors.success
                : colors.warning;


    /* =====================================================
       MAIN INTERFACE
       ===================================================== */

    return (
        <FormProvider {...methods}>
            <Box
                component="form"
                noValidate
                aria-label="Warehouse location search"
                onSubmit={(event) => {
                    event.preventDefault();
                }}
                sx={{
                    width: "100%",
                    minWidth: 0,
                }}
            >
                <Stack spacing={1.75}>

                    {/* LOCATION FINDER HEADER */}

                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={1.25}
                    >
                        <Box
                            sx={{
                                width: 42,
                                height: 42,
                                flexShrink: 0,
                                display: "grid",
                                placeItems: "center",
                                borderRadius: 2,
                                color: colors.primary,
                                bgcolor: alpha(
                                    colors.primary,
                                    0.1
                                ),
                            }}
                        >
                            <SearchRounded />
                        </Box>

                        <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography
                                variant="subtitle1"
                                fontWeight={800}
                                sx={{ lineHeight: 1.3 }}
                            >
                                Location Finder
                            </Typography>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Warehouse location intelligence
                            </Typography>
                        </Box>
                    </Stack>


                    {/* WAREHOUSE LOCATION METRICS */}

                    <Box
                        sx={{
                            display: "grid",
                            gridTemplateColumns:
                                "repeat(2, minmax(0, 1fr))",
                            gap: 1,
                        }}
                    >
                        <LocationMetric
                            label="Total locations"
                            value={locationIndex.total}
                            icon={
                                <WarehouseRounded
                                    fontSize="small"
                                />
                            }
                            color={colors.primary}
                        />

                        <LocationMetric
                            label="Matching locations"
                            value={matchingStatistics.total}
                            icon={
                                <FilterAltRounded
                                    fontSize="small"
                                />
                            }
                            color={colors.location}
                        />

                        <LocationMetric
                            label="Enabled matches"
                            value={matchingStatistics.enabled}
                            icon={
                                <CheckCircleOutlineRounded
                                    fontSize="small"
                                />
                            }
                            color={colors.success}
                        />

                        <LocationMetric
                            label="Disabled matches"
                            value={matchingStatistics.disabled}
                            icon={
                                <BlockRounded
                                    fontSize="small"
                                />
                            }
                            color={colors.error}
                        />
                    </Box>


                    {/* WAREHOUSE AREA SUMMARY */}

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
                            spacing={1}
                        >
                            <LayersRounded
                                fontSize="small"
                                sx={{
                                    color: colors.primary,
                                }}
                            />

                            <Box sx={{ flex: 1 }}>
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    display="block"
                                >
                                    Warehouse areas
                                </Typography>

                                <Typography
                                    variant="body2"
                                    fontWeight={800}
                                >
                                    {formatNumber(
                                        locationIndex.areas
                                    )}{" "}
                                    available in supplied data
                                </Typography>
                            </Box>
                        </Stack>
                    </Paper>

                    <Divider />


                    {/* FILTER SECTION HEADER */}

                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={1}
                    >
                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={0.75}
                        >
                            <FilterAltRounded
                                fontSize="small"
                                color="primary"
                            />

                            <Typography
                                variant="subtitle2"
                                fontWeight={800}
                            >
                                Location filters
                            </Typography>
                        </Stack>

                        <Chip
                            size="small"
                            label={`${activeFilterCount} active`}
                            color={
                                hasActiveFilters
                                    ? "primary"
                                    : "default"
                            }
                            variant="outlined"
                        />
                    </Stack>


                    {/* WAREHOUSE AREA FILTER */}

                    <Stack spacing={0.75}>
                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={0.75}
                        >
                            <LayersRounded
                                fontSize="small"
                                sx={{
                                    color: colors.primary,
                                }}
                            />

                            <Typography
                                variant="caption"
                                fontWeight={750}
                                color="text.secondary"
                            >
                                Warehouse area
                            </Typography>
                        </Stack>

                        <AreaAutocomplete
                            required={false}
                            label="Select warehouse area"
                        />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Filter storage locations by
                            warehouse area.
                        </Typography>

                        {errors.areaCode?.message && (
                            <Typography
                                variant="caption"
                                color="error"
                            >
                                {errors.areaCode.message}
                            </Typography>
                        )}
                    </Stack>


                    {/* STORAGE LOCATION FILTER */}

                    <Stack spacing={0.75}>
                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={0.75}
                        >
                            <LocationOnRounded
                                fontSize="small"
                                sx={{
                                    color: colors.location,
                                }}
                            />

                            <Typography
                                variant="caption"
                                fontWeight={750}
                                color="text.secondary"
                            >
                                Storage location
                            </Typography>
                        </Stack>

                        <LocationAutocomplete
                            required={false}
                            label="Select storage location"
                            locations={areaLocations}
                        />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            {formatNumber(
                                areaLocations.length
                            )}{" "}
                            location options in the current
                            area filter.
                        </Typography>

                        {errors.locationCode?.message && (
                            <Typography
                                variant="caption"
                                color="error"
                            >
                                {errors.locationCode.message}
                            </Typography>
                        )}
                    </Stack>


                    {/* ACTIVE FILTER CHIPS */}

                    {hasActiveFilters && (
                        <Paper
                            variant="outlined"
                            elevation={0}
                            sx={{
                                p: 1.25,
                                borderRadius: 2,
                            }}
                        >
                            <Stack spacing={1}>
                                <Typography
                                    variant="caption"
                                    fontWeight={750}
                                    color="text.secondary"
                                >
                                    Active filters
                                </Typography>

                                <Stack
                                    direction="row"
                                    flexWrap="wrap"
                                    gap={0.75}
                                >
                                    {areaCode && (
                                        <Chip
                                            size="small"
                                            icon={
                                                <LayersRounded />
                                            }
                                            label={`Area: ${areaCode}`}
                                            onDelete={handleClearArea}
                                            sx={{
                                                maxWidth: "100%",
                                                color: colors.primary,
                                                bgcolor: alpha(
                                                    colors.primary,
                                                    0.1
                                                ),
                                                fontWeight: 650,
                                            }}
                                        />
                                    )}

                                    {locationCode && (
                                        <Chip
                                            size="small"
                                            icon={
                                                <LocationOnRounded />
                                            }
                                            label={`Location: ${locationCode}`}
                                            onDelete={
                                                handleClearLocation
                                            }
                                            sx={{
                                                maxWidth: "100%",
                                                color: colors.location,
                                                bgcolor: alpha(
                                                    colors.location,
                                                    0.1
                                                ),
                                                fontWeight: 650,
                                            }}
                                        />
                                    )}
                                </Stack>
                            </Stack>
                        </Paper>
                    )}


                    {/* INVALID FILTER WARNING */}

                    {!filtersValid && (
                        <Alert
                            severity="error"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            Filter codes cannot exceed
                            50 characters.
                        </Alert>
                    )}


                    {/* AREA AVAILABILITY WARNING */}

                    {!selectedAreaExists && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            No supplied locations belong to
                            the selected warehouse area.
                        </Alert>
                    )}


                    {/* LOCATION AVAILABILITY WARNING */}

                    {!selectedLocationExists && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            The selected location is not
                            present in the supplied location
                            records.
                        </Alert>
                    )}


                    {/* CONFLICTING FILTER WARNING */}

                    {locationFilterConflict && (
                        <Alert
                            severity="warning"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                            action={
                                <Button
                                    color="inherit"
                                    size="small"
                                    onClick={
                                        handleClearLocation
                                    }
                                    sx={{
                                        textTransform: "none",
                                    }}
                                >
                                    Clear
                                </Button>
                            }
                        >
                            The selected location does not
                            match the current warehouse area.
                        </Alert>
                    )}


                    {/* FILTER RESULT SUMMARY */}

                    <Paper
                        variant="outlined"
                        elevation={0}
                        sx={{
                            p: 1.5,
                            borderRadius: 2,
                            borderColor: alpha(
                                resultColor,
                                0.25
                            ),
                            bgcolor: alpha(
                                resultColor,
                                0.035
                            ),
                        }}
                    >
                        <Stack spacing={1.25}>
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1}
                            >
                                <GridViewRounded
                                    sx={{
                                        color: resultColor,
                                    }}
                                />

                                <Box sx={{ flex: 1 }}>
                                    <Typography
                                        variant="body2"
                                        fontWeight={800}
                                        color={resultColor}
                                    >
                                        {formatNumber(
                                            matchingStatistics.total
                                        )}{" "}
                                        matching locations
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {formatNumber(
                                            matchingStatistics.areas
                                        )}{" "}
                                        matching warehouse areas
                                    </Typography>
                                </Box>
                            </Stack>

                            <LinearProgress
                                variant="determinate"
                                value={matchingPercentage}
                                aria-label="Percentage of matching locations"
                                sx={{
                                    height: 7,
                                    borderRadius: 10,
                                    bgcolor: alpha(
                                        resultColor,
                                        0.12
                                    ),

                                    "& .MuiLinearProgress-bar": {
                                        bgcolor: resultColor,
                                        borderRadius: 10,
                                    },
                                }}
                            />

                            <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                            >
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Share of supplied locations
                                </Typography>

                                <Typography
                                    variant="caption"
                                    fontWeight={800}
                                    color={resultColor}
                                >
                                    {matchingPercentage}%
                                </Typography>
                            </Stack>

                            <Divider />

                            <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={0.5}
                                >
                                    <CheckCircleOutlineRounded
                                        sx={{
                                            fontSize: 16,
                                            color: colors.success,
                                        }}
                                    />

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Enabled
                                    </Typography>
                                </Stack>

                                <Typography
                                    variant="body2"
                                    fontWeight={800}
                                    color={colors.success}
                                >
                                    {formatNumber(
                                        matchingStatistics.enabled
                                    )}
                                </Typography>
                            </Stack>

                            <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={0.5}
                                >
                                    <BlockRounded
                                        sx={{
                                            fontSize: 16,
                                            color: colors.error,
                                        }}
                                    />

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Disabled
                                    </Typography>
                                </Stack>

                                <Typography
                                    variant="body2"
                                    fontWeight={800}
                                    color={colors.error}
                                >
                                    {formatNumber(
                                        matchingStatistics.disabled
                                    )}
                                </Typography>
                            </Stack>
                        </Stack>
                    </Paper>


                    {/* EMPTY LOCATION STATE */}

                    {locationIndex.total === 0 ? (
                        <Alert
                            severity="info"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            No warehouse locations are
                            currently available in this
                            location list.
                        </Alert>
                    ) : matchingStatistics.total === 0 ? (
                        <Alert
                            severity="warning"
                            variant="outlined"
                            sx={{ borderRadius: 2 }}
                        >
                            No locations match the selected
                            filters. Clear or adjust the
                            filters to continue.
                        </Alert>
                    ) : null}


                    {/* RESET FILTERS */}

                    <Button
                        fullWidth
                        variant="outlined"
                        color="inherit"
                        startIcon={<RestartAltRounded />}
                        disabled={!hasActiveFilters}
                        onClick={handleReset}
                        sx={{
                            borderRadius: 2,
                            textTransform: "none",
                            fontWeight: 750,
                            py: 0.85,
                        }}
                    >
                        Reset filters
                    </Button>


                    {/* OPERATIONAL GUIDANCE */}

                    <Stack
                        direction="row"
                        alignItems="flex-start"
                        spacing={0.75}
                    >
                        <InfoOutlined
                            sx={{
                                fontSize: 16,
                                color: "text.secondary",
                                flexShrink: 0,
                                mt: 0.15,
                            }}
                        />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Filters update the parent
                            location list automatically.
                            Enabled locations are not
                            necessarily empty or available
                            for inventory placement.
                        </Typography>
                    </Stack>

                </Stack>
            </Box>
        </FormProvider>
    );
}