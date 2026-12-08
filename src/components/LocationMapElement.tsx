import {
    memo,
    useMemo,
    type ReactNode,
} from "react";

import {
    Box,
    Chip,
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
    LockRounded,
    CheckCircleRounded,
    WarningAmberRounded,
    BlockRounded,
    LocalShippingRounded,
    ArrowDownwardRounded,
    ArrowUpwardRounded,
    LocationOnRounded,
    CategoryRounded,
} from "@mui/icons-material";

import type {
    LocationMapElementModel,
} from "../types/location";

import {
    getLocationStyle,
} from "../types/map";

import type {
    ShelfMapElementModel,
} from "../types/shelf";

import type {
    TransportTaskMapModel,
} from "../types/transportTask";

import {
    groupByMaterial,
    type InventoryMapModel,
} from "../types/inventory";


/* =========================================================
   WCM INTELLIGENCE
   Warehouse Location Visualization Engine

   Features:
   - Operational status visualization
   - Inventory intelligence
   - Rack assignment visibility
   - Incoming and outgoing transport indicators
   - Responsive map labels
   - Zoom-aware information density
   - Search selection highlighting
   - English tooltips
   - Dark mode
   ========================================================= */


/* =========================================================
   1. COMPONENT TYPES
   ========================================================= */

interface Props {
    location: LocationMapElementModel;
    shelf?: ShelfMapElementModel;
    inventories: InventoryMapModel[];
    arriveTasks: TransportTaskMapModel[];
    leaveTask?: TransportTaskMapModel;
    onlyShelf: boolean;
    selected: boolean;
    className: string;
}

type LocationStatus =
    | "available"
    | "occupied"
    | "reserved"
    | "in-transit"
    | "exception"
    | "disabled";

interface StatusStyle {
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
    name: string;
    containers: number;
    quantity: number;
    invalidQuantity: boolean;
}

interface InventorySummary {
    containers: number;
    totalQuantity: number;
    uniqueMaterials: number;
    invalidQuantityCount: number;
    materials: MaterialSummary[];
}


/* =========================================================
   2. FORMAT UTILITIES
   ========================================================= */

const quantityFormatter = new Intl.NumberFormat(
    "en-US",
    {
        maximumFractionDigits: 3,
    }
);

const compactFormatter = new Intl.NumberFormat(
    "en-US",
    {
        notation: "compact",
        maximumFractionDigits: 1,
    }
);

function formatQuantity(value: number): string {
    if (!Number.isFinite(value)) {
        return "—";
    }

    return quantityFormatter.format(value);
}

function formatCompactQuantity(value: number): string {
    if (!Number.isFinite(value)) {
        return "—";
    }

    return compactFormatter.format(value);
}

function normalizeQuantity(value: unknown): number | null {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return null;
    }

    const quantity = Number(value);

    return Number.isFinite(quantity)
        ? quantity
        : null;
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
   3. OPERATIONAL STATUS ENGINE

   Status priority:
   1. Disabled location
   2. Disabled rack
   3. Outgoing transport
   4. Incoming transport
   5. Occupied
   6. Available
   ========================================================= */

function determineLocationStatus(
    location: LocationMapElementModel,
    shelf: ShelfMapElementModel | undefined,
    arriveTasks: TransportTaskMapModel[],
    leaveTask: TransportTaskMapModel | undefined
): LocationStatus {

    if (!location.enabled) {
        return "disabled";
    }

    if (shelf && !shelf.enabled) {
        return "exception";
    }

    if (leaveTask) {
        return "in-transit";
    }

    if (arriveTasks.length > 0) {
        return "reserved";
    }

    if (shelf) {
        return "occupied";
    }

    return "available";
}


/* =========================================================
   4. WAREHOUSE STATUS COLOR SYSTEM
   ========================================================= */

function getStatusStyle(
    status: LocationStatus,
    darkMode: boolean
): StatusStyle {

    switch (status) {

        case "available":
            return {
                label: "Available",

                description:
                    "Enabled location with no assigned rack or associated transport task.",

                background: darkMode
                    ? "#103D32"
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
                    ? "#172F55"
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


        case "reserved":
            return {
                label: "Reserved",

                description:
                    "An incoming transport task is associated with this location.",

                background: darkMode
                    ? "#493414"
                    : "#FEF3C7",

                border: "#F59E0B",

                text: darkMode
                    ? "#FDE68A"
                    : "#92400E",

                accent: darkMode
                    ? "#FBBF24"
                    : "#D97706",

                icon: <LockRounded />,
            };


        case "in-transit":
            return {
                label: "Outgoing transport",

                description:
                    "An outgoing transport task is associated with this location.",

                background: darkMode
                    ? "#35265B"
                    : "#EDE9FE",

                border: "#8B5CF6",

                text: darkMode
                    ? "#DDD6FE"
                    : "#5B21B6",

                accent: darkMode
                    ? "#C4B5FD"
                    : "#7C3AED",

                icon: <LocalShippingRounded />,
            };


        case "exception":
            return {
                label: "Rack exception",

                description:
                    "The associated storage rack is disabled and requires review.",

                background: darkMode
                    ? "#4C2028"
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
                    "This storage location is disabled.",

                background: darkMode
                    ? "#263244"
                    : "#E2E8F0",

                border: "#94A3B8",

                text: darkMode
                    ? "#CBD5E1"
                    : "#475569",

                accent: darkMode
                    ? "#94A3B8"
                    : "#64748B",

                icon: <BlockRounded />,
            };
    }
}


/* =========================================================
   5. INVENTORY INTELLIGENCE ENGINE
   ========================================================= */

function buildInventorySummary(
    inventories: InventoryMapModel[]
): InventorySummary {

    let totalQuantity = 0;

    let invalidQuantityCount = 0;

    for (const inventory of inventories) {

        const quantity = normalizeQuantity(
            inventory.qty
        );

        if (quantity === null) {
            invalidQuantityCount++;
        } else {
            totalQuantity += quantity;
        }
    }

    const materials: MaterialSummary[] = [];

    const groups = groupByMaterial(inventories);

    for (const [materialCode, records] of groups) {

        if (records.length === 0) {
            continue;
        }

        let quantity = 0;

        let invalidQuantity = false;

        for (const inventory of records) {

            const value = normalizeQuantity(
                inventory.qty
            );

            if (value === null) {
                invalidQuantity = true;
            } else {
                quantity += value;
            }
        }

        materials.push({
            code: String(materialCode),

            name: String(
                records[0].materialName ?? ""
            ),

            containers: records.length,

            quantity,

            invalidQuantity,
        });
    }

    materials.sort(
        (a, b) =>
            b.containers - a.containers ||
            a.code.localeCompare(
                b.code,
                "en",
                {
                    numeric: true,
                }
            )
    );

    return {
        containers: inventories.length,

        totalQuantity,

        uniqueMaterials: materials.length,

        invalidQuantityCount,

        materials,
    };
}


/* =========================================================
   6. TOOLTIP DETAIL ROW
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
            spacing={2}
            alignItems="flex-start"
            justifyContent="space-between"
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
                    textAlign: "right",
                    overflowWrap: "anywhere",
                    minWidth: 0,
                }}
            >
                {value}
            </Typography>
        </Stack>
    );
}


/* =========================================================
   7. TOOLTIP METRIC
   ========================================================= */

function TooltipMetric({
    label,
    value,
    color,
}: {
    label: string;
    value: string | number;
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
                    0.18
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
                variant="subtitle1"
                fontWeight={800}
                sx={{
                    color,

                    fontVariantNumeric:
                        "tabular-nums",

                    overflowWrap: "anywhere",
                }}
            >
                {value}
            </Typography>
        </Box>
    );
}


/* =========================================================
   8. WAREHOUSE LOCATION TOOLTIP
   ========================================================= */

interface LocationTooltipProps {
    location: LocationMapElementModel;
    shelf?: ShelfMapElementModel;
    inventory: InventorySummary;
    status: StatusStyle;
    incomingTasks: number;
    outgoingTask: boolean;
    incomingRack: boolean;
}

function LocationTooltip({
    location,
    shelf,
    inventory,
    status,
    incomingTasks,
    outgoingTask,
    incomingRack,
}: LocationTooltipProps) {

    const theme = useTheme();

    const darkMode =
        theme.palette.mode === "dark";

    const blue = darkMode
        ? "#60A5FA"
        : "#2563EB";

    const green = darkMode
        ? "#34D399"
        : "#059669";

    const purple = darkMode
        ? "#C4B5FD"
        : "#7C3AED";

    return (
        <Stack
            spacing={1.5}
            sx={{
                width: 285,
                maxWidth: "100%",
            }}
        >

            {/* Location header */}

            <Stack
                direction="row"
                alignItems="center"
                spacing={1.25}
            >
                <Box
                    sx={{
                        width: 38,

                        height: 38,

                        display: "grid",

                        placeItems: "center",

                        borderRadius: 2,

                        bgcolor: alpha(
                            blue,
                            0.12
                        ),

                        color: blue,
                    }}
                >
                    <LocationOnRounded />
                </Box>

                <Box sx={{ minWidth: 0 }}>
                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        WCM Intelligence
                    </Typography>

                    <Typography
                        variant="subtitle1"
                        fontWeight={800}
                        sx={{
                            overflowWrap: "anywhere",
                        }}
                    >
                        Location {location.code}
                    </Typography>
                </Box>
            </Stack>


            {/* Operational status */}

            <Box
                sx={{
                    p: 1.25,

                    borderRadius: 2,

                    bgcolor: status.background,

                    border: `1px solid ${status.border}`,

                    color: status.text,
                }}
            >
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                >
                    <Box
                        sx={{
                            display: "flex",

                            "& svg": {
                                fontSize: 20,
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


            {/* Warehouse identifiers */}

            <Stack spacing={0.75}>
                <TooltipRow
                    label="Warehouse area"
                    value={displayValue(
                        location.areaCode
                    )}
                />

                <TooltipRow
                    label="External WMS code"
                    value={displayValue(
                        location.externalCode
                    )}
                />

                <TooltipRow
                    label="Storage level"
                    value={displayValue(
                        location.level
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
                    label="Incoming task lock"
                    value={
                        incomingTasks > 0
                            ? "Locked"
                            : "Unlocked"
                    }
                />
            </Stack>


            {/* Rack information */}

            {shelf && (
                <>
                    <Divider />

                    <Stack spacing={0.75}>
                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={0.75}
                        >
                            <WarehouseRounded
                                sx={{
                                    fontSize: 17,
                                    color: blue,
                                }}
                            />

                            <Typography
                                variant="body2"
                                fontWeight={800}
                            >
                                Storage rack
                            </Typography>
                        </Stack>

                        <TooltipRow
                            label="Rack code"
                            value={shelf.code}
                        />

                        <TooltipRow
                            label="Rack model"
                            value={displayValue(
                                shelf.model
                            )}
                        />

                        <TooltipRow
                            label="Rack status"
                            value={
                                shelf.enabled
                                    ? "Enabled"
                                    : "Disabled"
                            }
                        />

                        <TooltipRow
                            label="Assignment"
                            value={
                                incomingRack
                                    ? "Incoming rack"
                                    : "Assigned rack"
                            }
                        />
                    </Stack>
                </>
            )}


            {/* Inventory metrics */}

            {shelf && (
                <>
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
                                "repeat(3, minmax(0, 1fr))",

                            gap: 0.75,
                        }}
                    >
                        <TooltipMetric
                            label="Quantity"
                            value={
                                inventory.invalidQuantityCount > 0
                                    ? "Partial"
                                    : formatCompactQuantity(
                                        inventory.totalQuantity
                                    )
                            }
                            color={blue}
                        />

                        <TooltipMetric
                            label="SKUs"
                            value={
                                inventory.uniqueMaterials
                            }
                            color={purple}
                        />

                        <TooltipMetric
                            label="Containers"
                            value={
                                inventory.containers
                            }
                            color={green}
                        />
                    </Box>

                    {inventory.invalidQuantityCount > 0 && (
                        <Typography
                            variant="caption"
                            color="warning.main"
                        >
                            Recorded quantity:{" "}
                            {formatQuantity(
                                inventory.totalQuantity
                            )}.{" "}
                            {inventory.invalidQuantityCount}{" "}
                            record(s) contain invalid or
                            missing quantities.
                        </Typography>
                    )}
                </>
            )}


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
                        .slice(0, 5)
                        .map((material) => (
                            <Box
                                key={material.code}
                                sx={{
                                    p: 0.75,

                                    borderRadius: 1.5,

                                    bgcolor:
                                        "action.hover",
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={1}
                                >
                                    <CategoryRounded
                                        sx={{
                                            fontSize: 16,

                                            color:
                                                "text.secondary",
                                        }}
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
                                            sx={{
                                                display: "block",

                                                overflowWrap:
                                                    "anywhere",
                                            }}
                                        >
                                            {material.code}
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {material.containers}{" "}
                                            container(s)
                                        </Typography>
                                    </Box>

                                    <Typography
                                        variant="caption"
                                        fontWeight={800}
                                        color="primary.main"
                                    >
                                        {material.invalidQuantity
                                            ? "Partial"
                                            : formatQuantity(
                                                material.quantity
                                            )}
                                    </Typography>
                                </Stack>
                            </Box>
                        ))}

                    {inventory.materials.length > 5 && (
                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            +{inventory.materials.length - 5}{" "}
                            additional SKU(s)
                        </Typography>
                    )}
                </Stack>
            )}


            {/* Transport intelligence */}

            {(incomingTasks > 0 || outgoingTask) && (
                <>
                    <Divider />

                    <Typography
                        variant="body2"
                        fontWeight={800}
                    >
                        Transport operations
                    </Typography>

                    <Stack
                        direction="row"
                        spacing={0.75}
                        useFlexGap
                        flexWrap="wrap"
                    >
                        {incomingTasks > 0 && (
                            <Chip
                                size="small"
                                icon={<ArrowDownwardRounded />}
                                label={`${incomingTasks} incoming`}
                                color="warning"
                                variant="outlined"
                            />
                        )}

                        {outgoingTask && (
                            <Chip
                                size="small"
                                icon={<ArrowUpwardRounded />}
                                label="Outgoing task"
                                color="secondary"
                                variant="outlined"
                            />
                        )}
                    </Stack>
                </>
            )}


            {/* Interaction instructions */}

            <Divider />

            <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                    textAlign: "center",
                }}
            >
                Click to select · Double-click for details
            </Typography>

        </Stack>
    );
}


/* =========================================================
   9. MAIN WAREHOUSE LOCATION COMPONENT
   ========================================================= */

export const LocationMapElement = memo(
    function LocationMapElement(props: Props) {

        const {
            location,
            shelf,
            inventories,
            arriveTasks,
            leaveTask,
            onlyShelf,
            selected,
            className,
        } = props;

        const theme = useTheme();

        const darkMode =
            theme.palette.mode === "dark";


        /* =================================================
           10. LOCATION DIMENSIONS
           ================================================= */

        const width = Math.max(
            1,
            location.w
        );

        const height = Math.max(
            1,
            location.h
        );

        const minimumDimension = Math.min(
            width,
            height
        );

        const compactLocation =
            minimumDimension < 65;

        const tinyLocation =
            minimumDimension < 35;

        const detailedView =
            !onlyShelf &&
            !compactLocation;


        /* =================================================
           11. TRANSPORT STATE
           ================================================= */

        const incomingTasks =
            arriveTasks.length;

        const hasIncomingTask =
            incomingTasks > 0;

        const hasOutgoingTask =
            Boolean(leaveTask);

        const incomingRack =
            Boolean(
                hasIncomingTask &&
                shelf &&
                shelf.locationCode == null
            );


        /* =================================================
           12. LOCATION STATUS
           ================================================= */

        const operationalStatus =
            determineLocationStatus(
                location,
                shelf,
                arriveTasks,
                leaveTask
            );

        const status =
            getStatusStyle(
                operationalStatus,
                darkMode
            );


        /* =================================================
           13. INVENTORY SUMMARY
           ================================================= */

        const inventorySummary =
            useMemo(
                () => buildInventorySummary(
                    inventories
                ),
                [inventories]
            );


        /* =================================================
           14. ADAPTIVE FONT SIZES
           ================================================= */

        const locationFontSize =
            Math.max(
                8,
                Math.min(
                    17,
                    minimumDimension * 0.18
                )
            );

        const rackFontSize =
            Math.max(
                7,
                Math.min(
                    13,
                    minimumDimension * 0.135
                )
            );

        const materialFontSize =
            Math.max(
                7,
                Math.min(
                    11,
                    minimumDimension * 0.105
                )
            );

        const statusFontSize =
            Math.max(
                7,
                Math.min(
                    10,
                    minimumDimension * 0.105
                )
            );

        const statusIconSize =
            Math.max(
                9,
                Math.min(
                    20,
                    minimumDimension * 0.20
                )
            );


        /* =================================================
           15. INFORMATION DENSITY

           Limit material rows to available map space.
           ================================================= */

        const reservedLabelHeight =
            locationFontSize * 1.2 +
            rackFontSize * 1.2 +
            statusFontSize * 2.4 +
            20;

        const availableMaterialHeight =
            Math.max(
                0,
                height - reservedLabelHeight
            );

        const maximumMaterialRows =
            detailedView
                ? Math.max(
                    0,
                    Math.min(
                        3,
                        Math.floor(
                            availableMaterialHeight /
                            (materialFontSize * 1.4)
                        )
                    )
                )
                : 0;

        const visibleMaterials =
            inventorySummary.materials.slice(
                0,
                maximumMaterialRows
            );

        const hiddenMaterials =
            Math.max(
                0,
                inventorySummary.materials.length -
                visibleMaterials.length
            );


        /* =================================================
           16. ORIGINAL MAP GEOMETRY

           Preserve existing positioning, rotation,
           incoming rack and selection calculations.
           ================================================= */

        const originalStyle =
            getLocationStyle(
                location,
                incomingRack,
                selected
            );


        /* =================================================
           17. VISUAL STYLES
           ================================================= */

        const selectedColor =
            darkMode
                ? "#22D3EE"
                : "#0891B2";

        const isDisabled =
            operationalStatus === "disabled";

        const isException =
            operationalStatus === "exception";

        const backgroundPattern =
            isDisabled
                ? `repeating-linear-gradient(
                    135deg,
                    ${status.background},
                    ${status.background} 7px,
                    ${alpha(status.border, 0.25)} 7px,
                    ${alpha(status.border, 0.25)} 10px
                )`
                : isException
                    ? `repeating-linear-gradient(
                        135deg,
                        ${status.background},
                        ${status.background} 12px,
                        ${alpha(status.border, 0.09)} 12px,
                        ${alpha(status.border, 0.09)} 16px
                    )`
                    : undefined;


        /* =================================================
           18. LOCATION ACCESSIBILITY LABEL
           ================================================= */

        const accessibilityLabel = [
            `Location ${location.code}`,

            status.label,

            shelf
                ? `Rack ${shelf.code}`
                : "No assigned rack",

            `${inventorySummary.uniqueMaterials} SKUs`,

            `${inventorySummary.containers} containers`,

            inventorySummary.invalidQuantityCount > 0
                ? "Partial quantity data"
                : `${formatQuantity(
                    inventorySummary.totalQuantity
                )} recorded quantity`,

            `${incomingTasks} incoming tasks`,

            hasOutgoingTask
                ? "Outgoing transport task"
                : "No outgoing transport task",

            selected
                ? "Selected"
                : "",
        ]
            .filter(Boolean)
            .join(". ");


        /* =================================================
           19. RENDER WAREHOUSE LOCATION
           ================================================= */

        return (
            <Tooltip
                arrow

                placement="top"

                enterDelay={500}

                enterNextDelay={350}

                leaveDelay={0}

                disableInteractive

                disableHoverListener={onlyShelf}

                title={
                    <LocationTooltip
                        location={location}
                        shelf={shelf}
                        inventory={inventorySummary}
                        status={status}
                        incomingTasks={incomingTasks}
                        outgoingTask={hasOutgoingTask}
                        incomingRack={incomingRack}
                    />
                }

                slotProps={{
                    tooltip: {
                        sx: {
                            maxWidth: 340,

                            p: 1.75,

                            bgcolor:
                                "background.paper",

                            color:
                                "text.primary",

                            borderRadius: 3,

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
                    elevation={0}

                    variant="outlined"

                    className={[
                        className,

                        `map-status-${operationalStatus}`,

                        selected
                            ? "selected"
                            : "",

                        incomingRack
                            ? "map-incoming-rack"
                            : "",

                        hasOutgoingTask
                            ? "map-outgoing-task"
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

                    data-selected={
                        selected
                            ? "true"
                            : "false"
                    }

                    data-rack-code={
                        shelf?.code
                    }

                    data-incoming-tasks={
                        incomingTasks
                    }

                    data-outgoing-task={
                        hasOutgoingTask
                            ? "true"
                            : "false"
                    }

                    data-inventory-count={
                        inventorySummary.containers
                    }

                    aria-label={
                        accessibilityLabel
                    }

                    style={{
                        ...originalStyle,

                        width,

                        height,

                        boxSizing: "border-box",

                        backgroundColor:
                            status.background,

                        backgroundImage:
                            backgroundPattern ?? "none",

                        borderColor:
                            selected
                                ? selectedColor
                                : status.border,

                        borderWidth:
                            selected
                                ? 2
                                : 1,

                        borderStyle:
                            incomingRack
                                ? "dashed"
                                : "solid",

                        color:
                            status.text,

                        opacity: 1,

                        outline:
                            selected
                                ? `2px solid ${selectedColor}`
                                : undefined,

                        outlineOffset:
                            selected
                                ? 2
                                : undefined,

                        boxShadow:
                            selected
                                ? `0 0 12px ${alpha(
                                    selectedColor,
                                    0.35
                                )}`
                                : undefined,
                    }}

                    sx={{
                        borderRadius:
                            tinyLocation
                                ? "2px"
                                : "5px",

                        overflow: "hidden",

                        cursor: "pointer",

                        userSelect: "none",

                        transition:
                            "box-shadow 120ms ease, border-color 120ms ease",

                        "&:hover": {
                            boxShadow:
                                `0 0 10px ${alpha(
                                    status.border,
                                    0.4
                                )}`,

                            zIndex: 10,
                        },

                        "&:focus-visible": {
                            outline:
                                `2px solid ${selectedColor}`,

                            outlineOffset: 2,
                        },

                        "@media (prefers-reduced-motion: reduce)": {
                            transition: "none",
                        },
                    }}
                >

                    {/* =====================================
                        20. LOCATION CONTENT

                        Pointer events remain on the root
                        element for ViewPort click handling.
                       ===================================== */}

                    <Box
                        sx={{
                            position: "relative",

                            width: "100%",

                            height: "100%",

                            overflow: "hidden",

                            pointerEvents: "none",

                            display: "flex",

                            flexDirection: "column",
                        }}
                    >

                        {/* Status accent strip */}

                        <Box
                            sx={{
                                position: "absolute",

                                top: 0,

                                left: 0,

                                right: 0,

                                height:
                                    tinyLocation
                                        ? 2
                                        : 3,

                                bgcolor:
                                    status.border,
                            }}
                        />


                        {/* =============================
                            21. OPERATIONAL STATUS ICON
                           ============================= */}

                        {!tinyLocation && (
                            <Box
                                sx={{
                                    position: "absolute",

                                    top: 5,

                                    right: 4,

                                    color:
                                        status.accent,

                                    display: "flex",

                                    alignItems: "center",

                                    justifyContent: "center",

                                    "& svg": {
                                        fontSize:
                                            statusIconSize,
                                    },
                                }}
                            >
                                {status.icon}
                            </Box>
                        )}


                        {/* =============================
                            22. TRANSPORT INDICATORS
                           ============================= */}

                        {!tinyLocation &&
                            (hasIncomingTask ||
                                hasOutgoingTask) && (

                            <Stack
                                direction="row"

                                spacing={0.25}

                                sx={{
                                    position: "absolute",

                                    left: 4,

                                    top: 5,
                                }}
                            >

                                {hasIncomingTask && (
                                    <Box
                                        sx={{
                                            display: "flex",

                                            alignItems: "center",

                                            justifyContent: "center",

                                            minWidth: 13,

                                            height: 14,

                                            px: 0.25,

                                            borderRadius: "3px",

                                            bgcolor:
                                                darkMode
                                                    ? "#78350F"
                                                    : "#FDE68A",

                                            color:
                                                darkMode
                                                    ? "#FDE68A"
                                                    : "#92400E",
                                        }}
                                    >
                                        <ArrowDownwardRounded
                                            sx={{
                                                fontSize: 10,
                                            }}
                                        />

                                        {incomingTasks > 1 && (
                                            <Typography
                                                sx={{
                                                    fontSize: 8,

                                                    fontWeight: 800,
                                                }}
                                            >
                                                {incomingTasks}
                                            </Typography>
                                        )}
                                    </Box>
                                )}

                                {hasOutgoingTask && (
                                    <Box
                                        sx={{
                                            display: "grid",

                                            placeItems: "center",

                                            width: 14,

                                            height: 14,

                                            borderRadius: "3px",

                                            bgcolor:
                                                darkMode
                                                    ? "#4C1D95"
                                                    : "#DDD6FE",

                                            color:
                                                darkMode
                                                    ? "#DDD6FE"
                                                    : "#6D28D9",
                                        }}
                                    >
                                        <ArrowUpwardRounded
                                            sx={{
                                                fontSize: 10,
                                            }}
                                        />
                                    </Box>
                                )}

                            </Stack>
                        )}


                        {/* =============================
                            23. MAIN LOCATION LABELS
                           ============================= */}

                        <Stack
                            spacing={0.2}

                            alignItems="center"

                            justifyContent="center"

                            sx={{
                                flex: 1,

                                minHeight: 0,

                                minWidth: 0,

                                px: tinyLocation
                                    ? 0.25
                                    : 0.5,

                                pt: tinyLocation
                                    ? 0.25
                                    : compactLocation
                                        ? 0.75
                                        : 1.5,

                                pb: 0.5,

                                overflow: "hidden",
                            }}
                        >

                            {/* Location identifier */}

                            <Typography
                                component="div"

                                className="map-location-label"

                                sx={{
                                    width: "100%",

                                    fontSize:
                                        locationFontSize,

                                    fontWeight: 850,

                                    lineHeight: 1.15,

                                    textAlign: "center",

                                    whiteSpace: "nowrap",

                                    overflow: "hidden",

                                    textOverflow: "ellipsis",

                                    color:
                                        status.text,
                                }}
                            >
                                {location.code}
                            </Typography>


                            {/* Rack identifier */}

                            {shelf && !tinyLocation && (
                                <Typography
                                    component="div"

                                    className="map-location-sublabel"

                                    sx={{
                                        width: "100%",

                                        fontSize:
                                            rackFontSize,

                                        fontWeight: 700,

                                        lineHeight: 1.15,

                                        textAlign: "center",

                                        whiteSpace: "nowrap",

                                        overflow: "hidden",

                                        textOverflow: "ellipsis",

                                        opacity: 0.9,
                                    }}
                                >
                                    {shelf.code}
                                </Typography>
                            )}


                            {/* Available location label */}

                            {!shelf &&
                                !onlyShelf &&
                                !compactLocation &&
                                operationalStatus === "available" && (

                                <Typography
                                    sx={{
                                        fontSize:
                                            statusFontSize,

                                        fontWeight: 700,

                                        lineHeight: 1.15,

                                        color:
                                            status.accent,
                                    }}
                                >
                                    Available
                                </Typography>
                            )}


                            {/* Incoming rack label */}

                            {incomingRack &&
                                !onlyShelf &&
                                !compactLocation && (

                                <Typography
                                    sx={{
                                        fontSize:
                                            statusFontSize,

                                        fontWeight: 700,

                                        lineHeight: 1.15,

                                        color:
                                            status.accent,
                                    }}
                                >
                                    Incoming rack
                                </Typography>
                            )}


                            {/* Disabled location label */}

                            {isDisabled &&
                                !onlyShelf &&
                                !compactLocation && (

                                <Typography
                                    sx={{
                                        fontSize:
                                            statusFontSize,

                                        fontWeight: 800,

                                        lineHeight: 1.15,
                                    }}
                                >
                                    Disabled
                                </Typography>
                            )}


                            {/* Rack exception label */}

                            {isException &&
                                !onlyShelf &&
                                !compactLocation && (

                                <Typography
                                    sx={{
                                        fontSize:
                                            statusFontSize,

                                        fontWeight: 800,

                                        lineHeight: 1.15,
                                    }}
                                >
                                    Rack exception
                                </Typography>
                            )}


                            {/* =========================
                                24. INVENTORY MATERIALS
                               ========================= */}

                            {detailedView &&
                                visibleMaterials.length > 0 && (

                                <Stack
                                    spacing={0.1}

                                    sx={{
                                        width: "100%",

                                        mt: 0.3,

                                        minHeight: 0,

                                        overflow: "hidden",
                                    }}
                                >

                                    {visibleMaterials.map(
                                        (material) => (

                                        <Typography
                                            key={material.code}

                                            component="div"

                                            sx={{
                                                width: "100%",

                                                fontSize:
                                                    materialFontSize,

                                                fontWeight: 550,

                                                lineHeight: 1.15,

                                                textAlign: "center",

                                                whiteSpace: "nowrap",

                                                overflow: "hidden",

                                                textOverflow: "ellipsis",
                                            }}
                                        >
                                            {material.code}

                                            {material.containers > 1
                                                ? ` ×${material.containers}`
                                                : ""}
                                        </Typography>

                                    ))}

                                    {hiddenMaterials > 0 && (
                                        <Typography
                                            sx={{
                                                fontSize:
                                                    materialFontSize,

                                                fontWeight: 700,

                                                textAlign: "center",

                                                lineHeight: 1.1,

                                                opacity: 0.8,
                                            }}
                                        >
                                            +{hiddenMaterials} SKUs
                                        </Typography>
                                    )}

                                </Stack>
                            )}

                        </Stack>


                        {/* =============================
                            25. INVENTORY QUANTITY STRIP
                           ============================= */}

                        {detailedView &&
                            shelf &&
                            inventorySummary.containers > 0 && (

                            <Box
                                className="map-location-quantity"

                                sx={{
                                    flexShrink: 0,

                                    minWidth: 0,

                                    px: 0.5,

                                    py: 0.3,

                                    bgcolor:
                                        alpha(
                                            status.accent,
                                            0.10
                                        ),

                                    borderTop:
                                        `1px solid ${alpha(
                                            status.border,
                                            0.25
                                        )}`,
                                }}
                            >
                                <Stack
                                    direction="row"

                                    alignItems="center"

                                    justifyContent="center"

                                    spacing={0.35}
                                >
                                    <Inventory2Rounded
                                        sx={{
                                            fontSize:
                                                statusFontSize + 2,
                                        }}
                                    />

                                    <Typography
                                        component="div"

                                        sx={{
                                            fontSize:
                                                statusFontSize,

                                            fontWeight: 800,

                                            lineHeight: 1.1,

                                            whiteSpace: "nowrap",

                                            overflow: "hidden",

                                            textOverflow: "ellipsis",

                                            fontVariantNumeric:
                                                "tabular-nums",
                                        }}
                                    >
                                        {inventorySummary.invalidQuantityCount > 0
                                            ? "Partial qty"
                                            : `${formatCompactQuantity(
                                                inventorySummary.totalQuantity
                                            )} qty`}
                                    </Typography>
                                </Stack>
                            </Box>
                        )}


                        {/* =============================
                            26. COMPACT STATUS INDICATOR
                           ============================= */}

                        {onlyShelf &&
                            !tinyLocation &&
                            inventorySummary.containers > 0 && (

                            <Box
                                sx={{
                                    position: "absolute",

                                    bottom: 3,

                                    right: 4,

                                    px: 0.4,

                                    py: 0.1,

                                    borderRadius: "3px",

                                    bgcolor:
                                        alpha(
                                            status.accent,
                                            0.15
                                        ),
                                }}
                            >
                                <Typography
                                    sx={{
                                        fontSize:
                                            Math.max(
                                                7,
                                                statusFontSize
                                            ),

                                        fontWeight: 800,

                                        lineHeight: 1.1,
                                    }}
                                >
                                    {inventorySummary.containers}
                                </Typography>
                            </Box>
                        )}


                        {/* =============================
                            27. SELECTED LOCATION
                           ============================= */}

                        {selected && (
                            <Box
                                sx={{
                                    position: "absolute",

                                    bottom: 0,

                                    left: 0,

                                    right: 0,

                                    height: 3,

                                    bgcolor:
                                        selectedColor,
                                }}
                            />
                        )}

                    </Box>
                </Paper>
            </Tooltip>
        );
    }
);

LocationMapElement.displayName =
    "LocationMapElement";