import { useState } from "react";

import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    Container,
    Divider,
    MenuItem,
    Paper,
    Slider,
    Stack,
    Tab,
    Tabs,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from "@mui/material";

import CheckCircleOutlineRounded
    from "@mui/icons-material/CheckCircleOutlineRounded";

import WarehouseRounded
    from "@mui/icons-material/WarehouseRounded";

import CalculateRounded
    from "@mui/icons-material/CalculateRounded";

import BusinessRounded
    from "@mui/icons-material/BusinessRounded";

import { Link as RouterLink } from "react-router";

import {
    BRAND,
    plans,
    academyPlan,
    professionalServices,
    pricingBenchmarks,
    formatMoney,
    calculateOwnershipCost,
    calculateCompetitiveQuote,
    calculateEnterpriseROI,
} from "./seoPages";

// ======================================================
// SHARED COMPONENTS
// ======================================================

function NumberInput({
    label,
    value,
    onChange,
    maximum = 1000000000,
}: {
    label: string;
    value: number;
    onChange: (value: number) => void;
    maximum?: number;
}) {
    return (
        <TextField
            label={label}
            type="number"
            value={value}
            onChange={(event) => {
                const next = Number(event.target.value);

                onChange(
                    Number.isFinite(next)
                        ? Math.min(
                            maximum,
                            Math.max(0, next)
                        )
                        : 0
                );
            }}
            fullWidth
            size="small"
        />
    );
}

function Metric({
    label,
    value,
    positive = false,
}: {
    label: string;
    value: string;
    positive?: boolean;
}) {
    return (
        <Paper
            variant="outlined"
            sx={{
                p: 3,
                borderRadius: 3,
                height: "100%",
            }}
        >
            <Typography
                variant="body2"
                color="text.secondary"
                fontWeight={600}
            >
                {label}
            </Typography>

            <Typography
                variant="h4"
                fontWeight={900}
                color={
                    positive
                        ? "success.main"
                        : "text.primary"
                }
                sx={{
                    mt: 1,
                    overflowWrap: "anywhere",
                }}
            >
                {value}
            </Typography>
        </Paper>
    );
}

function FeatureItem({
    children,
}: {
    children: string;
}) {
    return (
        <Stack
            direction="row"
            spacing={1}
            alignItems="flex-start"
        >
            <CheckCircleOutlineRounded
                sx={{
                    fontSize: 18,
                    color: "success.main",
                    mt: 0.2,
                }}
            />

            <Typography variant="body2">
                {children}
            </Typography>
        </Stack>
    );
}

// ======================================================
// ENTERPRISE PLAN CARDS
// ======================================================

export function EnterprisePlans() {
    const [annual, setAnnual] = useState(true);

    return (
        <Stack spacing={4}>
            <Box textAlign="center">
                <Chip
                    label="ENTERPRISE LICENSING"
                    color="primary"
                    variant="outlined"
                />

                <Typography
                    component="h2"
                    variant="h3"
                    fontWeight={900}
                    sx={{ mt: 2 }}
                >
                    Enterprise power.
                    Transparent pricing.
                </Typography>

                <Typography
                    color="text.secondary"
                    sx={{
                        mt: 2,
                        maxWidth: 750,
                        mx: "auto",
                    }}
                >
                    EASY WMS is designed to make warehouse
                    management more accessible without
                    compromising enterprise ambitions.
                </Typography>
            </Box>

            <Alert severity="info">
                Indicative target pricing for validated
                enterprise deployments. Final quotations
                depend on facilities, users, transaction
                volumes, integrations and support requirements.
                Planned capabilities are not currently
                guaranteed to be available.
            </Alert>

            <Stack
                direction="row"
                justifyContent="center"
                spacing={1}
            >
                <Button
                    variant={
                        annual ? "contained" : "outlined"
                    }
                    onClick={() => setAnnual(true)}
                >
                    Annual contract
                </Button>

                <Button
                    variant={
                        !annual ? "contained" : "outlined"
                    }
                    onClick={() => setAnnual(false)}
                >
                    Monthly equivalent
                </Button>
            </Stack>

            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: {
                        xs: "1fr",
                        md: "repeat(2, 1fr)",
                    },
                    gap: 3,
                }}
            >
                {plans.map((plan) => (
                    <Card
                        key={plan.id}
                        variant="outlined"
                        sx={{
                            borderRadius: 4,
                            borderWidth:
                                plan.recommended ? 2 : 1,
                            borderColor:
                                plan.recommended
                                    ? "primary.main"
                                    : "divider",
                        }}
                    >
                        <CardContent sx={{ p: 3 }}>
                            <Stack spacing={2.5}>
                                {plan.recommended && (
                                    <Chip
                                        label="Distribution centers & 3PLs"
                                        color="primary"
                                        sx={{
                                            alignSelf: "flex-start",
                                        }}
                                    />
                                )}

                                <Typography
                                    variant="h5"
                                    fontWeight={900}
                                >
                                    {plan.name}
                                </Typography>

                                <Typography
                                    color="text.secondary"
                                    variant="body2"
                                >
                                    {plan.description}
                                </Typography>

                                <Box>
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        Starting at
                                    </Typography>

                                    <Typography
                                        variant="h3"
                                        fontWeight={900}
                                        color="primary.main"
                                    >
                                        {formatMoney(
                                            annual
                                                ? plan.annualPrice
                                                : plan.price
                                        )}
                                    </Typography>

                                    <Typography
                                        color="text.secondary"
                                    >
                                        {annual
                                            ? "per year"
                                            : "per month equivalent"}
                                    </Typography>
                                </Box>

                                <Divider />

                                <Typography fontWeight={700}>
                                    Implementation from{" "}
                                    {formatMoney(
                                        plan.implementation
                                    )}
                                </Typography>

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    First-year starting cost:{" "}
                                    {formatMoney(
                                        plan.annualPrice +
                                        plan.implementation
                                    )}
                                </Typography>

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    {plan.contract}
                                </Typography>

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    {plan.facilities}
                                </Typography>

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    {plan.users}
                                </Typography>

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    {plan.support}
                                </Typography>

                                <Divider />

                                <Typography fontWeight={800}>
                                    Proposed package capabilities
                                </Typography>

                                {plan.features.map((feature) => (
                                    <FeatureItem key={feature}>
                                        {feature}
                                    </FeatureItem>
                                ))}

                                <Divider />

                                <Typography fontWeight={800}>
                                    Planned advanced capabilities
                                </Typography>

                                {plan.plannedFeatures.map(
                                    (feature) => (
                                        <Stack
                                            key={feature}
                                            direction="row"
                                            spacing={1}
                                            alignItems="center"
                                        >
                                            <Chip
                                                label="Planned"
                                                size="small"
                                                color="warning"
                                                variant="outlined"
                                            />

                                            <Typography
                                                variant="body2"
                                            >
                                                {feature}
                                            </Typography>
                                        </Stack>
                                    )
                                )}

                                <Button
                                    component={RouterLink}
                                    to={`/register?plan=${plan.id}`}
                                    variant="contained"
                                    size="large"
                                    fullWidth
                                >
                                    Express interest
                                </Button>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    textAlign="center"
                                >
                                    Registration does not create
                                    a paid enterprise contract.
                                </Typography>
                            </Stack>
                        </CardContent>
                    </Card>
                ))}
            </Box>

            <Paper
                variant="outlined"
                sx={{
                    p: 4,
                    borderRadius: 4,
                }}
            >
                <Stack spacing={2}>
                    <Chip
                        label="FREE EDUCATION"
                        color="success"
                        sx={{
                            alignSelf: "flex-start",
                        }}
                    />

                    <Typography
                        variant="h4"
                        fontWeight={900}
                    >
                        {academyPlan.name}
                    </Typography>

                    <Typography color="text.secondary">
                        {academyPlan.description}
                    </Typography>

                    <Box
                        sx={{
                            display: "grid",
                            gridTemplateColumns: {
                                xs: "1fr",
                                md: "1fr 1fr",
                            },
                            gap: 2,
                        }}
                    >
                        {academyPlan.features.map(
                            (feature) => (
                                <FeatureItem key={feature}>
                                    {feature}
                                </FeatureItem>
                            )
                        )}
                    </Box>

                    <Button
                        component={RouterLink}
                        to={academyPlan.href}
                        variant="outlined"
                    >
                        Start learning for free
                    </Button>
                </Stack>
            </Paper>
        </Stack>
    );
}

// ======================================================
// TOTAL COST OF OWNERSHIP + ROI
// ======================================================

export function EnterpriseCostCalculator() {
    const [planId, setPlanId] =
        useState("enterprise");

    const selectedPlan =
        plans.find((plan) => plan.id === planId) ??
        plans[2];

    const [employees, setEmployees] =
        useState(500);

    const [laborCost, setLaborCost] =
        useState(25);

    const [minutesSaved, setMinutesSaved] =
        useState(15);

    const [workingDays, setWorkingDays] =
        useState(22);

    const [realization, setRealization] =
        useState(70);

    const [otherSavings, setOtherSavings] =
        useState(0);

    const [implementation, setImplementation] =
        useState(selectedPlan.implementation);

    const [monthlyLicense, setMonthlyLicense] =
        useState(selectedPlan.price);

    const [integration, setIntegration] =
        useState(0);

    const [migration, setMigration] =
        useState(0);

    const [training, setTraining] =
        useState(0);

    const [videoSetup, setVideoSetup] =
        useState(0);

    const [videoStorage, setVideoStorage] =
        useState(0);

    const [support, setSupport] =
        useState(0);

    const [otherMonthly, setOtherMonthly] =
        useState(0);

    const [annualIncrease, setAnnualIncrease] =
        useState(0);

    const [years, setYears] =
        useState(3);

    function changePlan(id: string) {
        const next = plans.find(
            (plan) => plan.id === id
        );

        if (!next) return;

        setPlanId(next.id);
        setImplementation(next.implementation);
        setMonthlyLicense(next.price);
    }

    const costInputs = {
        monthlyLicense,
        implementation,
        integration,
        migration,
        training,
        videoSetup,
        monthlyVideoStorage: videoStorage,
        monthlySupport: support,
        monthlyOtherCosts: otherMonthly,
        annualIncreasePercent: annualIncrease,
    };

    const costs = calculateOwnershipCost(
        costInputs,
        years
    );

    const threeYearCost =
        calculateOwnershipCost(
            costInputs,
            3
        ).totalCost;

    const fiveYearCost =
        calculateOwnershipCost(
            costInputs,
            5
        ).totalCost;

    const roi = calculateEnterpriseROI({
        employees,
        hourlyLaborCost: laborCost,
        minutesSavedDaily: minutesSaved,
        workingDaysMonthly: workingDays,
        realizationPercent: realization,
        annualOtherSavings: otherSavings,
        firstYearCost: costs.firstYearCost,
        annualRecurringCost: costs.annualRecurring,
    });

    return (
        <Paper
            variant="outlined"
            sx={{
                p: { xs: 2, md: 4 },
                borderRadius: 4,
            }}
        >
            <Stack spacing={4}>
                <Box>
                    <Typography
                        variant="h4"
                        fontWeight={900}
                    >
                        Enterprise ROI & Ownership Costs
                    </Typography>

                    <Typography
                        color="text.secondary"
                        sx={{ mt: 1 }}
                    >
                        Calculate the complete cost of
                        deploying EASY WMS and estimate
                        its potential operational value.
                    </Typography>
                </Box>

                <TextField
                    select
                    label="Enterprise package"
                    value={planId}
                    onChange={(event) =>
                        changePlan(event.target.value)
                    }
                    fullWidth
                >
                    {plans.map((plan) => (
                        <MenuItem
                            key={plan.id}
                            value={plan.id}
                        >
                            {plan.name} —{" "}
                            {formatMoney(plan.annualPrice)}
                            /year
                        </MenuItem>
                    ))}
                </TextField>

                <Typography
                    variant="h6"
                    fontWeight={800}
                >
                    1. Software and implementation
                </Typography>

                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: {
                            xs: "1fr",
                            sm: "1fr 1fr",
                        },
                        gap: 2,
                    }}
                >
                    <NumberInput
                        label="Monthly license ($)"
                        value={monthlyLicense}
                        onChange={setMonthlyLicense}
                    />

                    <NumberInput
                        label="Implementation ($)"
                        value={implementation}
                        onChange={setImplementation}
                    />

                    <NumberInput
                        label="Additional integrations ($)"
                        value={integration}
                        onChange={setIntegration}
                    />

                    <NumberInput
                        label="Data migration ($)"
                        value={migration}
                        onChange={setMigration}
                    />

                    <NumberInput
                        label="Additional training ($)"
                        value={training}
                        onChange={setTraining}
                    />

                    <NumberInput
                        label="Video infrastructure setup ($)"
                        value={videoSetup}
                        onChange={setVideoSetup}
                    />

                    <NumberInput
                        label="Monthly video storage ($)"
                        value={videoStorage}
                        onChange={setVideoStorage}
                    />

                    <NumberInput
                        label="Additional monthly support ($)"
                        value={support}
                        onChange={setSupport}
                    />

                    <NumberInput
                        label="Other monthly expenses ($)"
                        value={otherMonthly}
                        onChange={setOtherMonthly}
                    />

                    <NumberInput
                        label="Annual cost increase (%)"
                        value={annualIncrease}
                        onChange={setAnnualIncrease}
                        maximum={100}
                    />
                </Box>

                <Alert severity="info">
                    Enter only additional expenses not
                    already included in your implementation
                    or licensing quotation.
                </Alert>

                <TextField
                    select
                    label="Contract evaluation period"
                    value={years}
                    onChange={(event) =>
                        setYears(Number(event.target.value))
                    }
                    fullWidth
                >
                    {[1, 2, 3, 4, 5].map((year) => (
                        <MenuItem
                            key={year}
                            value={year}
                        >
                            {year} year{year > 1 ? "s" : ""}
                        </MenuItem>
                    ))}
                </TextField>

                <Divider />

                <Typography
                    variant="h6"
                    fontWeight={800}
                >
                    2. Warehouse productivity
                </Typography>

                <NumberInput
                    label="Warehouse employees"
                    value={employees}
                    onChange={setEmployees}
                    maximum={100000}
                />

                <NumberInput
                    label="Hourly labor cost ($)"
                    value={laborCost}
                    onChange={setLaborCost}
                    maximum={1000}
                />

                <Box>
                    <Typography fontWeight={700}>
                        Daily minutes saved per employee:{" "}
                        {minutesSaved}
                    </Typography>

                    <Slider
                        value={minutesSaved}
                        min={0}
                        max={120}
                        step={1}
                        onChange={(_, value) =>
                            setMinutesSaved(Number(value))
                        }
                        valueLabelDisplay="auto"
                    />
                </Box>

                <Box>
                    <Typography fontWeight={700}>
                        Working days per month:{" "}
                        {workingDays}
                    </Typography>

                    <Slider
                        value={workingDays}
                        min={1}
                        max={31}
                        step={1}
                        onChange={(_, value) =>
                            setWorkingDays(Number(value))
                        }
                        valueLabelDisplay="auto"
                    />
                </Box>

                <Box>
                    <Typography fontWeight={700}>
                        Productivity realization:{" "}
                        {realization}%
                    </Typography>

                    <Typography
                        variant="body2"
                        color="text.secondary"
                    >
                        Estimate how much recovered employee
                        time creates measurable business value.
                    </Typography>

                    <Slider
                        value={realization}
                        min={0}
                        max={100}
                        step={5}
                        onChange={(_, value) =>
                            setRealization(Number(value))
                        }
                        valueLabelDisplay="auto"
                    />
                </Box>

                <NumberInput
                    label="Other annual operational savings ($)"
                    value={otherSavings}
                    onChange={setOtherSavings}
                />

                <Divider />

                <Typography
                    variant="h6"
                    fontWeight={800}
                >
                    3. Total cost of ownership
                </Typography>

                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: {
                            xs: "1fr",
                            sm: "1fr 1fr",
                        },
                        gap: 2,
                    }}
                >
                    <Metric
                        label="Monthly recurring cost"
                        value={formatMoney(
                            costs.monthlyRecurring
                        )}
                    />

                    <Metric
                        label="Total upfront cost"
                        value={formatMoney(
                            costs.upfrontCost
                        )}
                    />

                    <Metric
                        label="First-year total cost"
                        value={formatMoney(
                            costs.firstYearCost
                        )}
                    />

                    <Metric
                        label="Annual recurring cost"
                        value={formatMoney(
                            costs.annualRecurring
                        )}
                    />

                    <Metric
                        label="Three-year ownership cost"
                        value={formatMoney(
                            threeYearCost
                        )}
                    />

                    <Metric
                        label="Five-year ownership cost"
                        value={formatMoney(
                            fiveYearCost
                        )}
                    />
                </Box>

                <TableContainer
                    component={Paper}
                    variant="outlined"
                >
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>Year</TableCell>

                                <TableCell align="right">
                                    Recurring
                                </TableCell>

                                <TableCell align="right">
                                    Upfront
                                </TableCell>

                                <TableCell align="right">
                                    Total
                                </TableCell>
                            </TableRow>
                        </TableHead>

                        <TableBody>
                            {costs.yearlyCosts.map(
                                (year) => (
                                    <TableRow key={year.year}>
                                        <TableCell>
                                            Year {year.year}
                                        </TableCell>

                                        <TableCell align="right">
                                            {formatMoney(
                                                year.recurring
                                            )}
                                        </TableCell>

                                        <TableCell align="right">
                                            {formatMoney(
                                                year.upfront
                                            )}
                                        </TableCell>

                                        <TableCell align="right">
                                            {formatMoney(
                                                year.total
                                            )}
                                        </TableCell>
                                    </TableRow>
                                )
                            )}

                            <TableRow>
                                <TableCell colSpan={3}>
                                    <strong>
                                        Total contract cost
                                    </strong>
                                </TableCell>

                                <TableCell align="right">
                                    <strong>
                                        {formatMoney(
                                            costs.totalCost
                                        )}
                                    </strong>
                                </TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </TableContainer>

                <Divider />

                <Typography
                    variant="h6"
                    fontWeight={800}
                >
                    4. Potential return on investment
                </Typography>

                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: {
                            xs: "1fr",
                            sm: "1fr 1fr",
                        },
                        gap: 2,
                    }}
                >
                    <Metric
                        label="Annual employee hours recovered"
                        value={
                            roi.annualHours.toLocaleString(
                                "en-US",
                                {
                                    maximumFractionDigits: 0,
                                }
                            )
                        }
                    />

                    <Metric
                        label="Annual realized labor value"
                        value={formatMoney(
                            roi.realizedAnnualLaborValue
                        )}
                        positive
                    />

                    <Metric
                        label="Total potential annual benefit"
                        value={formatMoney(
                            roi.annualBenefit
                        )}
                        positive
                    />

                    <Metric
                        label="First-year net value"
                        value={formatMoney(
                            roi.firstYearNetValue
                        )}
                        positive={
                            roi.firstYearNetValue > 0
                        }
                    />

                    <Metric
                        label="First-year potential ROI"
                        value={
                            roi.roi === null
                                ? "N/A"
                                : `${roi.roi.toFixed(1)}%`
                        }
                        positive={
                            roi.roi !== null &&
                            roi.roi > 0
                        }
                    />

                    <Metric
                        label="Daily break-even minutes per employee"
                        value={
                            roi.breakEvenMinutes === null
                                ? "N/A"
                                : `${roi.breakEvenMinutes.toFixed(2)} min`
                        }
                    />

                    <Metric
                        label="Estimated implementation payback"
                        value={
                            roi.paybackMonths === null
                                ? "Not reached"
                                : `${roi.paybackMonths.toFixed(1)} months`
                        }
                    />

                    <Metric
                        label="Annual net value at initial recurring cost"
                        value={formatMoney(
                            roi.annualNetValue
                        )}
                        positive={
                            roi.annualNetValue > 0
                        }
                    />
                </Box>

                <Alert
                    severity={
                        roi.firstYearNetValue >= 0
                            ? "success"
                            : "warning"
                    }
                >
                    {roi.firstYearNetValue >= 0
                        ? "Under these assumptions, the estimated first-year benefit covers the projected first-year cost."
                        : "Under these assumptions, the estimated first-year benefit does not cover the projected first-year cost."}
                </Alert>

                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    Illustrative financial estimates only.
                    Recovered labor time is not necessarily
                    cash savings. Actual benefits require
                    measured customer results. Taxes,
                    financing, discount rates and unlisted
                    expenses are excluded.
                </Typography>
            </Stack>
        </Paper>
    );
}

// ======================================================
// COMPETITOR QUOTATION COMPARISON
// ======================================================

export function CompetitiveQuoteCalculator() {
    const [competitor, setCompetitor] =
        useState("Blue Yonder / JDA");

    const [annualLicense, setAnnualLicense] =
        useState(600000);

    const [competitorSetup, setCompetitorSetup] =
        useState(200000);

    const [competitorOther, setCompetitorOther] =
        useState(0);

    const [discount, setDiscount] =
        useState(30);

    const [easySetup, setEasySetup] =
        useState(150000);

    const [easyOther, setEasyOther] =
        useState(0);

    const [years, setYears] =
        useState(3);

    const quote = calculateCompetitiveQuote({
        competitorAnnualLicense: annualLicense,
        competitorImplementation: competitorSetup,
        competitorAnnualOtherCosts: competitorOther,
        targetDiscount: discount,
        easyImplementation: easySetup,
        easyAnnualOtherCosts: easyOther,
        years,
    });

    const maxCost = Math.max(
        quote.competitorTotal,
        quote.easyTotal,
        1
    );

    return (
        <Paper
            variant="outlined"
            sx={{
                p: { xs: 2, md: 4 },
                borderRadius: 4,
            }}
        >
            <Stack spacing={3}>
                <Typography
                    variant="h4"
                    fontWeight={900}
                >
                    Compare Enterprise WMS Quotations
                </Typography>

                <Typography color="text.secondary">
                    Compare your actual enterprise WMS
                    proposal against a hypothetical
                    EASY WMS quotation.
                </Typography>

                <Alert severity="info">
                    The default values are illustrative
                    customer quotation assumptions, not
                    published competitor prices.
                </Alert>

                <TextField
                    select
                    label="Compare against"
                    value={competitor}
                    onChange={(event) =>
                        setCompetitor(event.target.value)
                    }
                    fullWidth
                >
                    {pricingBenchmarks.map((vendor) => (
                        <MenuItem
                            key={vendor.name}
                            value={vendor.name}
                        >
                            {vendor.name}
                        </MenuItem>
                    ))}
                </TextField>

                <NumberInput
                    label={`${competitor} annual license ($)`}
                    value={annualLicense}
                    onChange={setAnnualLicense}
                />

                <NumberInput
                    label="Competitor implementation ($)"
                    value={competitorSetup}
                    onChange={setCompetitorSetup}
                />

                <NumberInput
                    label="Competitor additional annual costs ($)"
                    value={competitorOther}
                    onChange={setCompetitorOther}
                />

                <Box>
                    <Typography fontWeight={800}>
                        EASY WMS target license discount:{" "}
                        {discount}%
                    </Typography>

                    <Slider
                        value={discount}
                        min={0}
                        max={50}
                        step={5}
                        marks={[
                            { value: 20, label: "20%" },
                            { value: 30, label: "30%" },
                            { value: 35, label: "35%" },
                        ]}
                        onChange={(_, value) =>
                            setDiscount(Number(value))
                        }
                        valueLabelDisplay="auto"
                    />
                </Box>

                <NumberInput
                    label="EASY WMS implementation ($)"
                    value={easySetup}
                    onChange={setEasySetup}
                />

                <NumberInput
                    label="EASY WMS additional annual costs ($)"
                    value={easyOther}
                    onChange={setEasyOther}
                />

                <TextField
                    select
                    label="Contract duration"
                    value={years}
                    onChange={(event) =>
                        setYears(Number(event.target.value))
                    }
                    fullWidth
                >
                    {[1, 2, 3, 4, 5].map((year) => (
                        <MenuItem
                            key={year}
                            value={year}
                        >
                            {year} year{year > 1 ? "s" : ""}
                        </MenuItem>
                    ))}
                </TextField>

                <Divider />

                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: {
                            xs: "1fr",
                            sm: "1fr 1fr",
                        },
                        gap: 2,
                    }}
                >
                    <Metric
                        label="EASY WMS annual license"
                        value={formatMoney(
                            quote.easyAnnualLicense
                        )}
                    />

                    <Metric
                        label="Monthly equivalent"
                        value={formatMoney(
                            quote.easyMonthlyLicense
                        )}
                    />

                    <Metric
                        label="Annual license savings"
                        value={formatMoney(
                            quote.annualLicenseSavings
                        )}
                        positive
                    />

                    <Metric
                        label="Total potential contract savings"
                        value={formatMoney(
                            quote.totalSavings
                        )}
                        positive={
                            quote.totalSavings > 0
                        }
                    />
                </Box>

                <Divider />

                {[
                    {
                        name: competitor,
                        value: quote.competitorTotal,
                        color: "grey.500",
                    },
                    {
                        name: BRAND.name,
                        value: quote.easyTotal,
                        color: "primary.main",
                    },
                ].map((item) => (
                    <Box key={item.name}>
                        <Stack
                            direction="row"
                            justifyContent="space-between"
                            spacing={2}
                            sx={{ mb: 1 }}
                        >
                            <Typography fontWeight={700}>
                                {item.name}
                            </Typography>

                            <Typography fontWeight={800}>
                                {formatMoney(item.value)}
                            </Typography>
                        </Stack>

                        <Box
                            sx={{
                                height: 24,
                                borderRadius: 2,
                                bgcolor: "action.hover",
                                overflow: "hidden",
                            }}
                        >
                            <Box
                                sx={{
                                    width: `${
                                        item.value /
                                        maxCost *
                                        100
                                    }%`,
                                    height: "100%",
                                    bgcolor: item.color,
                                    borderRadius: 2,
                                    transition: "width 250ms",
                                }}
                            />
                        </Box>
                    </Box>
                ))}

                <Metric
                    label={`${years}-year ownership cost difference`}
                    value={
                        quote.savingsPercent === null
                            ? "N/A"
                            : `${
                                Math.abs(
                                    quote.savingsPercent
                                ).toFixed(1)
                            }% ${
                                quote.savingsPercent >= 0
                                    ? "lower"
                                    : "higher"
                            }`
                    }
                    positive={
                        quote.totalSavings > 0
                    }
                />

                <Alert severity="warning">
                    This calculator is not a binding
                    quotation. Compare equivalent product
                    capabilities, facilities, support,
                    transaction volumes and service
                    commitments. EASY WMS must validate
                    the requested deployment before
                    confirming commercial terms.
                </Alert>
            </Stack>
        </Paper>
    );
}

// ======================================================
// PROFESSIONAL SERVICES
// ======================================================

export function EnterpriseServices() {
    return (
        <Stack spacing={3}>
            <Typography
                variant="h4"
                fontWeight={900}
            >
                Implementation & Professional Services
            </Typography>

            <Typography color="text.secondary">
                Enterprise warehouse implementations
                require different levels of configuration,
                integration, training and technical support.
            </Typography>

            <TableContainer
                component={Paper}
                variant="outlined"
                sx={{ borderRadius: 3 }}
            >
                <Table sx={{ minWidth: 650 }}>
                    <TableHead>
                        <TableRow>
                            <TableCell>
                                <strong>Service</strong>
                            </TableCell>

                            <TableCell align="right">
                                <strong>Starting at</strong>
                            </TableCell>

                            <TableCell align="right">
                                <strong>Indicative upper range</strong>
                            </TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {professionalServices.map(
                            (service) => (
                                <TableRow
                                    key={service.id}
                                    hover
                                >
                                    <TableCell>
                                        <Typography
                                            fontWeight={700}
                                        >
                                            {service.name}
                                        </Typography>

                                        <Typography
                                            variant="body2"
                                            color="text.secondary"
                                        >
                                            {service.description}
                                        </Typography>

                                        <Chip
                                            size="small"
                                            variant="outlined"
                                            label={
                                                service.recurring
                                                    ? "Recurring"
                                                    : "Project-based"
                                            }
                                            sx={{ mt: 1 }}
                                        />
                                    </TableCell>

                                    <TableCell align="right">
                                        {formatMoney(
                                            service.minimum
                                        )}
                                    </TableCell>

                                    <TableCell align="right">
                                        {formatMoney(
                                            service.maximum
                                        )}
                                    </TableCell>
                                </TableRow>
                            )
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Alert severity="info">
                These are proposed service pricing ranges.
                Availability and final costs depend on
                technical discovery, integration feasibility
                and customer requirements.
            </Alert>
        </Stack>
    );
}

// ======================================================
// MAIN ENTERPRISE PRICING EXPERIENCE
// ======================================================

export default function EnterprisePricing() {
    const [tab, setTab] = useState(0);

    return (
        <Container
            maxWidth="lg"
            sx={{ py: 5 }}
        >
            <Stack spacing={5}>
                <Box
                    sx={{
                        textAlign: "center",
                        py: { xs: 4, md: 7 },
                    }}
                >
                    <WarehouseRounded
                        sx={{
                            fontSize: 60,
                            color: "primary.main",
                        }}
                    />

                    <Typography
                        component="h1"
                        fontWeight={900}
                        sx={{
                            fontSize: {
                                xs: "2.5rem",
                                md: "4rem",
                            },
                            letterSpacing: "-0.04em",
                        }}
                    >
                        EASY WMS Enterprise Pricing
                    </Typography>

                    <Typography
                        variant="h6"
                        color="text.secondary"
                        sx={{
                            maxWidth: 800,
                            mx: "auto",
                            mt: 2,
                        }}
                    >
                        Enterprise warehouse intelligence.
                        Designed for everyone.
                    </Typography>

                    <Typography
                        color="text.secondary"
                        sx={{
                            maxWidth: 750,
                            mx: "auto",
                            mt: 2,
                        }}
                    >
                        Evaluate licensing, implementation,
                        warehouse productivity and total
                        ownership costs before choosing
                        your enterprise solution.
                    </Typography>
                </Box>

                <Paper
                    variant="outlined"
                    sx={{
                        borderRadius: 3,
                        overflow: "hidden",
                    }}
                >
                    <Tabs
                        value={tab}
                        onChange={(_, value) =>
                            setTab(value)
                        }
                        variant="scrollable"
                        scrollButtons="auto"
                    >
                        <Tab
                            icon={<BusinessRounded />}
                            iconPosition="start"
                            label="Enterprise plans"
                        />

                        <Tab
                            icon={<CalculateRounded />}
                            iconPosition="start"
                            label="ROI & ownership costs"
                        />

                        <Tab label="Compare quotations" />

                        <Tab label="Professional services" />
                    </Tabs>
                </Paper>

                {tab === 0 && <EnterprisePlans />}

                {tab === 1 && (
                    <EnterpriseCostCalculator />
                )}

                {tab === 2 && (
                    <CompetitiveQuoteCalculator />
                )}

                {tab === 3 && (
                    <EnterpriseServices />
                )}

                <Divider />

                <Paper
                    sx={{
                        p: { xs: 3, md: 6 },
                        borderRadius: 4,
                        textAlign: "center",
                        bgcolor: "primary.main",
                        color: "primary.contrastText",
                    }}
                >
                    <Typography
                        variant="h4"
                        fontWeight={900}
                    >
                        See your warehouse.
                        Understand everything.
                    </Typography>

                    <Typography sx={{ my: 3 }}>
                        Discover a simpler approach to
                        enterprise warehouse intelligence.
                    </Typography>

                    <Button
                        component={RouterLink}
                        to="/register"
                        variant="contained"
                        sx={{
                            bgcolor: "white",
                            color: "primary.main",
                            "&:hover": {
                                bgcolor: "#E2E8F0",
                            },
                        }}
                    >
                        Create your workspace
                    </Button>
                </Paper>
            </Stack>
        </Container>
    );
}