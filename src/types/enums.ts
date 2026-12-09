/* =========================================================
   VID WMS
   CENTRALIZED WAREHOUSE STATUS AND EVENT SYSTEM

   - English localization
   - Transport task status definitions
   - Inventory status definitions
   - Warehouse location visual statuses
   - Consistent operational colors
   - Type-safe event identifiers
   - Backward-compatible status codes
   ========================================================= */


/* =========================================================
   1. SHARED TYPES
   ========================================================= */

export type OperationalSeverity =
    | "default"
    | "info"
    | "success"
    | "warning"
    | "error";

export interface StatusMetadata {
    label: string;
    description: string;
    severity: OperationalSeverity;
    color: string;
    background: string;
    border: string;
    darkColor: string;
    darkBackground: string;
    darkBorder: string;
}

export interface StatusColors {
    color: string;
    background: string;
    border: string;
}


/* =========================================================
   2. GENERIC STATUS LOOKUP

   Preserve the original null fallback for compatibility.
   ========================================================= */

export function getStatusName(
    status: number,
    obj: { [key: number]: string }
): string | null {
    return Object.prototype.hasOwnProperty.call(obj, status)
        ? obj[status]
        : null;
}


/* =========================================================
   3. GLOBAL APPLICATION EVENTS

   Existing event identifiers must remain unchanged.
   ========================================================= */

export const EventTypes = {
    globalError: "globalError",
    globalLoading: "globalLoading",
} as const;

export type GlobalEventType =
    typeof EventTypes[keyof typeof EventTypes];


/* =========================================================
   4. TRANSPORT TASK STATUS CODES

   IMPORTANT:
   Preserve the original numeric values.
   These may be referenced by warehouse business rules.
   ========================================================= */

export const transportTaskStatuses = {
    aborted: -1,
    pending: 0,
    exceptional: 1,
    executing: 2,
    renewable: 3,
    completed: 4,
} as const;

export type TransportTaskStatus =
    typeof transportTaskStatuses[
        keyof typeof transportTaskStatuses
    ];


/* =========================================================
   5. ENGLISH TRANSPORT STATUS LABELS
   ========================================================= */

export const transportTaskStatusNames: Record<
    TransportTaskStatus,
    string
> = {
    [transportTaskStatuses.aborted]: "Aborted",
    [transportTaskStatuses.pending]: "Pending",
    [transportTaskStatuses.exceptional]: "Exception",
    [transportTaskStatuses.executing]: "Executing",
    [transportTaskStatuses.renewable]: "Ready to Continue",
    [transportTaskStatuses.completed]: "Completed",
};

export function getTransportTaskStatusName(
    status: number
): string | null {
    return getStatusName(
        status,
        transportTaskStatusNames
    );
}


/* =========================================================
   6. TRANSPORT TASK STATUS METADATA
   ========================================================= */

export const transportTaskStatusMetadata: Record<
    TransportTaskStatus,
    StatusMetadata
> = {
    [transportTaskStatuses.aborted]: {
        label: "Aborted",
        description:
            "The transport task has been interrupted.",
        severity: "default",
        color: "#475569",
        background: "#E2E8F0",
        border: "#94A3B8",
        darkColor: "#CBD5E1",
        darkBackground: "#334155",
        darkBorder: "#64748B",
    },

    [transportTaskStatuses.pending]: {
        label: "Pending",
        description:
            "The transport task is awaiting execution.",
        severity: "default",
        color: "#475569",
        background: "#F1F5F9",
        border: "#CBD5E1",
        darkColor: "#CBD5E1",
        darkBackground: "#1E293B",
        darkBorder: "#475569",
    },

    [transportTaskStatuses.exceptional]: {
        label: "Exception",
        description:
            "The transport task requires operational review.",
        severity: "error",
        color: "#991B1B",
        background: "#FEE2E2",
        border: "#EF4444",
        darkColor: "#FCA5A5",
        darkBackground: "#7F1D1D",
        darkBorder: "#F87171",
    },

    [transportTaskStatuses.executing]: {
        label: "Executing",
        description:
            "The transport task is currently active.",
        severity: "success",
        color: "#065F46",
        background: "#D1FAE5",
        border: "#10B981",
        darkColor: "#6EE7B7",
        darkBackground: "#064E3B",
        darkBorder: "#34D399",
    },

    [transportTaskStatuses.renewable]: {
        label: "Ready to Continue",
        description:
            "The transport task is in a continuable state.",
        severity: "warning",
        color: "#92400E",
        background: "#FEF3C7",
        border: "#F59E0B",
        darkColor: "#FDE68A",
        darkBackground: "#78350F",
        darkBorder: "#FBBF24",
    },

    [transportTaskStatuses.completed]: {
        label: "Completed",
        description:
            "The transport task is recorded as completed.",
        severity: "success",
        color: "#1E40AF",
        background: "#DBEAFE",
        border: "#3B82F6",
        darkColor: "#BFDBFE",
        darkBackground: "#1E3A8A",
        darkBorder: "#60A5FA",
    },
};


/* =========================================================
   7. TRANSPORT STATUS VALIDATION
   ========================================================= */

export function isTransportTaskStatus(
    status: number
): status is TransportTaskStatus {
    return Object.prototype.hasOwnProperty.call(
        transportTaskStatusNames,
        status
    );
}

export function isActiveTransportTaskStatus(
    status: number
): boolean {
    return (
        status === transportTaskStatuses.pending ||
        status === transportTaskStatuses.executing ||
        status === transportTaskStatuses.renewable ||
        status === transportTaskStatuses.exceptional
    );
}

export function isTerminalTransportTaskStatus(
    status: number
): boolean {
    return (
        status === transportTaskStatuses.completed ||
        status === transportTaskStatuses.aborted
    );
}

export function isExceptionalTransportTaskStatus(
    status: number
): boolean {
    return status === transportTaskStatuses.exceptional;
}

export function isPendingTransportTaskStatus(
    status: number
): boolean {
    return status === transportTaskStatuses.pending;
}

export function isExecutingTransportTaskStatus(
    status: number
): boolean {
    return status === transportTaskStatuses.executing;
}

export function isCompletedTransportTaskStatus(
    status: number
): boolean {
    return status === transportTaskStatuses.completed;
}

export function isAbortedTransportTaskStatus(
    status: number
): boolean {
    return status === transportTaskStatuses.aborted;
}


/* =========================================================
   8. UNKNOWN STATUS FALLBACK

   Unknown values must not be interpreted as valid or
   operationally safe statuses.
   ========================================================= */

function createUnknownStatusMetadata(
    status: number | string
): StatusMetadata {
    return {
        label: `Unknown status (${status})`,
        description:
            "This status is not recognized. Review the source warehouse data.",
        severity: "warning",
        color: "#475569",
        background: "#F1F5F9",
        border: "#CBD5E1",
        darkColor: "#CBD5E1",
        darkBackground: "#334155",
        darkBorder: "#64748B",
    };
}


/* =========================================================
   9. TRANSPORT STATUS DISPLAY HELPERS
   ========================================================= */

export function getTransportTaskStatusMetadata(
    status: number
): StatusMetadata {
    if (isTransportTaskStatus(status)) {
        return transportTaskStatusMetadata[status];
    }

    return createUnknownStatusMetadata(status);
}

export function getTransportTaskStatusLabel(
    status: number
): string {
    return getTransportTaskStatusMetadata(status).label;
}

export function getTransportTaskStatusDescription(
    status: number
): string {
    return getTransportTaskStatusMetadata(status).description;
}

export function getTransportTaskStatusSeverity(
    status: number
): OperationalSeverity {
    return getTransportTaskStatusMetadata(status).severity;
}

export function getStatusColors(
    metadata: StatusMetadata,
    darkMode = false
): StatusColors {
    return {
        color: darkMode
            ? metadata.darkColor
            : metadata.color,

        background: darkMode
            ? metadata.darkBackground
            : metadata.background,

        border: darkMode
            ? metadata.darkBorder
            : metadata.border,
    };
}

export function getTransportTaskStatusColors(
    status: number,
    darkMode = false
): StatusColors {
    return getStatusColors(
        getTransportTaskStatusMetadata(status),
        darkMode
    );
}


/* =========================================================
   10. TRANSPORT STATUS FILTER OPTIONS

   Useful for dashboards, search forms and data grids.
   ========================================================= */

export const transportTaskStatusOptions = [
    {
        value: transportTaskStatuses.pending,
        label: "Pending",
    },
    {
        value: transportTaskStatuses.executing,
        label: "Executing",
    },
    {
        value: transportTaskStatuses.renewable,
        label: "Ready to Continue",
    },
    {
        value: transportTaskStatuses.exceptional,
        label: "Exception",
    },
    {
        value: transportTaskStatuses.completed,
        label: "Completed",
    },
    {
        value: transportTaskStatuses.aborted,
        label: "Aborted",
    },
] as const;


/* =========================================================
   11. INVENTORY STATUS CODES

   Preserve the only inventory status defined in the
   original warehouse model.
   ========================================================= */

export const inventoryStatuses = {
    qualified: 0,
} as const;

export type InventoryStatus =
    typeof inventoryStatuses[keyof typeof inventoryStatuses];

export const inventoryStatusNames: Record<
    InventoryStatus,
    string
> = {
    [inventoryStatuses.qualified]: "Qualified",
};

export function getInventoryStatusName(
    status: number
): string | null {
    return getStatusName(
        status,
        inventoryStatusNames
    );
}


/* =========================================================
   12. INVENTORY STATUS METADATA
   ========================================================= */

export const inventoryStatusMetadata: Record<
    InventoryStatus,
    StatusMetadata
> = {
    [inventoryStatuses.qualified]: {
        label: "Qualified",
        description:
            "Inventory is recorded with qualified status.",
        severity: "success",
        color: "#065F46",
        background: "#D1FAE5",
        border: "#10B981",
        darkColor: "#6EE7B7",
        darkBackground: "#064E3B",
        darkBorder: "#34D399",
    },
};

export function isInventoryStatus(
    status: number
): status is InventoryStatus {
    return Object.prototype.hasOwnProperty.call(
        inventoryStatusNames,
        status
    );
}

export function isQualifiedInventory(
    status: number
): boolean {
    return status === inventoryStatuses.qualified;
}

export function getInventoryStatusMetadata(
    status: number
): StatusMetadata {
    if (isInventoryStatus(status)) {
        return inventoryStatusMetadata[status];
    }

    return createUnknownStatusMetadata(status);
}

export function getInventoryStatusLabel(
    status: number
): string {
    return getInventoryStatusMetadata(status).label;
}

export function getInventoryStatusDescription(
    status: number
): string {
    return getInventoryStatusMetadata(status).description;
}

export function getInventoryStatusSeverity(
    status: number
): OperationalSeverity {
    return getInventoryStatusMetadata(status).severity;
}

export function getInventoryStatusColors(
    status: number,
    darkMode = false
): StatusColors {
    return getStatusColors(
        getInventoryStatusMetadata(status),
        darkMode
    );
}

export const inventoryStatusOptions = [
    {
        value: inventoryStatuses.qualified,
        label: "Qualified",
    },
] as const;


/* =========================================================
   13. WAREHOUSE LOCATION VISUAL STATUSES

   These are presentation-layer statuses used by the
   warehouse map, not external WMS status codes.
   ========================================================= */

export const locationStatuses = {
    available: "available",
    occupied: "occupied",
    reserved: "reserved",
    inTransit: "in-transit",
    exception: "exception",
    disabled: "disabled",
} as const;

export type LocationStatus =
    typeof locationStatuses[keyof typeof locationStatuses];


/* =========================================================
   14. LOCATION STATUS METADATA

   Matches the VID WMS warehouse map palette.
   ========================================================= */

export const locationStatusMetadata: Record<
    LocationStatus,
    StatusMetadata
> = {
    [locationStatuses.available]: {
        label: "Available",
        description:
            "The location is classified as available.",
        severity: "success",
        color: "#065F46",
        background: "#D1FAE5",
        border: "#10B981",
        darkColor: "#6EE7B7",
        darkBackground: "#064E3B",
        darkBorder: "#34D399",
    },

    [locationStatuses.occupied]: {
        label: "Occupied",
        description:
            "The location is classified as occupied.",
        severity: "info",
        color: "#1E40AF",
        background: "#DBEAFE",
        border: "#3B82F6",
        darkColor: "#BFDBFE",
        darkBackground: "#1E3A8A",
        darkBorder: "#60A5FA",
    },

    [locationStatuses.reserved]: {
        label: "Reserved",
        description:
            "The location is classified as reserved.",
        severity: "warning",
        color: "#92400E",
        background: "#FEF3C7",
        border: "#F59E0B",
        darkColor: "#FDE68A",
        darkBackground: "#78350F",
        darkBorder: "#FBBF24",
    },

    [locationStatuses.inTransit]: {
        label: "In Transit",
        description:
            "The location is associated with a transport movement.",
        severity: "info",
        color: "#5B21B6",
        background: "#EDE9FE",
        border: "#8B5CF6",
        darkColor: "#DDD6FE",
        darkBackground: "#4C1D95",
        darkBorder: "#A78BFA",
    },

    [locationStatuses.exception]: {
        label: "Exception",
        description:
            "The location requires operational review.",
        severity: "error",
        color: "#991B1B",
        background: "#FEE2E2",
        border: "#EF4444",
        darkColor: "#FCA5A5",
        darkBackground: "#7F1D1D",
        darkBorder: "#F87171",
    },

    [locationStatuses.disabled]: {
        label: "Disabled",
        description:
            "The location is classified as disabled.",
        severity: "default",
        color: "#475569",
        background: "#E2E8F0",
        border: "#94A3B8",
        darkColor: "#CBD5E1",
        darkBackground: "#334155",
        darkBorder: "#64748B",
    },
};


/* =========================================================
   15. LOCATION STATUS DISPLAY HELPERS
   ========================================================= */

export function isLocationStatus(
    status: string
): status is LocationStatus {
    return Object.prototype.hasOwnProperty.call(
        locationStatusMetadata,
        status
    );
}

export function getLocationStatusMetadata(
    status: string
): StatusMetadata {
    if (isLocationStatus(status)) {
        return locationStatusMetadata[status];
    }

    return createUnknownStatusMetadata(status);
}

export function getLocationStatusLabel(
    status: string
): string {
    return getLocationStatusMetadata(status).label;
}

export function getLocationStatusDescription(
    status: string
): string {
    return getLocationStatusMetadata(status).description;
}

export function getLocationStatusColors(
    status: string,
    darkMode = false
): StatusColors {
    return getStatusColors(
        getLocationStatusMetadata(status),
        darkMode
    );
}

export function getLocationStatusSeverity(
    status: string
): OperationalSeverity {
    return getLocationStatusMetadata(status).severity;
}

export const locationStatusOptions = [
    {
        value: locationStatuses.available,
        label: "Available",
    },
    {
        value: locationStatuses.occupied,
        label: "Occupied",
    },
    {
        value: locationStatuses.reserved,
        label: "Reserved",
    },
    {
        value: locationStatuses.inTransit,
        label: "In Transit",
    },
    {
        value: locationStatuses.exception,
        label: "Exception",
    },
    {
        value: locationStatuses.disabled,
        label: "Disabled",
    },
] as const;


/* =========================================================
   16. BOOLEAN DISPLAY UTILITIES

   Preserve the original Y/N output for existing callers.
   Provide expanded English helpers for new interfaces.
   ========================================================= */

export function getYesOrNo(b: boolean): "Y" | "N" {
    return b ? "Y" : "N";
}

export function getBooleanLabel(
    value: boolean | null | undefined
): string {
    if (value === null || value === undefined) {
        return "Unknown";
    }

    return value ? "Yes" : "No";
}

export function getEnabledLabel(
    enabled: boolean | null | undefined
): string {
    if (enabled === null || enabled === undefined) {
        return "Unknown";
    }

    return enabled ? "Enabled" : "Disabled";
}

export function getAssignedLabel(
    assigned: boolean | null | undefined
): string {
    if (assigned === null || assigned === undefined) {
        return "Unknown";
    }

    return assigned ? "Assigned" : "Unassigned";
}

export function getBooleanSeverity(
    value: boolean | null | undefined
): OperationalSeverity {
    if (value === null || value === undefined) {
        return "default";
    }

    return value ? "success" : "warning";
}


/* =========================================================
   17. EXISTING CUSTOM WAREHOUSE EVENTS

   Keep these identifiers unchanged to preserve existing
   map selection and error handling functionality.
   ========================================================= */

export const customEventTypes = {
    fetchExCaught: "fetchExCaught",
    locationSelected: "locationSelected",
    shelfSelected: "shelfSelected",
} as const;

export type CustomEventType =
    typeof customEventTypes[keyof typeof customEventTypes];


/* =========================================================
   18. OPTIONAL WAREHOUSE INTELLIGENCE EVENTS

   New event identifiers for future integrations.

   These definitions do not dispatch events automatically.
   Producers and subscribers must be connected explicitly.
   ========================================================= */

export const warehouseEventTypes = {
    warehouseLoaded: "warehouseLoaded",
    warehouseRefreshed: "warehouseRefreshed",

    layoutChanged: "layoutChanged",
    layoutSaved: "layoutSaved",

    locationCreated: "locationCreated",
    locationUpdated: "locationUpdated",
    locationRemoved: "locationRemoved",

    shelfCreated: "shelfCreated",
    shelfUpdated: "shelfUpdated",
    shelfAssigned: "shelfAssigned",
    shelfUnassigned: "shelfUnassigned",

    inventoryCreated: "inventoryCreated",
    inventoryUpdated: "inventoryUpdated",
    inventoryRemoved: "inventoryRemoved",

    transportTaskCreated: "transportTaskCreated",
    transportTaskUpdated: "transportTaskUpdated",
    transportTaskStarted: "transportTaskStarted",
    transportTaskCompleted: "transportTaskCompleted",
    transportTaskAborted: "transportTaskAborted",
    transportTaskException: "transportTaskException",

    locationVideoAdded: "locationVideoAdded",
    locationVideoUpdated: "locationVideoUpdated",
    locationVideoRemoved: "locationVideoRemoved",
    locationVideoViewed: "locationVideoViewed",

    wmsSyncStarted: "wmsSyncStarted",
    wmsSyncCompleted: "wmsSyncCompleted",
    wmsSyncFailed: "wmsSyncFailed",

    warehouseExceptionDetected: "warehouseExceptionDetected",
    warehouseExceptionResolved: "warehouseExceptionResolved",
} as const;

export type WarehouseEventType =
    typeof warehouseEventTypes[keyof typeof warehouseEventTypes];


/* =========================================================
   19. WAREHOUSE EVENT VALIDATION
   ========================================================= */

export function isWarehouseEventType(
    event: string
): event is WarehouseEventType {
    return Object.values(warehouseEventTypes).some(
        (value) => value === event
    );
}

export function isCustomEventType(
    event: string
): event is CustomEventType {
    return Object.values(customEventTypes).some(
        (value) => value === event
    );
}

export function isGlobalEventType(
    event: string
): event is GlobalEventType {
    return Object.values(EventTypes).some(
        (value) => value === event
    );
}


/* =========================================================
   20. VID WMS UNIFIED EVENT TYPE
   ========================================================= */

export type VidWMSEventType =
    | GlobalEventType
    | CustomEventType
    | WarehouseEventType;

/**
 * Legacy type alias for backward compatibility.
 * Preserves existing imports during the VID WMS rebranding.
 *
 * @deprecated Use VidWMSEventType instead.
 */
export type WCMEventType = VidWMSEventType;