import {
    memo,
    useCallback,
    useMemo,
    useRef,
    type ReactNode,
} from "react";

import {
    Box,
    Divider,
    Paper,
    Stack,
    Tooltip,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import {
    Inventory2Rounded,
    WarehouseRounded,
    CheckCircleRounded,
    WarningAmberRounded,
    BlockRounded,
    DragIndicatorRounded,
    LocationOnRounded,
    CategoryRounded,
    OpenWithRounded,
    LayersRounded,
} from "@mui/icons-material";

import { useDrag } from "react-dnd";

import type {
    LocationModel,
} from "../../types/location";

import type {
    ShelfMapElementModel,
} from "../../types/shelf";

import {
    groupByMaterial,
    type InventoryMapModel,
} from "../../types/inventory";


/* =========================================================
   WCM INTELLIGENCE

   Warehouse Design Studio
   Draggable Location Library Component

   Features:
   - Warehouse location visualization
   - Operational status indicators
   - Rack assignment visibility
   - Inventory intelligence
   - Material grouping
   - Drag-and-drop feedback
   - Dark mode support
   - English interface
   ========================================================= */


/* =========================================================
   1. COMPONENT TYPES
   ========================================================= */

interface Props {
    location: LocationModel;
    shelf?: ShelfMapElementModel;
    inventories: InventoryMapModel[];
    dropEnd: (code: string) => void;
}

interface LocationDropResult {
    code: string;

    offset: {
        x: number;
        y: number;
    } | null;
}

interface DragCollectedProps {
    isDragging: boolean;
}

type LocationStatus =
    | "available"
    | "occupied"
    | "exception"
    | "disabled";

interface StatusConfig {
    label: string;
    description: string;
    background: string;
    border: string;
    text: string;
    accent: string;
    icon: ReactNode;
}

interface MaterialSummary {
    code: string;
    records: number;
}

interface InventorySummary {
    totalRecords: number;
    uniqueMaterials: number;
    materials: MaterialSummary[];
}


/* =========================================================
   2. COMPONENT CONFIGURATION
   ========================================================= */

const DRAG_TYPE = "location";

const CARD_WIDTH = 150;

const CARD_MIN_HEIGHT = 142;

const MAX_VISIBLE_MATERIALS = 2;

const EMPTY_INVENTORY: InventoryMapModel[] = [];

const numberFormatter =
    new Intl.NumberFormat("en-US");


/* =========================================================
   3. FORMAT UTILITIES
   ========================================================= */

function formatNumber(value: number): string {
    return numberFormatter.format(value);
}

function displayValue(value: unknown): string {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return "Not assigned";
    }

    return String(value);
}


/* =========================================================
   4. WAREHOUSE STATUS ENGINE

   Status priority:
   1. Disabled location
   2. Disabled rack
   3. Assigned rack
   4. Available location
   ========================================================= */

function determineLocationStatus(
    location: LocationModel,
    shelf?: ShelfMapElementModel
): LocationStatus {

    if (!location.enabled) {
        return "disabled";
    }

    if (shelf && !shelf.enabled) {
        return "exception";
    }

    if (shelf) {
        return "occupied";
    }

    return "available";
}


/* =========================================================
   5. WCM INTELLIGENCE COLOR SYSTEM
   ========================================================= */

function getStatusConfig(
    status: LocationStatus,
    darkMode: boolean
): StatusConfig {

    switch (status) {

        case "available":
            return {
                label: "Available",

                description:
                    "Enabled location with no assigned storage rack.",

                background: darkMode
                    ? "#064E3B"
                    : "#D1FAE5",

                border: "#10B981",

                text: darkMode
                    ? "#A7F3D0"
                    : "#065F46",

                accent: darkMode
                    ? "#34D399"
                    : "#059669",

                icon: <CheckCircleRounded />,
            };

        case "occupied":
            return {
                label: "Occupied",

                description:
                    "A storage rack is assigned to this location.",

                background: darkMode
                    ? "#1E3A8A"
                    : "#DBEAFE",

                border: "#3B82F6",

                text: darkMode
                    ? "#BFDBFE"
                    : "#1E40AF",

                accent: darkMode
                    ? "#60A5FA"
                    : "#2563EB",

                icon: <Inventory2Rounded />,
            };

        case "exception":
            return {
                label: "Rack exception",

                description:
                    "The assigned storage rack is disabled and requires review.",

                background: darkMode
                    ? "#7F1D1D"
                    : "#FEE2E2",

                border: "#EF4444",

                text: darkMode
                    ? "#FECACA"
                    : "#991B1B",

                accent: darkMode
                    ? "#F87171"
                    : "#DC2626",

                icon: <WarningAmberRounded />,
            };

        case "disabled":
            return {
                label: "Disabled",

                description:
                    "This warehouse location is disabled.",

                background: darkMode
                    ? "#334155"
                    : "#E2E8F0",

                border: "#94A3B8",

                text: darkMode
                    ? "#CBD5E1"
                    : "#475569",

                accent: darkMode
                    ? "#CBD5E1"
                    : "#64748B",

                icon: <BlockRounded />,
            };
    }
}


/* =========================================================
   6. INVENTORY INTELLIGENCE ENGINE

   Uses existing inventory records without assuming
   inventory quantities or units of measure.
   ========================================================= */

function buildInventorySummary(
    inventories: InventoryMapModel[]
): InventorySummary {

    const groups = groupByMaterial(inventories);

    const materials: MaterialSummary[] = [];

    for (const [materialCode, records] of groups) {

        if (records.length === 0) {
            continue;
        }

        materials.push({
            code: String(materialCode),
            records: records.length,
        });
    }

    materials.sort(
        (first, second) =>
            second.records - first.records ||
            first.code.localeCompare(
                second.code,
                "en",
                {
                    numeric: true,
                    sensitivity: "base",
                }
            )
    );

    return {
        totalRecords: inventories.length,

        uniqueMaterials: materials.length,

        materials,
    };
}


/* =========================================================
   7. TOOLTIP DETAIL ROW
   ========================================================= */

function TooltipRow({
    label,
    value,
}: {
    label: string;
    value: ReactNode;
}) {

    return (
        <Stack
            direction="row"
            alignItems="flex-start"
            justifyContent="space-between"
            spacing={2}
        >
            <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                    flexShrink: 0,
                }}
            >
                {label}
            </Typography>

            <Typography
                component="div"
                variant="caption"
                fontWeight={700}
                sx={{
                    minWidth: 0,
                    textAlign: "right",
                    overflowWrap: "anywhere",
                }}
            >
                {value}
            </Typography>
        </Stack>
    );
}


/* =========================================================
   8. TOOLTIP INVENTORY METRIC
   ========================================================= */

function InventoryMetric({
    label,
    value,
    color,
}: {
    label: string;
    value: number;
    color: string;
}) {

    return (
        <Box
            sx={{
                p: 1.25,

                minWidth: 0,

                borderRadius: 2,

                bgcolor: alpha(color, 0.08),

                border: `1px solid ${alpha(
                    color,
                    0.20
                )}`,
            }}
        >
            <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                    display: "block",
                }}
            >
                {label}
            </Typography>

            <Typography
                variant="h6"
                fontWeight={800}
                sx={{
                    color,

                    fontVariantNumeric:
                        "tabular-nums",

                    overflowWrap: "anywhere",
                }}
            >
                {formatNumber(value)}
            </Typography>
        </Box>
    );
}


/* =========================================================
   9. LOCATION INTELLIGENCE TOOLTIP
   ========================================================= */

interface LocationTooltipProps {
    location: LocationModel;
    shelf?: ShelfMapElementModel;
    inventory: InventorySummary;
    status: StatusConfig;
}

function LocationTooltip({
    location,
    shelf,
    inventory,
    status,
}: LocationTooltipProps) {

    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const primaryColor = darkMode
        ? "#60A5FA"
        : "#2563EB";

    const purpleColor = darkMode
        ? "#C4B5FD"
        : "#7C3AED";

    return (
        <Stack
            spacing={1.5}
            sx={{
                width: 270,
                maxWidth: "100%",
            }}
        >

            {/* Location header */}

            <Stack
                direction="row"
                spacing={1}
                alignItems="center"
            >
                <Box
                    sx={{
                        width: 38,

                        height: 38,

                        flexShrink: 0,

                        display: "grid",

                        placeItems: "center",

                        borderRadius: 2,

                        bgcolor: alpha(
                            primaryColor,
                            0.12
                        ),

                        color: primaryColor,
                    }}
                >
                    <LocationOnRounded />
                </Box>

                <Box sx={{ minWidth: 0 }}>

                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        Warehouse location
                    </Typography>

                    <Typography
                        variant="subtitle1"
                        fontWeight={800}
                        sx={{
                            overflowWrap: "anywhere",
                        }}
                    >
                        {location.code}
                    </Typography>

                </Box>
            </Stack>


            {/* Operational status */}

            <Box
                sx={{
                    p: 1.25,

                    borderRadius: 2,

                    bgcolor: status.background,

                    color: status.text,

                    border: `1px solid ${status.border}`,
                }}
            >
                <Stack
                    direction="row"
                    spacing={0.75}
                    alignItems="center"
                >
                    <Box
                        sx={{
                            display: "flex",

                            "& svg": {
                                fontSize: 19,
                            },
                        }}
                    >
                        {status.icon}
                    </Box>

                    <Typography
                        variant="body2"
                        fontWeight={800}
                    >
                        {status.label}
                    </Typography>
                </Stack>

                <Typography
                    variant="caption"
                    sx={{
                        display: "block",
                        mt: 0.5,
                    }}
                >
                    {status.description}
                </Typography>
            </Box>


            {/* Location information */}

            <Stack spacing={0.75}>

                <TooltipRow
                    label="Location code"
                    value={location.code}
                />

                <TooltipRow
                    label="Warehouse area"
                    value={displayValue(
                        location.areaCode
                    )}
                />

                <TooltipRow
                    label="Location enabled"
                    value={
                        location.enabled
                            ? "Yes"
                            : "No"
                    }
                />

                <TooltipRow
                    label="Layout status"
                    value="Location library"
                />

            </Stack>


            {/* Rack information */}

            <Divider />

            <Stack spacing={0.75}>

                <Stack
                    direction="row"
                    spacing={0.75}
                    alignItems="center"
                >
                    <WarehouseRounded
                        sx={{
                            fontSize: 17,
                            color: primaryColor,
                        }}
                    />

                    <Typography
                        variant="body2"
                        fontWeight={800}
                    >
                        Rack information
                    </Typography>
                </Stack>

                <TooltipRow
                    label="Rack code"
                    value={
                        shelf
                            ? shelf.code
                            : "Not assigned"
                    }
                />

                <TooltipRow
                    label="Rack status"
                    value={
                        shelf
                            ? shelf.enabled
                                ? "Enabled"
                                : "Disabled"
                            : "No rack"
                    }
                />

            </Stack>


            {/* Inventory overview */}

            <Divider />

            <Typography
                variant="body2"
                fontWeight={800}
            >
                Inventory intelligence
            </Typography>

            <Box
                sx={{
                    display: "grid",

                    gridTemplateColumns:
                        "repeat(2, minmax(0, 1fr))",

                    gap: 1,
                }}
            >
                <InventoryMetric
                    label="Unique SKUs"
                    value={inventory.uniqueMaterials}
                    color={purpleColor}
                />

                <InventoryMetric
                    label="Inventory records"
                    value={inventory.totalRecords}
                    color={primaryColor}
                />
            </Box>


            {/* Material breakdown */}

            {inventory.materials.length > 0 && (

                <Stack spacing={0.75}>

                    <Typography
                        variant="caption"
                        color="text.secondary"
                        fontWeight={700}
                    >
                        Material breakdown
                    </Typography>

                    {inventory.materials
                        .slice(0, 6)
                        .map((material) => (

                            <Box
                                key={material.code}
                                sx={{
                                    p: 0.75,

                                    borderRadius: 1.5,

                                    bgcolor: "action.hover",
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={0.75}
                                >
                                    <CategoryRounded
                                        sx={{
                                            fontSize: 15,

                                            color:
                                                "text.secondary",
                                        }}
                                    />

                                    <Typography
                                        variant="caption"
                                        fontWeight={700}
                                        sx={{
                                            flex: 1,

                                            minWidth: 0,

                                            overflowWrap:
                                                "anywhere",
                                        }}
                                    >
                                        {material.code}
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        fontWeight={800}
                                        color="primary.main"
                                    >
                                        {formatNumber(
                                            material.records
                                        )}
                                    </Typography>
                                </Stack>
                            </Box>

                        ))}

                    {inventory.materials.length > 6 && (

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            +{
                                inventory.materials.length - 6
                            } additional materials
                        </Typography>

                    )}

                </Stack>

            )}


            {/* Drag instructions */}

            <Divider />

            <Stack
                direction="row"
                alignItems="center"
                spacing={0.75}
            >
                <OpenWithRounded
                    sx={{
                        fontSize: 16,
                        color: primaryColor,
                    }}
                />

                <Typography
                    variant="caption"
                    color="text.secondary"
                >
                    Drag onto the warehouse canvas to place
                    this location.
                </Typography>
            </Stack>

        </Stack>
    );
}


/* =========================================================
   10. MAIN DRAGGABLE LOCATION COMPONENT
   ========================================================= */

export const LocationItem = memo(
    function LocationItem(props: Props) {

        const {
            location,
            shelf,
            inventories = EMPTY_INVENTORY,
            dropEnd,
        } = props;

        const theme = useTheme();

        const darkMode =
            theme.palette.mode === "dark";

        const ref =
            useRef<HTMLDivElement | null>(null);


        /* =================================================
           11. OPERATIONAL STATUS
           ================================================= */

        const operationalStatus =
            determineLocationStatus(
                location,
                shelf
            );

        const status =
            getStatusConfig(
                operationalStatus,
                darkMode
            );

        const isDisabled =
            operationalStatus === "disabled";

        const isException =
            operationalStatus === "exception";


        /* =================================================
           12. INVENTORY SUMMARY
           ================================================= */

        const inventorySummary =
            useMemo(
                () => buildInventorySummary(
                    inventories
                ),
                [inventories]
            );

        const visibleMaterials =
            inventorySummary.materials.slice(
                0,
                MAX_VISIBLE_MATERIALS
            );

        const hiddenMaterials =
            Math.max(
                0,
                inventorySummary.materials.length -
                visibleMaterials.length
            );


        /* =================================================
           13. REACT DND INTEGRATION

           Preserves:
           - Original drag type: "location"
           - Original LocationModel payload
           - Original drop result structure
           - Original dropEnd callback

           Explicit dependencies prevent stale drag data.
           ================================================= */

        const [
            { isDragging },
            drag,
        ] = useDrag<
            LocationModel,
            LocationDropResult,
            DragCollectedProps
        >(
            () => ({

                type: DRAG_TYPE,

                item: location,

                canDrag: true,

                end: (item, monitor) => {

                    if (!item) {
                        return;
                    }

                    if (!monitor.didDrop()) {
                        return;
                    }

                    const dropResult =
                        monitor.getDropResult();

                    if (!dropResult) {
                        return;
                    }

                    if (
                        typeof dropResult.code !== "string"
                    ) {
                        return;
                    }

                    // Preserve the original removal contract.
                    // MapCanvas is responsible for accepting
                    // and placing the dragged location.

                    dropEnd(item.code);
                },

                collect: (monitor) => ({
                    isDragging:
                        monitor.isDragging(),
                }),

            }),

            [
                location,
                dropEnd,
            ]
        );


        /* =================================================
           14. DRAG CONNECTOR
           ================================================= */

        const setRef = useCallback(
            (node: HTMLDivElement | null) => {

                ref.current = node;

                drag(node);

            },
            [drag]
        );


        /* =================================================
           15. DISABLED AND EXCEPTION PATTERNS
           ================================================= */

        const backgroundPattern =
            isDisabled

                ? `repeating-linear-gradient(
                    135deg,
                    ${status.background},
                    ${status.background} 8px,
                    ${alpha(status.border, 0.22)} 8px,
                    ${alpha(status.border, 0.22)} 11px
                )`

                : isException

                    ? `repeating-linear-gradient(
                        135deg,
                        ${status.background},
                        ${status.background} 14px,
                        ${alpha(status.border, 0.07)} 14px,
                        ${alpha(status.border, 0.07)} 18px
                    )`

                    : "none";


        /* =================================================
           16. ACCESSIBILITY INFORMATION
           ================================================= */

        const accessibilityLabel = [

            `Warehouse location ${location.code}`,

            status.label,

            shelf
                ? `Rack ${shelf.code}`
                : "No assigned rack",

            `${inventorySummary.uniqueMaterials} SKUs`,

            `${inventorySummary.totalRecords} inventory records`,

            "Draggable warehouse location",

        ].join(". ");


        /* =================================================
           17. RENDER LOCATION CARD
           ================================================= */

        return (
            <Tooltip

                arrow

                placement="right"

                enterDelay={650}

                enterNextDelay={400}

                leaveDelay={0}

                disableInteractive

                disableHoverListener={isDragging}

                disableFocusListener={isDragging}

                title={
                    isDragging
                        ? ""
                        : (
                            <LocationTooltip
                                location={location}
                                shelf={shelf}
                                inventory={inventorySummary}
                                status={status}
                            />
                        )
                }

                slotProps={{
                    tooltip: {
                        sx: {
                            maxWidth: 320,

                            p: 1.75,

                            borderRadius: 3,

                            bgcolor:
                                "background.paper",

                            color:
                                "text.primary",

                            border:
                                `1px solid ${theme.palette.divider}`,

                            boxShadow:
                                darkMode
                                    ? "0 12px 36px rgba(0,0,0,0.45)"
                                    : "0 12px 36px rgba(15,23,42,0.18)",
                        },
                    },

                    arrow: {
                        sx: {
                            color:
                                "background.paper",

                            "&::before": {
                                border:
                                    `1px solid ${theme.palette.divider}`,
                            },
                        },
                    },
                }}
            >

                <Paper

                    ref={setRef}

                    elevation={0}

                    variant="outlined"

                    role="group"

                    aria-label={accessibilityLabel}

                    className={[
                        "warehouse-location-item",

                        `warehouse-location-${operationalStatus}`,

                        isDragging
                            ? "warehouse-location-dragging"
                            : "",

                    ]
                        .filter(Boolean)
                        .join(" ")}

                    data-location-code={
                        location.code
                    }

                    data-status={
                        operationalStatus
                    }

                    data-rack-code={
                        shelf?.code
                    }

                    data-inventory-count={
                        inventorySummary.totalRecords
                    }

                    data-material-count={
                        inventorySummary.uniqueMaterials
                    }

                    data-dragging={
                        isDragging
                            ? "true"
                            : "false"
                    }

                    sx={{
                        position: "relative",

                        width: CARD_WIDTH,

                        maxWidth: "100%",

                        minHeight: CARD_MIN_HEIGHT,

                        flexShrink: 0,

                        display: "flex",

                        flexDirection: "column",

                        boxSizing: "border-box",

                        borderRadius: 2,

                        overflow: "hidden",

                        bgcolor: status.background,

                        backgroundImage:
                            backgroundPattern,

                        borderColor: status.border,

                        borderWidth: 1,

                        color: status.text,

                        cursor: isDragging
                            ? "grabbing"
                            : "grab",

                        userSelect: "none",

                        opacity: isDragging
                            ? 0.40
                            : 1,

                        transition:
                            "opacity 120ms ease, box-shadow 120ms ease, border-color 120ms ease",

                        boxShadow: isDragging
                            ? "none"
                            : `0 2px 5px ${alpha(
                                status.border,
                                0.08
                            )}`,

                        "&:hover": {
                            borderColor: status.accent,

                            boxShadow: isDragging
                                ? "none"
                                : `0 4px 14px ${alpha(
                                    status.border,
                                    0.22
                                )}`,
                        },

                        "&:active": {
                            cursor: "grabbing",
                        },

                        "@media (prefers-reduced-motion: reduce)": {
                            transition: "none",
                        },
                    }}
                >

                    {/* =====================================
                        18. STATUS ACCENT STRIP
                       ===================================== */}

                    <Box
                        sx={{
                            height: 4,

                            flexShrink: 0,

                            bgcolor: status.border,

                            pointerEvents: "none",
                        }}
                    />


                    {/* =====================================
                        19. CARD CONTENT
                       ===================================== */}

                    <Stack
                        spacing={0.75}

                        sx={{
                            flex: 1,

                            minWidth: 0,

                            p: 1,

                            pointerEvents: "none",
                        }}
                    >

                        {/* Drag handle and status icon */}

                        <Stack
                            direction="row"

                            alignItems="center"

                            justifyContent="space-between"
                        >
                            <DragIndicatorRounded
                                sx={{
                                    fontSize: 19,

                                    color: status.accent,

                                    opacity: 0.75,
                                }}
                            />

                            <Box
                                sx={{
                                    display: "flex",

                                    color: status.accent,

                                    "& svg": {
                                        fontSize: 19,
                                    },
                                }}
                            >
                                {status.icon}
                            </Box>
                        </Stack>


                        {/* =================================
                            20. LOCATION IDENTIFIER
                           ================================= */}

                        <Typography

                            component="div"

                            className="warehouse-location-code"

                            title={location.code}

                            sx={{
                                width: "100%",

                                fontSize: 15,

                                fontWeight: 850,

                                lineHeight: 1.2,

                                textAlign: "center",

                                whiteSpace: "nowrap",

                                overflow: "hidden",

                                textOverflow: "ellipsis",
                            }}
                        >
                            {location.code}
                        </Typography>


                        {/* =================================
                            21. WAREHOUSE AREA
                           ================================= */}

                        {location.areaCode && (

                            <Typography

                                component="div"

                                sx={{
                                    width: "100%",

                                    fontSize: 9,

                                    fontWeight: 650,

                                    textAlign: "center",

                                    lineHeight: 1.2,

                                    opacity: 0.8,

                                    whiteSpace: "nowrap",

                                    overflow: "hidden",

                                    textOverflow: "ellipsis",
                                }}
                            >
                                Area: {location.areaCode}
                            </Typography>

                        )}


                        {/* =================================
                            22. RACK IDENTIFIER
                           ================================= */}

                        <Stack

                            direction="row"

                            spacing={0.4}

                            alignItems="center"

                            justifyContent="center"

                            sx={{
                                minWidth: 0,
                            }}
                        >
                            <WarehouseRounded
                                sx={{
                                    fontSize: 13,

                                    flexShrink: 0,

                                    opacity: 0.85,
                                }}
                            />

                            <Typography

                                component="div"

                                sx={{
                                    minWidth: 0,

                                    fontSize: 11,

                                    fontWeight: 750,

                                    lineHeight: 1.2,

                                    whiteSpace: "nowrap",

                                    overflow: "hidden",

                                    textOverflow: "ellipsis",
                                }}
                            >
                                {
                                    shelf
                                        ? shelf.code
                                        : "No assigned rack"
                                }
                            </Typography>

                        </Stack>


                        {/* =================================
                            23. MATERIAL BREAKDOWN
                           ================================= */}

                        {visibleMaterials.length > 0 && (

                            <>
                                <Divider
                                    sx={{
                                        borderColor: alpha(
                                            status.border,
                                            0.30
                                        ),
                                    }}
                                />

                                <Stack spacing={0.3}>

                                    {visibleMaterials.map(
                                        (material) => (

                                            <Stack

                                                key={
                                                    material.code
                                                }

                                                direction="row"

                                                alignItems="center"

                                                spacing={0.5}
                                            >
                                                <Typography

                                                    component="div"

                                                    sx={{
                                                        flex: 1,

                                                        minWidth: 0,

                                                        fontSize: 10,

                                                        fontWeight: 650,

                                                        lineHeight: 1.2,

                                                        whiteSpace: "nowrap",

                                                        overflow: "hidden",

                                                        textOverflow:
                                                            "ellipsis",
                                                    }}
                                                >
                                                    {material.code}
                                                </Typography>

                                                <Typography

                                                    component="div"

                                                    sx={{
                                                        flexShrink: 0,

                                                        fontSize: 10,

                                                        fontWeight: 800,
                                                    }}
                                                >
                                                    ×{
                                                        formatNumber(
                                                            material.records
                                                        )
                                                    }
                                                </Typography>

                                            </Stack>

                                        )
                                    )}

                                    {hiddenMaterials > 0 && (

                                        <Typography

                                            component="div"

                                            sx={{
                                                fontSize: 9,

                                                fontWeight: 700,

                                                textAlign: "center",

                                                opacity: 0.8,
                                            }}
                                        >
                                            +{hiddenMaterials} more SKUs
                                        </Typography>

                                    )}

                                </Stack>
                            </>

                        )}


                        {/* =================================
                            24. EMPTY INVENTORY STATE
                           ================================= */}

                        {
                            shelf &&

                            inventorySummary.totalRecords === 0 && (

                            <Typography

                                component="div"

                                sx={{
                                    fontSize: 10,

                                    textAlign: "center",

                                    opacity: 0.75,
                                }}
                            >
                                No inventory records
                            </Typography>

                        )}


                        {/* =================================
                            25. AVAILABLE LOCATION MESSAGE
                           ================================= */}

                        {operationalStatus === "available" && (

                            <Typography

                                component="div"

                                sx={{
                                    fontSize: 10,

                                    textAlign: "center",

                                    fontWeight: 650,

                                    opacity: 0.85,
                                }}
                            >
                                No rack assigned
                            </Typography>

                        )}

                    </Stack>


                    {/* =====================================
                        26. INVENTORY SUMMARY STRIP
                       ===================================== */}

                    {inventorySummary.totalRecords > 0 && (

                        <Box
                            sx={{
                                px: 0.75,

                                py: 0.6,

                                bgcolor: alpha(
                                    status.accent,
                                    0.08
                                ),

                                borderTop:
                                    `1px solid ${alpha(
                                        status.border,
                                        0.25
                                    )}`,

                                pointerEvents: "none",
                            }}
                        >
                            <Stack

                                direction="row"

                                alignItems="center"

                                justifyContent="center"

                                spacing={0.4}
                            >
                                <LayersRounded
                                    sx={{
                                        fontSize: 12,
                                    }}
                                />

                                <Typography

                                    component="div"

                                    sx={{
                                        fontSize: 9,

                                        fontWeight: 750,

                                        textAlign: "center",

                                        lineHeight: 1.3,
                                    }}
                                >
                                    {
                                        formatNumber(
                                            inventorySummary.uniqueMaterials
                                        )
                                    } SKUs

                                    {" · "}

                                    {
                                        formatNumber(
                                            inventorySummary.totalRecords
                                        )
                                    } records
                                </Typography>

                            </Stack>
                        </Box>

                    )}


                    {/* =====================================
                        27. OPERATIONAL STATUS FOOTER
                       ===================================== */}

                    <Box
                        sx={{
                            px: 0.75,

                            py: 0.65,

                            bgcolor: alpha(
                                status.accent,
                                0.12
                            ),

                            borderTop:
                                `1px solid ${alpha(
                                    status.border,
                                    0.25
                                )}`,

                            pointerEvents: "none",
                        }}
                    >
                        <Stack

                            direction="row"

                            alignItems="center"

                            justifyContent="center"

                            spacing={0.5}
                        >
                            <Box
                                sx={{
                                    width: 6,

                                    height: 6,

                                    flexShrink: 0,

                                    borderRadius: "50%",

                                    bgcolor: status.accent,
                                }}
                            />

                            <Typography

                                component="div"

                                sx={{
                                    fontSize: 10,

                                    fontWeight: 800,

                                    textAlign: "center",

                                    lineHeight: 1.2,
                                }}
                            >
                                {status.label}
                            </Typography>

                        </Stack>
                    </Box>


                    {/* =====================================
                        28. DRAGGING STATE OVERLAY
                       ===================================== */}

                    {isDragging && (

                        <Box
                            sx={{
                                position: "absolute",

                                inset: 0,

                                display: "flex",

                                alignItems: "center",

                                justifyContent: "center",

                                flexDirection: "column",

                                gap: 0.5,

                                bgcolor: alpha(
                                    status.background,
                                    0.92
                                ),

                                color: status.text,

                                pointerEvents: "none",
                            }}
                        >
                            <OpenWithRounded
                                sx={{
                                    fontSize: 28,
                                }}
                            />

                            <Typography

                                variant="caption"

                                fontWeight={800}
                            >
                                Moving location
                            </Typography>

                        </Box>

                    )}

                </Paper>

            </Tooltip>
        );
    }
);

LocationItem.displayName = "LocationItem";