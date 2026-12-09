import {
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

import {
    Accordion,
    AccordionDetails,
    AccordionSummary,
    Alert,
    Box,
    Button,
    Chip,
    Container,
    Divider,
    MenuItem,
    Paper,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import WarehouseRounded from "@mui/icons-material/WarehouseRounded";
import CalculateRounded from "@mui/icons-material/CalculateRounded";
import VideoCameraBackRounded from "@mui/icons-material/VideoCameraBackRounded";
import SchoolRounded from "@mui/icons-material/SchoolRounded";
import SearchRounded from "@mui/icons-material/SearchRounded";
import BusinessRounded from "@mui/icons-material/BusinessRounded";
import TrendingUpRounded from "@mui/icons-material/TrendingUpRounded";
import MapRounded from "@mui/icons-material/MapRounded";
import HubRounded from "@mui/icons-material/HubRounded";
import InfoOutlined from "@mui/icons-material/InfoOutlined";

import {
    useLocation,
    useNavigate,
    useParams,
} from "react-router";

import {
    BRAND,
    plans,
    academyPlan,
    competitors,
    comparisonFeatures,
    comparisonStatistics,
    featureStatusDetails,
    featurePages,
    generalPages,
    competitorPages,
    professionalServices,
    integrationProviders,
    videoUseCases,
    valuePropositions,
    pricingFAQs,
    pricingBenchmarks,
    planOwnershipCosts,
    productDisclosure,
    calculatorDisclosures,
    defaultROIInputs,
    defaultCompetitorQuoteInputs,
    createDefaultCostInputs,
    calculateOwnershipCost,
    calculateEnterpriseROI,
    calculateCompetitiveQuote,
    calculateVideoROI,
    calculateMultiYearROI,
    calculateTrainingSavings,
    getSEOPage,
    createPageMetadata,
    createSoftwareStructuredData,
    createFAQStructuredData,
    formatMoney,
    formatNumber,
    formatPercent,
    type FeatureStatus,
    type ROIInputs,
    type CostInputs,
    type CompetitorQuoteInputs,
    type VideoROIInputs,
    type TrainingSavingsInputs,
    type SEOPageData,
} from "./seoPages";

// ============================================================
// TYPES
// ============================================================

interface MarketingPageProps {
    slug?: string;
}

interface SectionHeadingProps {
    eyebrow?: string;
    title: string;
    description?: string;
    centered?: boolean;
}

interface MetricProps {
    label: string;
    value: string;
    description?: string;
    positive?: boolean;
}

interface NumberInputProps {
    label: string;
    value: number;
    onChange: (value: number) => void;
    min?: number;
    max?: number;
    step?: number;
}

interface CalculatorPanelProps {
    title: string;
    description: string;
    icon?: ReactNode;
    children: ReactNode;
}

// ============================================================
// SHARED STYLES
// ============================================================

const responsiveGrid = {
    display: "grid",
    gridTemplateColumns: {
        xs: "1fr",
        sm: "repeat(2, minmax(0, 1fr))",
    },
    gap: 2,
};

const fourColumnGrid = {
    display: "grid",
    gridTemplateColumns: {
        xs: "1fr",
        sm: "repeat(2, minmax(0, 1fr))",
        lg: "repeat(4, minmax(0, 1fr))",
    },
    gap: 2,
};

const sectionSpacing = {
    py: {
        xs: 6,
        md: 9,
    },
};

// ============================================================
// SHARED COMPONENTS
// ============================================================

function SectionHeading({
    eyebrow,
    title,
    description,
    centered = false,
}: SectionHeadingProps) {
    return (
        <Stack
            spacing={1.5}
            sx={{
                mb: 4,
                maxWidth: 850,
                mx: centered ? "auto" : 0,
                textAlign: centered
                    ? "center"
                    : "left",
            }}
        >
            {eyebrow && (
                <Typography
                    variant="overline"
                    color="primary.main"
                    fontWeight={800}
                    letterSpacing={2}
                >
                    {eyebrow}
                </Typography>
            )}

            <Typography
                component="h2"
                sx={{
                    fontSize: {
                        xs: "1.8rem",
                        md: "2.5rem",
                    },
                    fontWeight: 850,
                    lineHeight: 1.15,
                    letterSpacing: "-0.035em",
                }}
            >
                {title}
            </Typography>

            {description && (
                <Typography
                    color="text.secondary"
                    sx={{
                        fontSize: "1rem",
                        lineHeight: 1.8,
                    }}
                >
                    {description}
                </Typography>
            )}
        </Stack>
    );
}

function Metric({
    label,
    value,
    description,
    positive,
}: MetricProps) {
    return (
        <Paper
            variant="outlined"
            sx={{
                p: 2.5,
                borderRadius: 3,
                minWidth: 0,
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
                sx={{
                    mt: 1,
                    fontSize: {
                        xs: "1.45rem",
                        md: "1.9rem",
                    },
                    fontWeight: 850,
                    overflowWrap: "anywhere",
                    color:
                        positive === undefined
                            ? "text.primary"
                            : positive
                              ? "success.main"
                              : "error.main",
                }}
            >
                {value}
            </Typography>

            {description && (
                <Typography
                    variant="caption"
                    color="text.secondary"
                    display="block"
                    sx={{ mt: 1 }}
                >
                    {description}
                </Typography>
            )}
        </Paper>
    );
}

function NumberInput({
    label,
    value,
    onChange,
    min = 0,
    max,
    step = 1,
}: NumberInputProps) {
    return (
        <TextField
            fullWidth
            size="small"
            type="number"
            label={label}
            value={value}
            onChange={(event) => {
                const parsed = Number(
                    event.target.value
                );

                if (!Number.isFinite(parsed)) {
                    return;
                }

                const next = Math.max(
                    min,
                    parsed
                );

                onChange(
                    max === undefined
                        ? next
                        : Math.min(max, next)
                );
            }}
            slotProps={{
                htmlInput: {
                    min,
                    max,
                    step,
                },
            }}
        />
    );
}

function CalculatorPanel({
    title,
    description,
    icon,
    children,
}: CalculatorPanelProps) {
    const theme = useTheme();

    return (
        <Paper
            variant="outlined"
            sx={{
                borderRadius: 4,
                overflow: "hidden",
            }}
        >
            <Box
                sx={{
                    p: 3,
                    backgroundColor: alpha(
                        theme.palette.primary.main,
                        0.055
                    ),
                }}
            >
                <Stack
                    direction="row"
                    spacing={1.5}
                    alignItems="center"
                >
                    {icon}

                    <Typography
                        variant="h6"
                        fontWeight={800}
                    >
                        {title}
                    </Typography>
                </Stack>

                <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 1 }}
                >
                    {description}
                </Typography>
            </Box>

            <Divider />

            <Box sx={{ p: { xs: 2, md: 3 } }}>
                {children}
            </Box>
        </Paper>
    );
}

function FeatureBadge({
    status,
}: {
    status: FeatureStatus;
}) {
    const details =
        featureStatusDetails[status];

    return (
        <Chip
            size="small"
            label={details.label}
            title={details.description}
            variant="outlined"
            sx={{
                fontWeight: 700,
                borderColor: details.color,
                color: "text.primary",
            }}
        />
    );
}

// ============================================================
// SEO METADATA
// ============================================================

function useMarketingSEO(
    page: SEOPageData,
    pathname: string,
    showFAQs: boolean
) {
    useEffect(() => {
        const metadata =
            createPageMetadata(
                page,
                pathname
            );

        const previousTitle =
            document.title;

        document.title =
            metadata.title;

        const cleanup: Array<() => void> =
            [];

        function updateMeta(
            attribute: "name" | "property",
            key: string,
            content: string
        ) {
            const selector =
                `meta[${attribute}="${key}"]`;

            let element =
                document.head.querySelector<
                    HTMLMetaElement
                >(selector);

            const existing =
                Boolean(element);

            const previousContent =
                element?.getAttribute(
                    "content"
                ) ?? null;

            if (!element) {
                element =
                    document.createElement(
                        "meta"
                    );

                element.setAttribute(
                    attribute,
                    key
                );

                document.head.appendChild(
                    element
                );
            }

            element.setAttribute(
                "content",
                content
            );

            const currentElement =
                element;

            cleanup.push(() => {
                if (!existing) {
                    currentElement.remove();
                } else if (
                    previousContent === null
                ) {
                    currentElement.removeAttribute(
                        "content"
                    );
                } else {
                    currentElement.setAttribute(
                        "content",
                        previousContent
                    );
                }
            });
        }

        updateMeta(
            "name",
            "description",
            metadata.description
        );

        updateMeta(
            "name",
            "keywords",
            metadata.keywords
        );

        updateMeta(
            "property",
            "og:title",
            metadata.openGraph.title
        );

        updateMeta(
            "property",
            "og:description",
            metadata.openGraph.description
        );

        updateMeta(
            "property",
            "og:site_name",
            BRAND.name
        );

        updateMeta(
            "property",
            "og:url",
            metadata.openGraph.url
        );

        updateMeta(
            "property",
            "og:type",
            "website"
        );

        updateMeta(
            "name",
            "twitter:card",
            "summary"
        );

        updateMeta(
            "name",
            "twitter:title",
            metadata.title
        );

        updateMeta(
            "name",
            "twitter:description",
            metadata.description
        );

        let canonical =
            document.head.querySelector<
                HTMLLinkElement
            >('link[rel="canonical"]');

        const existingCanonical =
            Boolean(canonical);

        const previousCanonical =
            canonical?.getAttribute(
                "href"
            ) ?? null;

        if (!canonical) {
            canonical =
                document.createElement(
                    "link"
                );

            canonical.rel = "canonical";

            document.head.appendChild(
                canonical
            );
        }

        canonical.href =
            metadata.canonical;

        const currentCanonical =
            canonical;

        cleanup.push(() => {
            if (!existingCanonical) {
                currentCanonical.remove();
            } else if (
                previousCanonical === null
            ) {
                currentCanonical.removeAttribute(
                    "href"
                );
            } else {
                currentCanonical.setAttribute(
                    "href",
                    previousCanonical
                );
            }
        });

        const structuredData =
            document.createElement(
                "script"
            );

        structuredData.type =
            "application/ld+json";

        structuredData.textContent =
            JSON.stringify(
                createSoftwareStructuredData()
            );

        document.head.appendChild(
            structuredData
        );

        cleanup.push(() =>
            structuredData.remove()
        );

        if (showFAQs) {
            const faqData =
                document.createElement(
                    "script"
                );

            faqData.type =
                "application/ld+json";

            faqData.textContent =
                JSON.stringify(
                    createFAQStructuredData()
                );

            document.head.appendChild(
                faqData
            );

            cleanup.push(() =>
                faqData.remove()
            );
        }

        return () => {
            document.title =
                previousTitle;

            cleanup.forEach(
                (remove) => remove()
            );
        };
    }, [page, pathname, showFAQs]);
}

// ============================================================
// MARKETING NAVIGATION
// ============================================================

function MarketingNavigation() {
    const navigate = useNavigate();

    const links = [
        {
            label: "Features",
            path: "/features",
        },
        {
            label: "Compare",
            path: "/compare",
        },
        {
            label: "Pricing",
            path: "/pricing",
        },
        {
            label: "ROI Calculator",
            path: "/roi-calculator",
        },
        {
            label: "Integrations",
            path: "/integrations",
        },
        {
            label: "Academy",
            path: "/help",
        },
    ];

    return (
        <Paper
            square
            elevation={0}
            sx={{
                borderBottom: 1,
                borderColor: "divider",
                position: "sticky",
                top: 0,
                zIndex: 20,
                backgroundColor:
                    "background.paper",
            }}
        >
            <Container maxWidth="xl">
                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={2}
                    sx={{
                        minHeight: 72,
                        py: 1,
                    }}
                >
                    <Button
                        color="inherit"
                        onClick={() =>
                            navigate("/features")
                        }
                        startIcon={
                            <WarehouseRounded />
                        }
                        sx={{
                            fontWeight: 900,
                            fontSize: "1.1rem",
                            whiteSpace: "nowrap",
                        }}
                    >
                        EASY WMS
                    </Button>

                    <Stack
                        direction="row"
                        spacing={0.5}
                        sx={{
                            display: {
                                xs: "none",
                                lg: "flex",
                            },
                        }}
                    >
                        {links.map((link) => (
                            <Button
                                key={link.path}
                                color="inherit"
                                onClick={() =>
                                    navigate(
                                        link.path
                                    )
                                }
                            >
                                {link.label}
                            </Button>
                        ))}
                    </Stack>

                    <Stack
                        direction="row"
                        spacing={1}
                    >
                        <Button
                            onClick={() =>
                                navigate("/login")
                            }
                        >
                            Sign in
                        </Button>

                        <Button
                            variant="contained"
                            onClick={() =>
                                navigate("/pricing")
                            }
                        >
                            Pricing
                        </Button>
                    </Stack>
                </Stack>

                <Stack
                    direction="row"
                    spacing={1}
                    sx={{
                        display: {
                            xs: "flex",
                            lg: "none",
                        },
                        overflowX: "auto",
                        pb: 1,
                    }}
                >
                    {links.map((link) => (
                        <Button
                            key={link.path}
                            size="small"
                            color="inherit"
                            sx={{
                                flexShrink: 0,
                            }}
                            onClick={() =>
                                navigate(link.path)
                            }
                        >
                            {link.label}
                        </Button>
                    ))}
                </Stack>
            </Container>
        </Paper>
    );
}

// ============================================================
// HERO
// ============================================================

function MarketingHero({
    page,
}: {
    page: SEOPageData;
}) {
    const navigate = useNavigate();
    const theme = useTheme();

    return (
        <Box
            sx={{
                py: { xs: 7, md: 11 },
                borderBottom: 1,
                borderColor: "divider",
                background: `
                    radial-gradient(
                        ellipse at top right,
                        ${alpha(
                            theme.palette.primary.main,
                            0.15
                        )},
                        transparent 60%
                    )
                `,
            }}
        >
            <Container maxWidth="lg">
                <Box
                    sx={{
                        maxWidth: 950,
                    }}
                >
                    <Chip
                        icon={
                            <WarehouseRounded />
                        }
                        label="Enterprise warehouse intelligence"
                        variant="outlined"
                        color="primary"
                        sx={{
                            mb: 3,
                            fontWeight: 700,
                        }}
                    />

                    <Typography
                        component="h1"
                        sx={{
                            fontSize: {
                                xs: "2.4rem",
                                sm: "3.3rem",
                                md: "4.3rem",
                            },
                            fontWeight: 900,
                            lineHeight: 1.05,
                            letterSpacing:
                                "-0.055em",
                        }}
                    >
                        {page.heading}
                    </Typography>

                    <Typography
                        color="text.secondary"
                        sx={{
                            mt: 3,
                            maxWidth: 800,
                            fontSize: {
                                xs: "1rem",
                                md: "1.2rem",
                            },
                            lineHeight: 1.85,
                        }}
                    >
                        {page.introduction}
                    </Typography>

                    <Stack
                        direction={{
                            xs: "column",
                            sm: "row",
                        }}
                        spacing={1.5}
                        sx={{ mt: 4 }}
                    >
                        <Button
                            size="large"
                            variant="contained"
                            endIcon={
                                <ArrowForwardRounded />
                            }
                            onClick={() =>
                                navigate("/pricing")
                            }
                        >
                            Explore enterprise pricing
                        </Button>

                        <Button
                            size="large"
                            variant="outlined"
                            startIcon={
                                <CalculateRounded />
                            }
                            onClick={() =>
                                navigate(
                                    "/roi-calculator"
                                )
                            }
                        >
                            Calculate your ROI
                        </Button>

                        <Button
                            size="large"
                            color="inherit"
                            startIcon={
                                <SchoolRounded />
                            }
                            onClick={() =>
                                navigate("/help")
                            }
                        >
                            Learn WMS free
                        </Button>
                    </Stack>

                    <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                        sx={{ mt: 3 }}
                    >
                        Development-stage platform.
                        Enterprise deployments and
                        roadmap capabilities require
                        production validation.
                    </Typography>
                </Box>
            </Container>
        </Box>
    );
}

// ============================================================
// FEATURE STATISTICS
// ============================================================

function FeatureStatistics() {
    return (
        <Box sx={fourColumnGrid}>
            <Metric
                label="Evaluated capabilities"
                value={formatNumber(
                    comparisonStatistics.totalFeatures
                )}
            />

            <Metric
                label="Prototype capabilities"
                value={formatNumber(
                    comparisonStatistics.prototypeFeatures
                )}
            />

            <Metric
                label="Planned capabilities"
                value={formatNumber(
                    comparisonStatistics.plannedFeatures
                )}
            />

            <Metric
                label="Competitor profiles"
                value={formatNumber(
                    competitors.length
                )}
            />
        </Box>
    );
}

// ============================================================
// VALUE PROPOSITIONS
// ============================================================

function ValuePropositions() {
    return (
        <Box sx={sectionSpacing}>
            <SectionHeading
                eyebrow="Why EASY WMS"
                title="Warehouse management should be understandable."
                description="Designed around visual information, accessible workflows and enterprise operational intelligence."
            />

            <Box sx={responsiveGrid}>
                {valuePropositions.map(
                    (item) => (
                        <Paper
                            key={item.title}
                            variant="outlined"
                            sx={{
                                p: 3,
                                borderRadius: 3,
                            }}
                        >
                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1}
                                sx={{ mb: 1.5 }}
                            >
                                <CheckCircleRounded
                                    color="primary"
                                />

                                <Typography
                                    fontWeight={800}
                                    variant="h6"
                                >
                                    {item.title}
                                </Typography>
                            </Stack>

                            <Typography
                                color="text.secondary"
                                lineHeight={1.8}
                            >
                                {item.description}
                            </Typography>

                            <Chip
                                size="small"
                                label={item.status}
                                variant="outlined"
                                sx={{ mt: 2 }}
                            />
                        </Paper>
                    )
                )}
            </Box>
        </Box>
    );
}

// ============================================================
// SIDE-BY-SIDE FEATURE COMPARISON
// ============================================================

function FeatureComparison({
    competitorName,
}: {
    competitorName?: string;
}) {
    const [query, setQuery] =
        useState("");

    const [category, setCategory] =
        useState("All");

    const [status, setStatus] =
        useState("All");

    const filteredFeatures =
        useMemo(() => {
            const search =
                query.trim().toLowerCase();

            return comparisonFeatures.filter(
                (feature) => {
                    const matchesSearch =
                        !search ||
                        [
                            feature.feature,
                            feature.meaning,
                            feature.category,
                        ]
                            .join(" ")
                            .toLowerCase()
                            .includes(search);

                    const matchesCategory =
                        category === "All" ||
                        feature.category ===
                            category;

                    const matchesStatus =
                        status === "All" ||
                        feature.wcm === status;

                    return (
                        matchesSearch &&
                        matchesCategory &&
                        matchesStatus
                    );
                }
            );
        }, [query, category, status]);

    return (
        <Box sx={sectionSpacing}>
            <SectionHeading
                eyebrow="Feature comparison"
                title={
                    competitorName
                        ? `Evaluate EASY WMS against ${competitorName}`
                        : "EASY WMS vs enterprise warehouse software"
                }
                description="Every feature includes a plain-English explanation so warehouse professionals and beginners can understand its operational purpose."
            />

            <FeatureStatistics />

            <Alert
                severity="info"
                sx={{ my: 3 }}
            >
                The enterprise market column is
                a general capability reference,
                not a verified feature assessment
                of every individual competitor.
                Planned features are not currently
                production-ready.
            </Alert>

            <Paper
                variant="outlined"
                sx={{
                    p: 2,
                    borderRadius: 3,
                    mb: 2,
                }}
            >
                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: {
                            xs: "1fr",
                            md: "2fr 1fr 1fr",
                        },
                        gap: 2,
                    }}
                >
                    <TextField
                        size="small"
                        fullWidth
                        label="Search features"
                        placeholder="Inventory, video, AI..."
                        value={query}
                        onChange={(event) =>
                            setQuery(
                                event.target.value
                            )
                        }
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <SearchRounded
                                        sx={{
                                            mr: 1,
                                            color:
                                                "text.secondary",
                                        }}
                                    />
                                ),
                            },
                        }}
                    />

                    <TextField
                        select
                        size="small"
                        label="Category"
                        value={category}
                        onChange={(event) =>
                            setCategory(
                                event.target.value
                            )
                        }
                    >
                        <MenuItem value="All">
                            All categories
                        </MenuItem>

                        {comparisonStatistics.categories.map(
                            (item) => (
                                <MenuItem
                                    key={item}
                                    value={item}
                                >
                                    {item}
                                </MenuItem>
                            )
                        )}
                    </TextField>

                    <TextField
                        select
                        size="small"
                        label="Development status"
                        value={status}
                        onChange={(event) =>
                            setStatus(
                                event.target.value
                            )
                        }
                    >
                        <MenuItem value="All">
                            All statuses
                        </MenuItem>

                        <MenuItem value="Prototype">
                            Prototype
                        </MenuItem>

                        <MenuItem value="Planned">
                            Planned
                        </MenuItem>
                    </TextField>
                </Box>
            </Paper>

            <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mb: 1.5 }}
            >
                Showing {filteredFeatures.length} of{" "}
                {comparisonFeatures.length} capabilities
            </Typography>

            <TableContainer
                component={Paper}
                variant="outlined"
                sx={{
                    borderRadius: 3,
                    maxHeight: 850,
                }}
            >
                <Table
                    stickyHeader
                    sx={{ minWidth: 760 }}
                >
                    <TableHead>
                        <TableRow>
                            <TableCell>
                                <strong>Feature</strong>
                            </TableCell>

                            <TableCell>
                                <strong>
                                    What it means
                                </strong>
                            </TableCell>

                            <TableCell align="center">
                                <strong>
                                    EASY WMS
                                </strong>
                            </TableCell>

                            <TableCell align="center">
                                <strong>
                                    Enterprise market
                                </strong>
                            </TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {filteredFeatures.map(
                            (feature) => (
                                <TableRow
                                    key={
                                        feature.category +
                                        feature.feature
                                    }
                                    hover
                                >
                                    <TableCell
                                        sx={{
                                            minWidth: 200,
                                        }}
                                    >
                                        <Typography
                                            fontWeight={700}
                                            variant="body2"
                                        >
                                            {feature.feature}
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {feature.category}
                                        </Typography>
                                    </TableCell>

                                    <TableCell
                                        sx={{
                                            minWidth: 250,
                                        }}
                                    >
                                        <Typography
                                            variant="body2"
                                            color="text.secondary"
                                        >
                                            {feature.meaning}
                                        </Typography>
                                    </TableCell>

                                    <TableCell align="center">
                                        <FeatureBadge
                                            status={
                                                feature.wcm
                                            }
                                        />
                                    </TableCell>

                                    <TableCell align="center">
                                        <FeatureBadge
                                            status={
                                                feature.enterprise
                                            }
                                        />
                                    </TableCell>
                                </TableRow>
                            )
                        )}

                        {filteredFeatures.length ===
                            0 && (
                            <TableRow>
                                <TableCell
                                    colSpan={4}
                                    align="center"
                                    sx={{ py: 6 }}
                                >
                                    No matching features.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
        </Box>
    );
}

// ============================================================
// COMPETITOR DIRECTORY
// ============================================================

function CompetitorDirectory() {
    const navigate = useNavigate();

    return (
        <Box sx={sectionSpacing}>
            <SectionHeading
                eyebrow="Enterprise alternatives"
                title="Compare your warehouse software options"
                description="Explore established warehouse platforms and evaluate their suitability for your operation."
            />

            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2, minmax(0, 1fr))",
                        lg: "repeat(3, minmax(0, 1fr))",
                    },
                    gap: 2,
                }}
            >
                {competitors.map(
                    (competitor) => (
                        <Paper
                            key={competitor.slug}
                            variant="outlined"
                            sx={{
                                p: 3,
                                borderRadius: 3,
                                display: "flex",
                                flexDirection: "column",
                            }}
                        >
                            <BusinessRounded
                                color="primary"
                                sx={{
                                    fontSize: 32,
                                    mb: 2,
                                }}
                            />

                            <Typography
                                variant="h6"
                                fontWeight={800}
                            >
                                {competitor.name}
                            </Typography>

                            <Typography
                                color="text.secondary"
                                variant="body2"
                                sx={{
                                    my: 2,
                                    flex: 1,
                                    lineHeight: 1.8,
                                }}
                            >
                                {competitor.strength}
                            </Typography>

                            <Chip
                                size="small"
                                label={
                                    competitor.pricingModel
                                }
                                variant="outlined"
                                sx={{
                                    alignSelf:
                                        "flex-start",
                                    mb: 2,
                                }}
                            />

                            <Button
                                fullWidth
                                variant="outlined"
                                endIcon={
                                    <ArrowForwardRounded />
                                }
                                onClick={() =>
                                    navigate(
                                        `/compare/${competitor.slug}`
                                    )
                                }
                            >
                                Compare with EASY WMS
                            </Button>

                            <Button
                                component="a"
                                href={competitor.source}
                                target="_blank"
                                rel="noopener noreferrer"
                                size="small"
                                color="inherit"
                                sx={{ mt: 1 }}
                            >
                                Official vendor website
                            </Button>
                        </Paper>
                    )
                )}
            </Box>
        </Box>
    );
}

// ============================================================
// ENTERPRISE PRICING
// ============================================================

function EnterprisePricing() {
    const navigate = useNavigate();
    const theme = useTheme();

    return (
        <Box sx={sectionSpacing}>
            <SectionHeading
                eyebrow="Enterprise licensing"
                title="Enterprise software. Transparent pricing."
                description="Proposed annual licensing and implementation starting prices for validated enterprise deployments."
                centered
            />

            <Box sx={fourColumnGrid}>
                {plans.map((plan) => (
                    <Paper
                        key={plan.id}
                        variant="outlined"
                        sx={{
                            p: 3,
                            borderRadius: 4,
                            display: "flex",
                            flexDirection: "column",
                            borderWidth:
                                plan.recommended
                                    ? 2
                                    : 1,
                            borderColor:
                                plan.recommended
                                    ? "primary.main"
                                    : "divider",
                            backgroundColor:
                                plan.recommended
                                    ? alpha(
                                          theme.palette
                                              .primary
                                              .main,
                                          0.035
                                      )
                                    : "background.paper",
                        }}
                    >
                        {plan.recommended && (
                            <Chip
                                label="Recommended for growing operations"
                                color="primary"
                                size="small"
                                sx={{
                                    mb: 2,
                                    height: "auto",
                                    "& .MuiChip-label": {
                                        whiteSpace:
                                            "normal",
                                        py: 0.75,
                                    },
                                }}
                            />
                        )}

                        <Typography
                            variant="h5"
                            fontWeight={850}
                        >
                            {plan.name}
                        </Typography>

                        <Typography
                            color="text.secondary"
                            variant="body2"
                            sx={{
                                mt: 1,
                                minHeight: 70,
                            }}
                        >
                            {plan.description}
                        </Typography>

                        <Typography
                            sx={{
                                fontSize: {
                                    xs: "2rem",
                                    md: "2.2rem",
                                },
                                fontWeight: 900,
                                letterSpacing:
                                    "-0.05em",
                                mt: 2,
                            }}
                        >
                            {formatMoney(
                                plan.annualPrice
                            )}
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                        >
                            Starting annual license
                        </Typography>

                        <Typography
                            variant="body2"
                            fontWeight={700}
                            sx={{ mt: 1 }}
                        >
                            {formatMoney(plan.price)}
                            {" / month equivalent"}
                        </Typography>

                        <Divider sx={{ my: 2 }} />

                        <Typography
                            variant="body2"
                            color="text.secondary"
                        >
                            Implementation from
                        </Typography>

                        <Typography
                            variant="h6"
                            fontWeight={800}
                        >
                            {formatMoney(
                                plan.implementation
                            )}
                        </Typography>

                        <Typography
                            variant="body2"
                            sx={{ mt: 2 }}
                        >
                            First-year starting cost
                        </Typography>

                        <Typography
                            variant="h5"
                            fontWeight={850}
                            color="primary.main"
                        >
                            {formatMoney(
                                plan.firstYearPrice
                            )}
                        </Typography>

                        <Divider sx={{ my: 2 }} />

                        <Typography
                            variant="body2"
                            fontWeight={800}
                            sx={{ mb: 1.5 }}
                        >
                            Prototype capability scope
                        </Typography>

                        <Stack
                            spacing={1.25}
                            sx={{ flex: 1 }}
                        >
                            {plan.features.map(
                                (feature) => (
                                    <Stack
                                        key={feature}
                                        direction="row"
                                        spacing={1}
                                        alignItems="flex-start"
                                    >
                                        <CheckCircleRounded
                                            color="primary"
                                            sx={{
                                                fontSize: 17,
                                                mt: 0.2,
                                            }}
                                        />

                                        <Typography
                                            variant="body2"
                                        >
                                            {feature}
                                        </Typography>
                                    </Stack>
                                )
                            )}
                        </Stack>

                        <Accordion
                            disableGutters
                            elevation={0}
                            sx={{
                                mt: 2,
                                backgroundColor:
                                    "transparent",
                            }}
                        >
                            <AccordionSummary
                                expandIcon={
                                    <ExpandMoreRounded />
                                }
                            >
                                <Typography
                                    variant="body2"
                                    fontWeight={700}
                                >
                                    Planned capabilities
                                </Typography>
                            </AccordionSummary>

                            <AccordionDetails>
                                <Stack spacing={1}>
                                    {plan.plannedFeatures.map(
                                        (feature) => (
                                            <Typography
                                                key={feature}
                                                variant="body2"
                                                color="text.secondary"
                                            >
                                                • {feature}
                                            </Typography>
                                        )
                                    )}
                                </Stack>
                            </AccordionDetails>
                        </Accordion>

                        <Divider sx={{ my: 2 }} />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            {plan.contract}
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ mt: 1 }}
                        >
                            {plan.facilities}
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ mt: 1 }}
                        >
                            {plan.support}
                        </Typography>

                        <Button
                            fullWidth
                            variant={
                                plan.recommended
                                    ? "contained"
                                    : "outlined"
                            }
                            sx={{ mt: 3 }}
                            onClick={() =>
                                navigate(
                                    `/roi-calculator?plan=${plan.id}`
                                )
                            }
                        >
                            Calculate plan value
                        </Button>
                    </Paper>
                ))}
            </Box>

            <Alert
                severity="info"
                sx={{ mt: 3 }}
            >
                {productDisclosure.pricing} Monthly
                equivalents are not month-to-month
                subscription offers. Planned
                capabilities are not guaranteed
                deliverables until contracted and
                validated.
            </Alert>

            <Paper
                variant="outlined"
                sx={{
                    mt: 3,
                    p: 3,
                    borderRadius: 3,
                }}
            >
                <Stack
                    direction={{
                        xs: "column",
                        md: "row",
                    }}
                    alignItems={{
                        xs: "flex-start",
                        md: "center",
                    }}
                    spacing={3}
                >
                    <SchoolRounded
                        color="primary"
                        sx={{ fontSize: 50 }}
                    />

                    <Box sx={{ flex: 1 }}>
                        <Typography
                            variant="h5"
                            fontWeight={850}
                        >
                            {academyPlan.name}
                        </Typography>

                        <Typography
                            color="text.secondary"
                            sx={{ mt: 1 }}
                        >
                            {academyPlan.description}
                        </Typography>
                    </Box>

                    <Typography
                        variant="h4"
                        fontWeight={900}
                    >
                        FREE
                    </Typography>

                    <Button
                        variant="contained"
                        onClick={() =>
                            navigate(
                                academyPlan.href
                            )
                        }
                    >
                        {academyPlan.cta}
                    </Button>
                </Stack>
            </Paper>
        </Box>
    );
}

// ============================================================
// OWNERSHIP COST TABLE
// ============================================================

function OwnershipCostTable() {
    return (
        <Box sx={sectionSpacing}>
            <SectionHeading
                eyebrow="Total cost of ownership"
                title="Know your long-term software investment"
                description="Starting licensing and implementation costs over one, three and five years."
            />

            <TableContainer
                component={Paper}
                variant="outlined"
                sx={{ borderRadius: 3 }}
            >
                <Table sx={{ minWidth: 750 }}>
                    <TableHead>
                        <TableRow>
                            {[
                                "Plan",
                                "Annual license",
                                "Implementation",
                                "First year",
                                "3 years",
                                "5 years",
                            ].map((label) => (
                                <TableCell
                                    key={label}
                                    sx={{
                                        fontWeight: 800,
                                    }}
                                >
                                    {label}
                                </TableCell>
                            ))}
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {planOwnershipCosts.map(
                            (plan) => (
                                <TableRow
                                    key={plan.id}
                                    hover
                                >
                                    <TableCell
                                        sx={{
                                            fontWeight: 800,
                                        }}
                                    >
                                        {plan.name}
                                    </TableCell>

                                    <TableCell>
                                        {formatMoney(
                                            plan.annualLicense
                                        )}
                                    </TableCell>

                                    <TableCell>
                                        {formatMoney(
                                            plan.implementation
                                        )}
                                    </TableCell>

                                    <TableCell>
                                        {formatMoney(
                                            plan.firstYear
                                        )}
                                    </TableCell>

                                    <TableCell>
                                        {formatMoney(
                                            plan.threeYear
                                        )}
                                    </TableCell>

                                    <TableCell>
                                        {formatMoney(
                                            plan.fiveYear
                                        )}
                                    </TableCell>
                                </TableRow>
                            )
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Typography
                variant="caption"
                color="text.secondary"
                display="block"
                sx={{ mt: 2 }}
            >
                Assumes unchanged annual licensing,
                starting implementation costs and
                no additional services or taxes.
            </Typography>
        </Box>
    );
}

// ============================================================
// ENTERPRISE ROI CALCULATOR
// ============================================================

function EnterpriseROICalculator() {
    const location = useLocation();

    const requestedPlan =
        new URLSearchParams(
            location.search
        ).get("plan");

    const initialPlan =
        plans.find(
            (plan) =>
                plan.id === requestedPlan
        ) ?? plans[2];

    const [planId, setPlanId] =
        useState(initialPlan.id);

    const [inputs, setInputs] =
        useState<ROIInputs>({
            ...defaultROIInputs,
            firstYearCost:
                initialPlan.firstYearPrice,
            annualRecurringCost:
                initialPlan.annualPrice,
        });

    const result =
        calculateEnterpriseROI(inputs);

    function update(
        key: keyof ROIInputs,
        value: number
    ) {
        setInputs((previous) => ({
            ...previous,
            [key]: value,
        }));
    }

    function selectPlan(id: string) {
        const plan = plans.find(
            (item) => item.id === id
        );

        if (!plan) return;

        setPlanId(id);

        setInputs((previous) => ({
            ...previous,
            firstYearCost:
                plan.firstYearPrice,
            annualRecurringCost:
                plan.annualPrice,
        }));
    }

    return (
        <CalculatorPanel
            title="Enterprise warehouse ROI"
            description="Estimate potential productivity value, net benefit and break-even requirements."
            icon={
                <TrendingUpRounded
                    color="primary"
                />
            }
        >
            <Stack spacing={3}>
                <TextField
                    select
                    fullWidth
                    label="EASY WMS plan"
                    value={planId}
                    onChange={(event) =>
                        selectPlan(
                            event.target.value
                        )
                    }
                >
                    {plans.map((plan) => (
                        <MenuItem
                            key={plan.id}
                            value={plan.id}
                        >
                            {plan.name} —{" "}
                            {formatMoney(
                                plan.annualPrice
                            )}
                            /year
                        </MenuItem>
                    ))}
                </TextField>

                <Box sx={responsiveGrid}>
                    <NumberInput
                        label="Affected warehouse employees"
                        value={inputs.employees}
                        onChange={(value) =>
                            update(
                                "employees",
                                value
                            )
                        }
                    />

                    <NumberInput
                        label="Hourly labor cost ($)"
                        value={
                            inputs.hourlyLaborCost
                        }
                        step={0.5}
                        onChange={(value) =>
                            update(
                                "hourlyLaborCost",
                                value
                            )
                        }
                    />

                    <NumberInput
                        label="Minutes saved per employee daily"
                        value={
                            inputs.minutesSavedDaily
                        }
                        max={1440}
                        onChange={(value) =>
                            update(
                                "minutesSavedDaily",
                                value
                            )
                        }
                    />

                    <NumberInput
                        label="Working days per month"
                        value={
                            inputs.workingDaysMonthly
                        }
                        max={31}
                        onChange={(value) =>
                            update(
                                "workingDaysMonthly",
                                value
                            )
                        }
                    />

                    <NumberInput
                        label="Productivity realization (%)"
                        value={
                            inputs.realizationPercent
                        }
                        max={100}
                        onChange={(value) =>
                            update(
                                "realizationPercent",
                                value
                            )
                        }
                    />

                    <NumberInput
                        label="Other annual savings ($)"
                        value={
                            inputs.annualOtherSavings
                        }
                        onChange={(value) =>
                            update(
                                "annualOtherSavings",
                                value
                            )
                        }
                    />

                    <NumberInput
                        label="First-year total cost ($)"
                        value={
                            inputs.firstYearCost
                        }
                        onChange={(value) =>
                            update(
                                "firstYearCost",
                                value
                            )
                        }
                    />

                    <NumberInput
                        label="Annual recurring cost ($)"
                        value={
                            inputs.annualRecurringCost
                        }
                        onChange={(value) =>
                            update(
                                "annualRecurringCost",
                                value
                            )
                        }
                    />
                </Box>

                <Divider />

                <Box sx={fourColumnGrid}>
                    <Metric
                        label="Annual hours recovered"
                        value={formatNumber(
                            result.annualHours
                        )}
                    />

                    <Metric
                        label="Annual productivity value"
                        value={formatMoney(
                            result.annualBenefit
                        )}
                    />

                    <Metric
                        label="First-year net value"
                        value={formatMoney(
                            result.firstYearNetValue
                        )}
                        positive={
                            result.firstYearNetValue >=
                            0
                        }
                    />

                    <Metric
                        label="First-year ROI"
                        value={formatPercent(
                            result.roi
                        )}
                        positive={
                            result.roi === null
                                ? undefined
                                : result.roi >= 0
                        }
                    />
                </Box>

                <Box sx={responsiveGrid}>
                    <Metric
                        label="Daily first-year break-even"
                        value={
                            result.breakEvenMinutes ===
                            null
                                ? "Not achievable"
                                : `${formatNumber(
                                      result.breakEvenMinutes
                                  )} min`
                        }
                        description="Required daily time savings per affected employee."
                    />

                    <Metric
                        label="Estimated implementation payback"
                        value={
                            result.paybackMonths ===
                            null
                                ? "Not reached"
                                : `${formatNumber(
                                      result.paybackMonths
                                  )} months`
                        }
                        description="Assumes benefits and recurring expenses accrue evenly."
                    />
                </Box>

                <Alert severity="info">
                    {calculatorDisclosures.roi}
                </Alert>
            </Stack>
        </CalculatorPanel>
    );
}

// ============================================================
// TOTAL COST OF OWNERSHIP CALCULATOR
// ============================================================

function OwnershipCalculator() {
    const [planId, setPlanId] =
        useState("enterprise");

    const [years, setYears] =
        useState(5);

    const [inputs, setInputs] =
        useState<CostInputs>(
            createDefaultCostInputs(
                "enterprise"
            )
        );

    const result =
        calculateOwnershipCost(
            inputs,
            years
        );

    const fields: Array<{
        key: keyof CostInputs;
        label: string;
    }> = [
        {
            key: "monthlyLicense",
            label: "Monthly license equivalent ($)",
        },
        {
            key: "implementation",
            label: "Implementation ($)",
        },
        {
            key: "integration",
            label: "Additional integrations ($)",
        },
        {
            key: "migration",
            label: "Data migration ($)",
        },
        {
            key: "training",
            label: "Employee training ($)",
        },
        {
            key: "videoSetup",
            label: "Video infrastructure setup ($)",
        },
        {
            key: "monthlyVideoStorage",
            label: "Monthly video storage ($)",
        },
        {
            key: "monthlySupport",
            label: "Additional monthly support ($)",
        },
        {
            key: "monthlyOtherCosts",
            label: "Other monthly expenses ($)",
        },
        {
            key: "annualIncreasePercent",
            label: "Annual cost increase (%)",
        },
    ];

    return (
        <CalculatorPanel
            title="Total cost of ownership"
            description="Calculate your complete enterprise software investment over multiple years."
            icon={
                <CalculateRounded
                    color="primary"
                />
            }
        >
            <Stack spacing={3}>
                <Box sx={responsiveGrid}>
                    <TextField
                        select
                        size="small"
                        label="Enterprise plan"
                        value={planId}
                        onChange={(event) => {
                            const id =
                                event.target.value;

                            setPlanId(id);

                            setInputs(
                                createDefaultCostInputs(
                                    id
                                )
                            );
                        }}
                    >
                        {plans.map((plan) => (
                            <MenuItem
                                key={plan.id}
                                value={plan.id}
                            >
                                {plan.name}
                            </MenuItem>
                        ))}
                    </TextField>

                    <TextField
                        select
                        size="small"
                        label="Contract duration"
                        value={years}
                        onChange={(event) =>
                            setYears(
                                Number(
                                    event.target.value
                                )
                            )
                        }
                    >
                        {[1, 2, 3, 4, 5, 10].map(
                            (year) => (
                                <MenuItem
                                    key={year}
                                    value={year}
                                >
                                    {year}{" "}
                                    {year === 1
                                        ? "year"
                                        : "years"}
                                </MenuItem>
                            )
                        )}
                    </TextField>

                    {fields.map((field) => (
                        <NumberInput
                            key={field.key}
                            label={field.label}
                            value={inputs[field.key]}
                            max={
                                field.key ===
                                "annualIncreasePercent"
                                    ? 100
                                    : undefined
                            }
                            onChange={(value) =>
                                setInputs(
                                    (previous) => ({
                                        ...previous,
                                        [field.key]:
                                            value,
                                    })
                                )
                            }
                        />
                    ))}
                </Box>

                <Divider />

                <Box sx={fourColumnGrid}>
                    <Metric
                        label="Upfront investment"
                        value={formatMoney(
                            result.upfrontCost
                        )}
                    />

                    <Metric
                        label="Annual recurring cost"
                        value={formatMoney(
                            result.annualRecurring
                        )}
                    />

                    <Metric
                        label="First-year cost"
                        value={formatMoney(
                            result.firstYearCost
                        )}
                    />

                    <Metric
                        label={`${years}-year total`}
                        value={formatMoney(
                            result.totalCost
                        )}
                    />
                </Box>

                <TableContainer>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>
                                    Year
                                </TableCell>
                                <TableCell>
                                    Recurring
                                </TableCell>
                                <TableCell>
                                    Upfront
                                </TableCell>
                                <TableCell>
                                    Total
                                </TableCell>
                            </TableRow>
                        </TableHead>

                        <TableBody>
                            {result.yearlyCosts.map(
                                (year) => (
                                    <TableRow
                                        key={year.year}
                                    >
                                        <TableCell>
                                            {year.year}
                                        </TableCell>

                                        <TableCell>
                                            {formatMoney(
                                                year.recurring
                                            )}
                                        </TableCell>

                                        <TableCell>
                                            {formatMoney(
                                                year.upfront
                                            )}
                                        </TableCell>

                                        <TableCell>
                                            {formatMoney(
                                                year.total
                                            )}
                                        </TableCell>
                                    </TableRow>
                                )
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                <Alert severity="info">
                    {calculatorDisclosures.ownership}
                </Alert>
            </Stack>
        </CalculatorPanel>
    );
}

// ============================================================
// COMPETITIVE QUOTATION CALCULATOR
// ============================================================

function CompetitorQuoteCalculator() {
    const [vendor, setVendor] =
        useState("Blue Yonder / JDA");

    const [inputs, setInputs] =
        useState<CompetitorQuoteInputs>({
            ...defaultCompetitorQuoteInputs,
        });

    const result =
        calculateCompetitiveQuote(inputs);

    const fields: Array<{
        key: keyof CompetitorQuoteInputs;
        label: string;
        min?: number;
        max?: number;
    }> = [
        {
            key: "competitorAnnualLicense",
            label: "Competitor annual license ($)",
        },
        {
            key: "competitorImplementation",
            label: "Competitor implementation ($)",
        },
        {
            key: "competitorAnnualOtherCosts",
            label: "Competitor additional annual costs ($)",
        },
        {
            key: "targetDiscount",
            label: "Target licensing discount (%)",
            max: 100,
        },
        {
            key: "easyImplementation",
            label: "EASY WMS implementation ($)",
        },
        {
            key: "easyAnnualOtherCosts",
            label: "EASY WMS additional annual costs ($)",
        },
        {
            key: "years",
            label: "Contract years",
            min: 1,
            max: 10,
        },
    ];

    return (
        <CalculatorPanel
            title="Competitive enterprise quotation"
            description="Compare an actual vendor quotation against an illustrative EASY WMS pricing target."
            icon={
                <BusinessRounded
                    color="primary"
                />
            }
        >
            <Stack spacing={3}>
                <Alert severity="warning">
                    Default quotation values are
                    hypothetical examples, not
                    actual competitor prices.
                </Alert>

                <TextField
                    select
                    label="Competitor"
                    value={vendor}
                    onChange={(event) =>
                        setVendor(
                            event.target.value
                        )
                    }
                >
                    {pricingBenchmarks.map(
                        (item) => (
                            <MenuItem
                                key={item.name}
                                value={item.name}
                            >
                                {item.name}
                            </MenuItem>
                        )
                    )}
                </TextField>

                <Box sx={responsiveGrid}>
                    {fields.map((field) => (
                        <NumberInput
                            key={field.key}
                            label={field.label}
                            value={inputs[field.key]}
                            min={field.min}
                            max={field.max}
                            onChange={(value) =>
                                setInputs(
                                    (previous) => ({
                                        ...previous,
                                        [field.key]:
                                            value,
                                    })
                                )
                            }
                        />
                    ))}
                </Box>

                <Divider />

                <TableContainer
                    component={Paper}
                    variant="outlined"
                    sx={{ borderRadius: 2 }}
                >
                    <Table sx={{ minWidth: 450 }}>
                        <TableHead>
                            <TableRow>
                                <TableCell>
                                    Cost category
                                </TableCell>

                                <TableCell>
                                    {vendor}
                                </TableCell>

                                <TableCell>
                                    EASY WMS target
                                </TableCell>
                            </TableRow>
                        </TableHead>

                        <TableBody>
                            <TableRow>
                                <TableCell>
                                    Annual license
                                </TableCell>

                                <TableCell>
                                    {formatMoney(
                                        result.competitorAnnualLicense
                                    )}
                                </TableCell>

                                <TableCell>
                                    {formatMoney(
                                        result.easyAnnualLicense
                                    )}
                                </TableCell>
                            </TableRow>

                            <TableRow>
                                <TableCell>
                                    First-year cost
                                </TableCell>

                                <TableCell>
                                    {formatMoney(
                                        result.competitorFirstYear
                                    )}
                                </TableCell>

                                <TableCell>
                                    {formatMoney(
                                        result.easyFirstYear
                                    )}
                                </TableCell>
                            </TableRow>

                            <TableRow>
                                <TableCell>
                                    {result.years}-year
                                    ownership
                                </TableCell>

                                <TableCell>
                                    {formatMoney(
                                        result.competitorTotal
                                    )}
                                </TableCell>

                                <TableCell>
                                    {formatMoney(
                                        result.easyTotal
                                    )}
                                </TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </TableContainer>

                <Box sx={responsiveGrid}>
                    <Metric
                        label="Potential ownership savings"
                        value={formatMoney(
                            result.totalSavings
                        )}
                        positive={
                            result.totalSavings >= 0
                        }
                    />

                    <Metric
                        label="Potential cost reduction"
                        value={formatPercent(
                            result.savingsPercent
                        )}
                        positive={
                            result.savingsPercent ===
                            null
                                ? undefined
                                : result.savingsPercent >=
                                  0
                        }
                    />
                </Box>

                {!result.meetsProfessionalStartingPrice && (
                    <Alert severity="warning">
                        This calculated licensing
                        target is below the proposed
                        Professional starting price.
                        Commercial review is required.
                    </Alert>
                )}

                <Alert severity="info">
                    {calculatorDisclosures.comparison}
                    {" "}
                    {result.disclaimer}
                </Alert>
            </Stack>
        </CalculatorPanel>
    );
}

// ============================================================
// VIDEO INTELLIGENCE ROI CALCULATOR
// ============================================================

function VideoIntelligenceCalculator() {
    const [inputs, setInputs] =
        useState<VideoROIInputs>({
            monthlyInvestigations: 1000,
            currentMinutesPerInvestigation: 30,
            projectedMinutesPerInvestigation: 10,
            employeesPerInvestigation: 2,
            hourlyLaborCost: 30,
            annualOtherSavings: 0,
            videoSetupCost: 25000,
            monthlyVideoCost: 5000,
        });

    const result =
        calculateVideoROI(inputs);

    const fields: Array<{
        key: keyof VideoROIInputs;
        label: string;
    }> = [
        {
            key: "monthlyInvestigations",
            label: "Monthly location investigations",
        },
        {
            key: "currentMinutesPerInvestigation",
            label: "Current investigation time (minutes)",
        },
        {
            key: "projectedMinutesPerInvestigation",
            label: "Projected time with video (minutes)",
        },
        {
            key: "employeesPerInvestigation",
            label: "Employees per investigation",
        },
        {
            key: "hourlyLaborCost",
            label: "Hourly labor cost ($)",
        },
        {
            key: "annualOtherSavings",
            label: "Other annual savings ($)",
        },
        {
            key: "videoSetupCost",
            label: "Video infrastructure setup ($)",
        },
        {
            key: "monthlyVideoCost",
            label: "Monthly video expenses ($)",
        },
    ];

    return (
        <CalculatorPanel
            title="Location Video Intelligence ROI"
            description="Estimate the potential value of reviewing authorized video associated with individual warehouse storage locations."
            icon={
                <VideoCameraBackRounded
                    color="primary"
                />
            }
        >
            <Stack spacing={3}>
                <Alert severity="info">
                    Location Video Intelligence is
                    a planned EASY WMS capability.
                </Alert>

                <Box sx={responsiveGrid}>
                    {fields.map((field) => (
                        <NumberInput
                            key={field.key}
                            label={field.label}
                            value={inputs[field.key]}
                            onChange={(value) =>
                                setInputs(
                                    (previous) => ({
                                        ...previous,
                                        [field.key]:
                                            value,
                                    })
                                )
                            }
                        />
                    ))}
                </Box>

                <Divider />

                <Box sx={fourColumnGrid}>
                    <Metric
                        label="Annual hours recovered"
                        value={formatNumber(
                            result.annualHoursSaved
                        )}
                    />

                    <Metric
                        label="Potential annual benefit"
                        value={formatMoney(
                            result.annualBenefit
                        )}
                    />

                    <Metric
                        label="First-year video expenses"
                        value={formatMoney(
                            result.firstYearCost
                        )}
                    />

                    <Metric
                        label="First-year video ROI"
                        value={formatPercent(
                            result.roi
                        )}
                        positive={
                            result.roi === null
                                ? undefined
                                : result.roi >= 0
                        }
                    />
                </Box>

                <Metric
                    label="Potential first-year net value"
                    value={formatMoney(
                        result.firstYearNetValue
                    )}
                    positive={
                        result.firstYearNetValue >= 0
                    }
                />

                <Alert severity="info">
                    {calculatorDisclosures.video}
                </Alert>
            </Stack>
        </CalculatorPanel>
    );
}

// ============================================================
// TRAINING SAVINGS CALCULATOR
// ============================================================

function TrainingSavingsCalculator() {
    const [inputs, setInputs] =
        useState<TrainingSavingsInputs>({
            annualNewEmployees: 500,
            currentTrainingHours: 40,
            projectedTrainingHours: 24,
            hourlyEmployeeCost: 25,
            hourlyTrainerCost: 40,
            trainerHoursSavedPerEmployee: 4,
        });

    const result =
        calculateTrainingSavings(inputs);

    const fields: Array<{
        key: keyof TrainingSavingsInputs;
        label: string;
    }> = [
        {
            key: "annualNewEmployees",
            label: "New employees annually",
        },
        {
            key: "currentTrainingHours",
            label: "Current training hours per employee",
        },
        {
            key: "projectedTrainingHours",
            label: "Projected training hours",
        },
        {
            key: "hourlyEmployeeCost",
            label: "Employee hourly cost ($)",
        },
        {
            key: "hourlyTrainerCost",
            label: "Trainer hourly cost ($)",
        },
        {
            key: "trainerHoursSavedPerEmployee",
            label: "Trainer hours saved per employee",
        },
    ];

    return (
        <CalculatorPanel
            title="Employee training savings"
            description="Estimate the potential value of simpler warehouse software and accessible warehouse education."
            icon={
                <SchoolRounded
                    color="primary"
                />
            }
        >
            <Stack spacing={3}>
                <Box sx={responsiveGrid}>
                    {fields.map((field) => (
                        <NumberInput
                            key={field.key}
                            label={field.label}
                            value={inputs[field.key]}
                            onChange={(value) =>
                                setInputs(
                                    (previous) => ({
                                        ...previous,
                                        [field.key]:
                                            value,
                                    })
                                )
                            }
                        />
                    ))}
                </Box>

                <Divider />

                <Box sx={fourColumnGrid}>
                    <Metric
                        label="Employee hours recovered"
                        value={formatNumber(
                            result.employeeHoursSaved
                        )}
                    />

                    <Metric
                        label="Trainer hours recovered"
                        value={formatNumber(
                            result.trainerHoursSaved
                        )}
                    />

                    <Metric
                        label="Employee productivity value"
                        value={formatMoney(
                            result.employeeSavings
                        )}
                    />

                    <Metric
                        label="Potential annual savings"
                        value={formatMoney(
                            result.totalAnnualSavings
                        )}
                    />
                </Box>

                <Alert severity="info">
                    {calculatorDisclosures.training}
                </Alert>
            </Stack>
        </CalculatorPanel>
    );
}

// ============================================================
// MULTI-YEAR ROI CALCULATOR
// ============================================================

function MultiYearROICalculator() {
    const [planId, setPlanId] =
        useState("enterprise");

    const [annualBenefit, setAnnualBenefit] =
        useState(750000);

    const [years, setYears] =
        useState(5);

    const [growth, setGrowth] =
        useState(0);

    const [annualIncrease, setAnnualIncrease] =
        useState(0);

    const result =
        calculateMultiYearROI({
            costs: {
                ...createDefaultCostInputs(
                    planId
                ),
                annualIncreasePercent:
                    annualIncrease,
            },
            annualBenefit,
            years,
            annualBenefitGrowthPercent:
                growth,
        });

    return (
        <CalculatorPanel
            title="Multi-year enterprise ROI"
            description="Evaluate the potential long-term financial value of your EASY WMS investment."
            icon={
                <TrendingUpRounded
                    color="primary"
                />
            }
        >
            <Stack spacing={3}>
                <Box sx={responsiveGrid}>
                    <TextField
                        select
                        size="small"
                        label="Enterprise plan"
                        value={planId}
                        onChange={(event) =>
                            setPlanId(
                                event.target.value
                            )
                        }
                    >
                        {plans.map((plan) => (
                            <MenuItem
                                key={plan.id}
                                value={plan.id}
                            >
                                {plan.name}
                            </MenuItem>
                        ))}
                    </TextField>

                    <NumberInput
                        label="Estimated annual benefit ($)"
                        value={annualBenefit}
                        onChange={setAnnualBenefit}
                    />

                    <NumberInput
                        label="Evaluation years"
                        value={years}
                        min={1}
                        max={10}
                        onChange={(value) =>
                            setYears(
                                Math.floor(value)
                            )
                        }
                    />

                    <NumberInput
                        label="Annual benefit growth (%)"
                        value={growth}
                        max={100}
                        onChange={setGrowth}
                    />

                    <NumberInput
                        label="Annual recurring cost increase (%)"
                        value={annualIncrease}
                        max={100}
                        onChange={
                            setAnnualIncrease
                        }
                    />
                </Box>

                <Box sx={fourColumnGrid}>
                    <Metric
                        label="Total potential benefit"
                        value={formatMoney(
                            result.totalBenefit
                        )}
                    />

                    <Metric
                        label="Total investment"
                        value={formatMoney(
                            result.totalCost
                        )}
                    />

                    <Metric
                        label="Cumulative net value"
                        value={formatMoney(
                            result.netValue
                        )}
                        positive={
                            result.netValue >= 0
                        }
                    />

                    <Metric
                        label="Multi-year ROI"
                        value={formatPercent(
                            result.roi
                        )}
                        positive={
                            result.roi === null
                                ? undefined
                                : result.roi >= 0
                        }
                    />
                </Box>

                <Metric
                    label="Estimated break-even year"
                    value={
                        result.breakEvenYear === null
                            ? "Not reached"
                            : `Year ${result.breakEvenYear}`
                    }
                />

                <TableContainer>
                    <Table
                        size="small"
                        sx={{ minWidth: 550 }}
                    >
                        <TableHead>
                            <TableRow>
                                <TableCell>
                                    Year
                                </TableCell>
                                <TableCell>
                                    Benefit
                                </TableCell>
                                <TableCell>
                                    Cost
                                </TableCell>
                                <TableCell>
                                    Net value
                                </TableCell>
                                <TableCell>
                                    Cumulative
                                </TableCell>
                            </TableRow>
                        </TableHead>

                        <TableBody>
                            {result.yearlyResults.map(
                                (year) => (
                                    <TableRow
                                        key={year.year}
                                    >
                                        <TableCell>
                                            {year.year}
                                        </TableCell>

                                        <TableCell>
                                            {formatMoney(
                                                year.benefit
                                            )}
                                        </TableCell>

                                        <TableCell>
                                            {formatMoney(
                                                year.cost
                                            )}
                                        </TableCell>

                                        <TableCell>
                                            {formatMoney(
                                                year.netValue
                                            )}
                                        </TableCell>

                                        <TableCell>
                                            {formatMoney(
                                                year.cumulativeNetValue
                                            )}
                                        </TableCell>
                                    </TableRow>
                                )
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                <Alert severity="info">
                    This is an undiscounted
                    financial scenario using
                    starting plan costs.
                    Additional deployment costs
                    may apply.
                </Alert>
            </Stack>
        </CalculatorPanel>
    );
}

// ============================================================
// CALCULATOR CENTER
// ============================================================

function CalculatorCenter() {
    return (
        <Box sx={sectionSpacing}>
            <SectionHeading
                eyebrow="Enterprise financial tools"
                title="Calculate your warehouse investment"
                description="Use your own operational numbers to evaluate productivity, software expenses and potential financial value."
            />

            <Stack spacing={4}>
                <EnterpriseROICalculator />

                <OwnershipCalculator />

                <CompetitorQuoteCalculator />

                <VideoIntelligenceCalculator />

                <TrainingSavingsCalculator />

                <MultiYearROICalculator />
            </Stack>

            <Alert
                severity="info"
                sx={{ mt: 3 }}
            >
                {calculatorDisclosures.commercial}
                Avoid adding calculator benefits
                together when they represent the
                same recovered employee time.
            </Alert>
        </Box>
    );
}

// ============================================================
// IMPLEMENTATION SERVICES
// ============================================================

function ImplementationServices() {
    return (
        <Box sx={sectionSpacing}>
            <SectionHeading
                eyebrow="Professional services"
                title="Understand implementation costs"
                description="Illustrative service estimates for warehouse deployment, integration, migration and training."
            />

            <TableContainer
                component={Paper}
                variant="outlined"
                sx={{ borderRadius: 3 }}
            >
                <Table sx={{ minWidth: 650 }}>
                    <TableHead>
                        <TableRow>
                            <TableCell>
                                Service
                            </TableCell>

                            <TableCell>
                                Starting estimate
                            </TableCell>

                            <TableCell>
                                Upper estimate
                            </TableCell>

                            <TableCell>
                                Billing basis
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
                                            variant="body2"
                                        >
                                            {service.name}
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {service.description}
                                        </Typography>
                                    </TableCell>

                                    <TableCell>
                                        {formatMoney(
                                            service.minimum
                                        )}
                                    </TableCell>

                                    <TableCell>
                                        {formatMoney(
                                            service.maximum
                                        )}
                                    </TableCell>

                                    <TableCell>
                                        {service.recurring
                                            ? "Monthly"
                                            : service.id ===
                                                "training"
                                              ? "Per day"
                                              : "One-time"}
                                    </TableCell>
                                </TableRow>
                            )
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Alert
                severity="info"
                sx={{ mt: 2 }}
            >
                Estimates are proposed, not binding
                quotations. Services already included
                in implementation should not be
                charged twice.
            </Alert>
        </Box>
    );
}

// ============================================================
// INTEGRATION PROVIDERS
// ============================================================

function IntegrationDirectory() {
    return (
        <Box sx={sectionSpacing}>
            <SectionHeading
                eyebrow="Warehouse connectivity"
                title="Connect existing warehouse information"
                description="EASY WMS is designed to work with normalized warehouse information from established systems and custom data sources."
            />

            <Box sx={responsiveGrid}>
                {integrationProviders.map(
                    (provider) => (
                        <Paper
                            key={provider.id}
                            variant="outlined"
                            sx={{
                                p: 3,
                                borderRadius: 3,
                            }}
                        >
                            <Stack
                                direction="row"
                                spacing={1.5}
                                alignItems="center"
                            >
                                <HubRounded
                                    color="primary"
                                />

                                <Typography
                                    variant="h6"
                                    fontWeight={800}
                                    sx={{ flex: 1 }}
                                >
                                    {provider.name}
                                </Typography>

                                <Chip
                                    size="small"
                                    label={
                                        provider.status
                                    }
                                    variant="outlined"
                                />
                            </Stack>

                            <Typography
                                color="text.secondary"
                                sx={{
                                    my: 2,
                                    lineHeight: 1.7,
                                }}
                            >
                                {provider.description}
                            </Typography>

                            <Typography
                                variant="body2"
                                fontWeight={700}
                                sx={{ mb: 1 }}
                            >
                                Proposed data scope
                            </Typography>

                            <Stack
                                direction="row"
                                flexWrap="wrap"
                                gap={1}
                            >
                                {provider.dataTypes.map(
                                    (type) => (
                                        <Chip
                                            key={type}
                                            label={type}
                                            size="small"
                                            variant="outlined"
                                        />
                                    )
                                )}
                            </Stack>

                            <Divider sx={{ my: 2 }} />

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Implementation estimate
                                from
                            </Typography>

                            <Typography
                                variant="h5"
                                fontWeight={850}
                            >
                                {formatMoney(
                                    provider.implementationFrom
                                )}
                            </Typography>
                        </Paper>
                    )
                )}
            </Box>

            <Alert
                severity="info"
                sx={{ mt: 3 }}
            >
                {productDisclosure.integrations}
            </Alert>
        </Box>
    );
}

// ============================================================
// LOCATION VIDEO INTELLIGENCE
// ============================================================

function VideoIntelligenceSection() {
    return (
        <Box sx={sectionSpacing}>
            <SectionHeading
                eyebrow="Location Video Intelligence"
                title="Give every storage location a visual history"
                description="A planned approach to connecting authorized video evidence with specific mapped warehouse storage locations, rather than creating a generic warehouse video feed."
            />

            <Paper
                variant="outlined"
                sx={{
                    p: { xs: 3, md: 5 },
                    borderRadius: 4,
                    mb: 4,
                }}
            >
                <Stack
                    direction={{
                        xs: "column",
                        md: "row",
                    }}
                    spacing={3}
                    alignItems="center"
                >
                    {[
                        {
                            icon: <MapRounded />,
                            title: "Select location",
                            text: "Find a mapped warehouse storage location.",
                        },
                        {
                            icon: (
                                <VideoCameraBackRounded />
                            ),
                            title: "Review video",
                            text: "Access authorized location-specific recordings.",
                        },
                        {
                            icon: (
                                <InfoOutlined />
                            ),
                            title: "Investigate",
                            text: "Use visual evidence alongside warehouse records.",
                        },
                    ].map((step) => (
                        <Box
                            key={step.title}
                            sx={{
                                flex: 1,
                                textAlign: "center",
                            }}
                        >
                            <Box
                                sx={{
                                    color: "primary.main",
                                    mb: 1,
                                    "& svg": {
                                        fontSize: 45,
                                    },
                                }}
                            >
                                {step.icon}
                            </Box>

                            <Typography
                                variant="h6"
                                fontWeight={800}
                            >
                                {step.title}
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mt: 1 }}
                            >
                                {step.text}
                            </Typography>
                        </Box>
                    ))}
                </Stack>
            </Paper>

            <Box sx={responsiveGrid}>
                {videoUseCases.map((item) => (
                    <Paper
                        key={item.title}
                        variant="outlined"
                        sx={{
                            p: 3,
                            borderRadius: 3,
                        }}
                    >
                        <Typography
                            variant="h6"
                            fontWeight={800}
                        >
                            {item.title}
                        </Typography>

                        <Typography
                            variant="overline"
                            color="error.main"
                            display="block"
                            sx={{ mt: 2 }}
                        >
                            Warehouse problem
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                        >
                            {item.problem}
                        </Typography>

                        <Typography
                            variant="overline"
                            color="primary.main"
                            display="block"
                            sx={{ mt: 2 }}
                        >
                            Proposed solution
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                        >
                            {item.solution}
                        </Typography>

                        <Divider sx={{ my: 2 }} />

                        <Typography
                            variant="body2"
                            fontWeight={700}
                        >
                            {item.benefit}
                        </Typography>
                    </Paper>
                ))}
            </Box>

            <Alert
                severity="info"
                sx={{ my: 3 }}
            >
                Production deployment requires
                authorized recording, location
                metadata, access controls, retention
                policies and appropriate privacy
                safeguards.
            </Alert>

            <VideoIntelligenceCalculator />
        </Box>
    );
}

// ============================================================
// FEATURE PAGE DIRECTORY
// ============================================================

function FeatureDirectory() {
    const navigate = useNavigate();

    return (
        <Box sx={sectionSpacing}>
            <SectionHeading
                eyebrow="Explore the platform"
                title="Discover EASY WMS capabilities"
                description="Learn how each warehouse capability is intended to address real operational requirements."
            />

            <Box sx={responsiveGrid}>
                {Object.entries(featurePages).map(
                    ([slug, page]) => (
                        <Paper
                            key={slug}
                            variant="outlined"
                            sx={{
                                p: 3,
                                borderRadius: 3,
                                display: "flex",
                                flexDirection: "column",
                            }}
                        >
                            <Typography
                                variant="h6"
                                fontWeight={800}
                            >
                                {page.title}
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{
                                    my: 2,
                                    lineHeight: 1.8,
                                    flex: 1,
                                }}
                            >
                                {page.description}
                            </Typography>

                            <Button
                                variant="outlined"
                                endIcon={
                                    <ArrowForwardRounded />
                                }
                                onClick={() =>
                                    navigate(
                                        `/features/${slug}`
                                    )
                                }
                            >
                                Explore feature
                            </Button>
                        </Paper>
                    )
                )}
            </Box>
        </Box>
    );
}

// ============================================================
// INDIVIDUAL PAGE BENEFITS
// ============================================================

function PageBenefits({
    page,
}: {
    page: SEOPageData;
}) {
    return (
        <Box sx={sectionSpacing}>
            <SectionHeading
                eyebrow="Operational value"
                title="What this means for your warehouse"
            />

            <Box sx={responsiveGrid}>
                {page.benefits.map((benefit) => (
                    <Paper
                        key={benefit}
                        variant="outlined"
                        sx={{
                            p: 2.5,
                            borderRadius: 3,
                        }}
                    >
                        <Stack
                            direction="row"
                            spacing={1.5}
                            alignItems="center"
                        >
                            <CheckCircleRounded
                                color="primary"
                            />

                            <Typography
                                fontWeight={700}
                            >
                                {benefit}
                            </Typography>
                        </Stack>
                    </Paper>
                ))}
            </Box>

            {page.source && (
                <Button
                    component="a"
                    href={page.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="outlined"
                    sx={{ mt: 3 }}
                >
                    Review official competitor information
                </Button>
            )}
        </Box>
    );
}

// ============================================================
// FAQ
// ============================================================

function FrequentlyAskedQuestions() {
    return (
        <Box sx={sectionSpacing}>
            <SectionHeading
                eyebrow="Frequently asked questions"
                title="Everything you need to know about EASY WMS"
            />

            {pricingFAQs.map((faq) => (
                <Accordion
                    key={faq.question}
                    disableGutters
                    elevation={0}
                    sx={{
                        border: 1,
                        borderColor: "divider",
                        mb: 1,
                        borderRadius:
                            "12px !important",
                        "&::before": {
                            display: "none",
                        },
                    }}
                >
                    <AccordionSummary
                        expandIcon={
                            <ExpandMoreRounded />
                        }
                    >
                        <Typography
                            fontWeight={750}
                        >
                            {faq.question}
                        </Typography>
                    </AccordionSummary>

                    <AccordionDetails>
                        <Typography
                            color="text.secondary"
                            lineHeight={1.8}
                        >
                            {faq.answer}
                        </Typography>
                    </AccordionDetails>
                </Accordion>
            ))}
        </Box>
    );
}

// ============================================================
// MARKETING CTA
// ============================================================

function MarketingCTA() {
    const navigate = useNavigate();
    const theme = useTheme();

    return (
        <Paper
            variant="outlined"
            sx={{
                p: { xs: 4, md: 7 },
                my: 6,
                borderRadius: 4,
                textAlign: "center",
                backgroundColor: alpha(
                    theme.palette.primary.main,
                    0.06
                ),
            }}
        >
            <WarehouseRounded
                color="primary"
                sx={{ fontSize: 50 }}
            />

            <Typography
                component="h2"
                sx={{
                    fontSize: {
                        xs: "1.9rem",
                        md: "2.8rem",
                    },
                    fontWeight: 900,
                    mt: 2,
                    letterSpacing:
                        "-0.035em",
                }}
            >
                See your warehouse.
                Understand everything.
            </Typography>

            <Typography
                color="text.secondary"
                sx={{
                    mt: 2,
                    maxWidth: 700,
                    mx: "auto",
                    lineHeight: 1.8,
                }}
            >
                Explore enterprise warehouse
                intelligence, evaluate proposed
                deployment costs and learn
                warehouse management through
                EASY WMS Academy.
            </Typography>

            <Stack
                direction={{
                    xs: "column",
                    sm: "row",
                }}
                justifyContent="center"
                spacing={2}
                sx={{ mt: 3 }}
            >
                <Button
                    variant="contained"
                    size="large"
                    onClick={() =>
                        navigate("/pricing")
                    }
                >
                    Explore pricing
                </Button>

                <Button
                    variant="outlined"
                    size="large"
                    onClick={() =>
                        navigate(
                            "/roi-calculator"
                        )
                    }
                >
                    Calculate ROI
                </Button>

                <Button
                    size="large"
                    onClick={() =>
                        navigate("/help")
                    }
                >
                    Free WMS Academy
                </Button>
            </Stack>
        </Paper>
    );
}

// ============================================================
// MARKETING FOOTER
// ============================================================

function MarketingFooter() {
    const navigate = useNavigate();

    const footerGroups = [
        {
            title: "Platform",
            links: [
                {
                    label: "Features",
                    path: "/features",
                },
                {
                    label: "Warehouse map",
                    path: "/features/warehouse-map",
                },
                {
                    label: "Inventory management",
                    path: "/features/inventory-management",
                },
                {
                    label: "Location Video Intelligence",
                    path: "/features/location-video",
                },
                {
                    label: "Integrations",
                    path: "/integrations",
                },
            ],
        },
        {
            title: "Enterprise",
            links: [
                {
                    label: "Pricing",
                    path: "/pricing",
                },
                {
                    label: "ROI calculator",
                    path: "/roi-calculator",
                },
                {
                    label: "Ownership costs",
                    path: "/total-cost-of-ownership",
                },
                {
                    label: "Compare software",
                    path: "/compare",
                },
            ],
        },
        {
            title: "Education",
            links: [
                {
                    label: "EASY WMS Academy",
                    path: "/help",
                },
                {
                    label: "Warehouse management for beginners",
                    path: "/warehouse-management-for-beginners",
                },
                {
                    label: "Warehouse training",
                    path: "/warehouse-management-training",
                },
            ],
        },
    ];

    return (
        <Box
            component="footer"
            sx={{
                borderTop: 1,
                borderColor: "divider",
                py: 6,
                backgroundColor:
                    "background.paper",
            }}
        >
            <Container maxWidth="xl">
                <Box sx={fourColumnGrid}>
                    <Box>
                        <Stack
                            direction="row"
                            spacing={1}
                            alignItems="center"
                        >
                            <WarehouseRounded
                                color="primary"
                            />

                            <Typography
                                variant="h5"
                                fontWeight={900}
                            >
                                EASY WMS
                            </Typography>
                        </Stack>

                        <Typography
                            color="text.secondary"
                            variant="body2"
                            sx={{
                                mt: 2,
                                lineHeight: 1.8,
                            }}
                        >
                            {BRAND.slogan}
                        </Typography>
                    </Box>

                    {footerGroups.map((group) => (
                        <Stack
                            key={group.title}
                            spacing={0.5}
                            alignItems="flex-start"
                        >
                            <Typography
                                fontWeight={800}
                                sx={{ mb: 1 }}
                            >
                                {group.title}
                            </Typography>

                            {group.links.map(
                                (link) => (
                                    <Button
                                        key={link.path}
                                        color="inherit"
                                        size="small"
                                        sx={{
                                            justifyContent:
                                                "flex-start",
                                            textAlign:
                                                "left",
                                            px: 0,
                                        }}
                                        onClick={() =>
                                            navigate(
                                                link.path
                                            )
                                        }
                                    >
                                        {link.label}
                                    </Button>
                                )
                            )}
                        </Stack>
                    ))}
                </Box>

                <Divider sx={{ my: 4 }} />

                <Typography
                    variant="caption"
                    color="text.secondary"
                    display="block"
                    sx={{ lineHeight: 1.8 }}
                >
                    © {new Date().getFullYear()}{" "}
                    EASY WMS. All rights reserved.
                    Independent development-stage
                    warehouse software project.
                    Competitor names belong to their
                    respective owners. No affiliation
                    with named competitors is implied.
                </Typography>
            </Container>
        </Box>
    );
}

// ============================================================
// PAGE NOT FOUND
// ============================================================

function MarketingNotFound() {
    const navigate = useNavigate();

    return (
        <Container
            maxWidth="sm"
            sx={{ py: 12 }}
        >
            <Stack
                spacing={3}
                alignItems="center"
                textAlign="center"
            >
                <WarehouseRounded
                    color="primary"
                    sx={{ fontSize: 65 }}
                />

                <Typography
                    variant="h3"
                    fontWeight={900}
                >
                    Page not found
                </Typography>

                <Typography color="text.secondary">
                    The warehouse information page
                    you requested is unavailable.
                </Typography>

                <Button
                    variant="contained"
                    onClick={() =>
                        navigate("/features")
                    }
                >
                    Explore EASY WMS
                </Button>
            </Stack>
        </Container>
    );
}

// ============================================================
// MAIN MARKETING PAGE
// ============================================================

function MarketingPageContent({
    slug,
    page,
}: {
    slug: string;
    page: SEOPageData;
}) {
    const location = useLocation();

    const isCompetitor =
        Object.prototype.hasOwnProperty.call(
            competitorPages,
            slug
        );

    const isFeature =
        Object.prototype.hasOwnProperty.call(
            featurePages,
            slug
        );

    const isPricing =
        slug === "pricing";

    const isCompare =
        slug === "compare";

    const isCalculator =
        slug === "roi-calculator";

    const isOwnership =
        slug === "total-cost-of-ownership";

    const isIntegrations =
        slug === "integrations";

    const isVideo =
        slug === "location-video" ||
        slug === "warehouse-video-management";

    const isFeatures =
        slug === "features";

    const isWhy =
        slug === "why-wcm" ||
        slug === "why-easy-wms";

    const isEnterprise =
        slug ===
        "enterprise-warehouse-management";

    const showFAQs =
        isPricing ||
        isCompare ||
        isCompetitor ||
        isCalculator ||
        isOwnership ||
        isIntegrations ||
        isWhy;

    useMarketingSEO(
        page,
        location.pathname,
        showFAQs
    );

    return (
        <Box
            sx={{
                minHeight: "100vh",
                backgroundColor:
                    "background.default",
                color: "text.primary",
            }}
        >
            <MarketingNavigation />

            <main>
                <MarketingHero page={page} />

                <Container maxWidth="xl">
                    {isFeatures && (
                        <>
                            <ValuePropositions />

                            <FeatureDirectory />

                            <FeatureComparison />

                            <CompetitorDirectory />
                        </>
                    )}

                    {isCompare && (
                        <>
                            <FeatureComparison />

                            <CompetitorDirectory />

                            <OwnershipCostTable />

                            <CompetitorQuoteCalculator />
                        </>
                    )}

                    {isCompetitor && (
                        <>
                            <PageBenefits page={page} />

                            <FeatureComparison
                                competitorName={
                                    page.competitor
                                }
                            />

                            <EnterprisePricing />

                            <OwnershipCostTable />

                            <CompetitorQuoteCalculator />

                            <CompetitorDirectory />
                        </>
                    )}

                    {isPricing && (
                        <>
                            <EnterprisePricing />

                            <OwnershipCostTable />

                            <ImplementationServices />

                            <SectionHeading
                                title="Will EASY WMS pay for itself?"
                                description="Enter your warehouse information to evaluate the potential return on your enterprise investment."
                            />

                            <EnterpriseROICalculator />

                            <Box sx={{ mt: 4 }}>
                                <CompetitorQuoteCalculator />
                            </Box>
                        </>
                    )}

                    {isCalculator && (
                        <CalculatorCenter />
                    )}

                    {isOwnership && (
                        <>
                            <OwnershipCostTable />

                            <OwnershipCalculator />

                            <Box sx={{ mt: 4 }}>
                                <MultiYearROICalculator />
                            </Box>

                            <ImplementationServices />
                        </>
                    )}

                    {isIntegrations && (
                        <>
                            <IntegrationDirectory />

                            <ImplementationServices />
                        </>
                    )}

                    {isVideo && (
                        <VideoIntelligenceSection />
                    )}

                    {isWhy && (
                        <>
                            <ValuePropositions />

                            <FeatureComparison />

                            <EnterprisePricing />
                        </>
                    )}

                    {isEnterprise && (
                        <>
                            <ValuePropositions />

                            <EnterprisePricing />

                            <IntegrationDirectory />

                            <FeatureComparison />
                        </>
                    )}

                    {isFeature && !isVideo && (
                        <>
                            <PageBenefits page={page} />

                            <FeatureDirectory />
                        </>
                    )}

                    {!isFeatures &&
                        !isCompare &&
                        !isCompetitor &&
                        !isPricing &&
                        !isCalculator &&
                        !isOwnership &&
                        !isIntegrations &&
                        !isVideo &&
                        !isWhy &&
                        !isEnterprise &&
                        !isFeature && (
                            <>
                                <PageBenefits
                                    page={page}
                                />

                                <ValuePropositions />

                                <FeatureDirectory />
                            </>
                        )}

                    {showFAQs && (
                        <FrequentlyAskedQuestions />
                    )}

                    <MarketingCTA />
                </Container>
            </main>

            <MarketingFooter />
        </Box>
    );
}

// ============================================================
// PAGE RESOLUTION
// ============================================================

export default function MarketingPage({
    slug: explicitSlug,
}: MarketingPageProps) {
    const params = useParams();
    const location = useLocation();

    const segments =
        location.pathname
            .split("/")
            .filter(Boolean);

    const slug =
        explicitSlug ??
        params.slug ??
        segments[segments.length - 1] ??
        "features";

    const page =
        getSEOPage(slug) ??
        generalPages[slug];

    if (!page) {
        return <MarketingNotFound />;
    }

    return (
        <MarketingPageContent
            key={`${slug}:${location.search}`}
            slug={slug}
            page={page}
        />
    );
}

export {
    EnterprisePricing,
    FeatureComparison,
    EnterpriseROICalculator,
    OwnershipCalculator,
    CompetitorQuoteCalculator,
    VideoIntelligenceCalculator,
    TrainingSavingsCalculator,
    MultiYearROICalculator,
    CalculatorCenter,
};