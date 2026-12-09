import { atom } from "jotai";

import type {
    TransportTaskMapModel,
    TransportTaskStatisticalData
} from "../types/transportTask";

import type { Area } from "../types/area";

import type {
    LocationModel,
    LocationMapElementModel
} from "../types/location";

import type {
    ShelfMapElementModel
} from "../types/shelf";

import type {
    InventoryMapModel
} from "../types/inventory";

import { transportTaskStatuses } from "../types/enums";

import type { MapElementLayerCtrl } from "../types/map";
import type { Material } from "../types/material";
import type { Supplier } from "../types/supplier";

import type {
    PolygonAnnotation,
    TextAnnotation
} from "../types/annotation";

/* =========================================================
   VID WMS — WAREHOUSE INTELLIGENCE ENGINE
   Central warehouse state management
   ========================================================= */

/* =========================================================
   1. GLOBAL APPLICATION STATE
   ========================================================= */

export const globalAlertAtom = atom<string | null>(null);

export const warehouseNameAtom = atom<string>(
    "Distribution Center 01"
);

export const warehouseIdAtom = atom<string>("DC-001");

export const warehouseSearchAtom = atom<string>("");

export const lastSyncAtom = atom<string | null>(null);

export const dataSourceAtom = atom<
    "demo" | "snapshot"
>("demo");

export const warehouseLoadingAtom = atom<boolean>(false);

export const warehouseErrorAtom = atom<string | null>(null);

export const warehouseViewAtom = atom<
    "map" | "inventory" | "tasks" | "analytics" | "exceptions"
>("map");

/* =========================================================
   2. WAREHOUSE MAP CONFIGURATION
   ========================================================= */

export const layerCtrlAtom = atom<MapElementLayerCtrl>({
    area: true,
    location: true,
    shelf: true,
    inventory: true,
    transportTask: false
});

export const mapSizeAtom = atom<{
    w: number;
    h: number;
}>({
    w: 2639,
    h: 1584
});

export const scaleAtom = atom<number>(0.56);

export const setMapScaleAtom = atom(
    null,
    (_get, set, scale: number) => {
        if (!Number.isFinite(scale)) return;

        set(
            scaleAtom,
            Math.min(3, Math.max(0.1, scale))
        );
    }
);

export const selectedLocationsAtom = atom<string[]>([]);

export const selectedTasksAtom = atom<{
    locationCode?: string;
    taskCode?: string;
} | null>({
    locationCode: "A001"
});

export const selectedInventoryAtom = atom<string | null>(
    null
);

export const selectedShelfAtom = atom<string | null>(
    null
);

/* =========================================================
   3. WAREHOUSE AREAS
   ========================================================= */

export const areasAtom = atom<Area[]>([
    { code: "2002", name: "2002", type: "" },
    { code: "2003", name: "2003", type: "" },
    { code: "2003X", name: "2003X", type: "" },
    { code: "1007", name: "1007", type: "" },
    { code: "1001", name: "1001", type: "" },
    { code: "1002", name: "1002", type: "" },
    { code: "2002B", name: "2002B", type: "" },
    { code: "2003B", name: "2003B", type: "" },
    { code: "1001B", name: "1001B", type: "" },
    { code: "1007B", name: "1007B", type: "" },
    { code: "23H", name: "23H", type: "" },
    { code: "22J", name: "22J", type: "" },
    { code: "21D", name: "21D", type: "" }
]);

/* =========================================================
   4. WAREHOUSE LOCATION FACTORY
   ========================================================= */

function createLocation(
    code: string,
    areaCode: string,
    x: number,
    y: number,
    enabled = true
): LocationMapElementModel {
    return {
        code,
        shelfModels: ["1212", "1313"],
        enabled,
        areaCode,
        externalCode: "",
        level: 1,
        x,
        y,
        w: 100,
        h: 100
    };
}

/* =========================================================
   5. ORIGINAL WAREHOUSE FLOOR PLAN
   ========================================================= */

const initialMapLocations: LocationMapElementModel[] = [
    createLocation("A001", "2002", 1504, 199),

    createLocation("B011", "1007B", 39, 199),
    createLocation("B012", "1007B", 143, 200),
    createLocation("B013", "1007B", 248, 199),
    createLocation("B014", "1007B", 353, 199),

    createLocation("A006", "1007", 354, 444),
    createLocation("A005", "1002", 538, 201),

    createLocation("B010", "1001B", 714, 201),
    createLocation("B009", "1001B", 943, 199),
    createLocation("B008", "1001B", 943, 59),

    createLocation("A004", "1001", 829, 54),

    createLocation(
        "2003X",
        "2003X",
        1179,
        199,
        false
    ),

    createLocation("A003", "2003X", 1179, 304),
    createLocation("A002", "2003", 1304, 199),

    createLocation("B005", "2002B", 1689, 199),
    createLocation("B001", "2002B", 1859, 199),
    createLocation("B002", "2002B", 1964, 199),
    createLocation("B003", "2002B", 2069, 199),
    createLocation("B004", "2002B", 2174, 199),

    createLocation("B006", "2003B", 1859, 444),
    createLocation("B007", "2003B", 1964, 444),

    createLocation("C013", "23H", 1784, 924),
    createLocation("C014", "23H", 1889, 924),
    createLocation("C015", "23H", 1994, 924),
    createLocation("C016", "23H", 2204, 924),
    createLocation("C017", "23H", 2309, 924),

    createLocation("C001", "23H", 1784, 1119),
    createLocation("C002", "23H", 1889, 1119),
    createLocation("C003", "23H", 1994, 1119),
    createLocation("C004", "23H", 2099, 1119),
    createLocation("C005", "23H", 2204, 1119),
    createLocation("C006", "23H", 2309, 1119),

    createLocation("C007", "23H", 1784, 1224),
    createLocation("C008", "23H", 1889, 1224),
    createLocation("C009", "23H", 1994, 1224),
    createLocation("C010", "23H", 2099, 1224),
    createLocation("C011", "23H", 2204, 1224),
    createLocation("C012", "23H", 2309, 1224),

    createLocation("D001", "22J", 1784, 1424),
    createLocation("D002", "21D", 1889, 1424),
    createLocation("D003", "21D", 1994, 1424),
    createLocation("D004", "21D", 2099, 1424),
    createLocation("D005", "21D", 2204, 1424),
    createLocation("D006", "21D", 2309, 1424)
];

export const mapLocationsAtom = atom<
    LocationMapElementModel[]
>(initialMapLocations);

function toLocationModel(
    location: LocationMapElementModel
): LocationModel {
    return {
        code: location.code,
        shelfModels: location.shelfModels,
        enabled: location.enabled,
        areaCode: location.areaCode,
        externalCode: location.externalCode,
        level: location.level
    };
}

export const locationsAtom = atom<LocationModel[]>(
    initialMapLocations.map(toLocationModel)
);

/* =========================================================
   6. SHELF AND PALLET MANAGEMENT
   ========================================================= */

export const shelvesAtom = atom<ShelfMapElementModel[]>([
    {
        code: "2003X",
        model: "1212",
        enabled: false,
        locationCode: "2003X"
    },
    {
        code: "S01",
        model: "1212",
        enabled: true,
        locationCode: "B001"
    },
    {
        code: "S02",
        model: "1212",
        enabled: true,
        locationCode: null
    },
    {
        code: "S03",
        model: "1313",
        enabled: true,
        locationCode: null
    }
]);

export const shelfModelsAtom = atom<string[]>([
    "1212",
    "1313",
    "1317"
]);

/* =========================================================
   7. INVENTORY MANAGEMENT
   ========================================================= */

export const inventoriesAtom = atom<InventoryMapModel[]>([
    {
        code: "L001",
        shelfCode: "S01",
        supplierCode: "000000",
        supplierName: "Default Supplier",
        materialCode: "B300056460",
        materialName: "Fuel Vapor Isolation Valve",
        batchNo: "260128",
        qty: 20,
        status: 0
    },
    {
        code: "L002",
        shelfCode: "S02",
        supplierCode: "000000",
        supplierName: "Default Supplier",
        materialCode: "B300054260",
        materialName: "Carbon Canister",
        batchNo: "260131",
        qty: 20,
        status: 0
    },
    {
        code: "L003",
        shelfCode: "S02",
        supplierCode: "000000",
        supplierName: "Default Supplier",
        materialCode: "B300054260",
        materialName: "Carbon Canister",
        batchNo: "260131",
        qty: 20,
        status: 0
    }
]);

/* =========================================================
   8. TRANSPORTATION AND MOVEMENT TASKS
   ========================================================= */

export const transportTasksAtom = atom<
    TransportTaskMapModel[]
>([
    {
        code: "BY001",
        shelfCode: "S02",
        startAreaCode: "2002",
        endAreaCode: "21D",
        startLocationCode: "A001",
        endLocationCode: "D004",
        businessTypeCode: "K",
        businessTypeName: "Empty Shelf Return",
        status: 2,
        externalTaskCode: "",
        agvCode: null,
        shelfAngle: null,
        priority: 127,
        createdBy: "Administrator",
        createdAt: new Date(
            "2026-03-07T20:45:00+08:00"
        ),
        leavedAt: new Date(
            "2026-03-07T20:45:30+08:00"
        ),
        arrivedAt: null,
        scheduledAt: new Date(
            "2026-03-07T20:45:00+08:00"
        ),
        message: null
    },
    {
        code: "BY002",
        shelfCode: "S01",
        startAreaCode: "2002B",
        endAreaCode: "2002",
        startLocationCode: "B001",
        endLocationCode: "A001",
        businessTypeCode: "B",
        businessTypeName: "Production Replenishment",
        status: 2,
        externalTaskCode: "",
        agvCode: null,
        shelfAngle: null,
        priority: 127,
        createdBy: "Administrator",
        createdAt: new Date(
            "2026-03-07T20:46:00+08:00"
        ),
        leavedAt: null,
        arrivedAt: null,
        scheduledAt: new Date(
            "2026-03-07T20:46:00+08:00"
        ),
        message: null
    }
]);

/* =========================================================
   9. MATERIAL MASTER DATA
   ========================================================= */

export const materialsAtom = atom<Material[]>([
    {
        code: "B300054260",
        name: "Carbon Canister",
        type: "small-part"
    },
    {
        code: "B300056460",
        name: "Fuel Vapor Isolation Valve",
        type: "large-part"
    },
    {
        code: "Z900538160",
        name: "DC-DC High Voltage Cable",
        type: "large-part"
    },
    {
        code: "B300063460",
        name: "Pipe Assembly",
        type: "large-part"
    },
    {
        code: "V500044260",
        name: "Rear Air Conditioning Middle Refrigerant Pipe",
        type: "large-part"
    },
    {
        code: "V500044360",
        name: "Rear Air Conditioning Rear Refrigerant Pipe",
        type: "large-part"
    },
    {
        code: "B100176760",
        name: "Coolant Connecting Pipe Assembly",
        type: "large-part"
    },
    {
        code: "Z900321960",
        name: "Battery Positive Cable",
        type: "small-part"
    },
    {
        code: "B100138960",
        name: "Drive Motor Coolant Outlet Pipe",
        type: "small-part"
    },
    {
        code: "B100213360",
        name: "Radiator Inlet Pipe",
        type: "small-part"
    },
    {
        code: "E200040960",
        name: "Rear Coil Spring",
        type: "large-part"
    },
    {
        code: "E200002660",
        name: "Rear Coil Spring Lower Rubber Pad",
        type: "large-part"
    },
    {
        code: "E200002560",
        name: "Rear Coil Spring Upper Rubber Pad",
        type: "large-part"
    }
]);

/* =========================================================
   10. SUPPLIER MANAGEMENT
   ========================================================= */

export const suppliersAtom = atom<Supplier[]>([
    {
        code: "000000",
        name: "Default Supplier"
    }
]);

// Preserve compatibility with existing components
// using the original misspelled export.

export const supplersAtom = suppliersAtom;

/* =========================================================
   11. TRANSPORT TASK STATUS HELPERS
   ========================================================= */

export function isActiveTransportTask(
    task: TransportTaskMapModel
): boolean {
    return (
        task.status === transportTaskStatuses.pending ||
        task.status === transportTaskStatuses.executing ||
        task.status === transportTaskStatuses.renewable ||
        task.status === transportTaskStatuses.exceptional
    );
}

export const transportTaskStatisticalDataAtom =
    atom<TransportTaskStatisticalData>((get) => {
        const tasks = get(transportTasksAtom);

        const pending = tasks.filter(
            (task) =>
                task.status === transportTaskStatuses.pending
        ).length;

        const exceptional = tasks.filter(
            (task) =>
                task.status ===
                transportTaskStatuses.exceptional
        ).length;

        const executing = tasks.filter(
            (task) =>
                task.status ===
                    transportTaskStatuses.executing ||
                task.status ===
                    transportTaskStatuses.renewable
        ).length;

        return {
            pending,
            exceptional,
            executing
        };
    });

/* =========================================================
   12. INTELLIGENT DATA INDEXES
   ========================================================= */

export const shelfIndexAtom = atom((get) => {
    return new Map(
        get(shelvesAtom).map((shelf) => [
            shelf.code,
            shelf
        ])
    );
});

export const locationIndexAtom = atom((get) => {
    return new Map(
        get(mapLocationsAtom).map((location) => [
            location.code,
            location
        ])
    );
});

export const inventoryIndexAtom = atom((get) => {
    return new Map(
        get(inventoriesAtom).map((item) => [
            item.code,
            item
        ])
    );
});

export const inventoryByShelfAtom = atom((get) => {
    const result = new Map<
        string,
        InventoryMapModel[]
    >();

    for (const item of get(inventoriesAtom)) {
        const items = result.get(item.shelfCode) ?? [];

        items.push(item);

        result.set(item.shelfCode, items);
    }

    return result;
});

export const shelvesByLocationAtom = atom((get) => {
    const result = new Map<
        string,
        ShelfMapElementModel[]
    >();

    for (const shelf of get(shelvesAtom)) {
        if (!shelf.locationCode) continue;

        const shelves =
            result.get(shelf.locationCode) ?? [];

        shelves.push(shelf);

        result.set(shelf.locationCode, shelves);
    }

    return result;
});

export const activeTasksAtom = atom((get) => {
    return get(transportTasksAtom).filter(
        isActiveTransportTask
    );
});

export const destinationReservationsAtom = atom((get) => {
    const result = new Map<
        string,
        TransportTaskMapModel[]
    >();

    for (const task of get(activeTasksAtom)) {
        if (!task.endLocationCode) continue;

        const tasks =
            result.get(task.endLocationCode) ?? [];

        tasks.push(task);

        result.set(task.endLocationCode, tasks);
    }

    return result;
});

/* =========================================================
   13. LOCATION INTELLIGENCE
   ========================================================= */

export type WarehouseLocationStatus =
    | "available"
    | "occupied"
    | "reserved"
    | "disabled"
    | "exception";

export interface LocationIntelligence
    extends LocationMapElementModel {
    status: WarehouseLocationStatus;

    occupants: ShelfMapElementModel[];

    reservedBy: TransportTaskMapModel[];

    items: InventoryMapModel[];

    issues: string[];

    available: boolean;

    quantity: number;

    inventoryRecords: number;
}

export const locationIntelligenceAtom = atom<
    LocationIntelligence[]
>((get) => {
    const locations = get(mapLocationsAtom);

    const shelvesByLocation = get(
        shelvesByLocationAtom
    );

    const inventoryByShelf = get(
        inventoryByShelfAtom
    );

    const reservations = get(
        destinationReservationsAtom
    );

    return locations.map((location) => {
        const occupants =
            shelvesByLocation.get(location.code) ?? [];

        const reservedBy =
            reservations.get(location.code) ?? [];

        const items = occupants.flatMap(
            (shelf) =>
                inventoryByShelf.get(shelf.code) ?? []
        );

        const issues: string[] = [];

        if (!location.enabled) {
            issues.push("Location disabled");
        }

        if (occupants.length > 1) {
            issues.push(
                "Multiple shelves recorded at this location"
            );
        }

        if (
            occupants.some(
                (shelf) =>
                    !location.shelfModels.includes(
                        shelf.model
                    )
            )
        ) {
            issues.push("Incompatible shelf model");
        }

        if (reservedBy.length > 1) {
            issues.push(
                "Conflicting destination reservations"
            );
        }

        if (
            reservedBy.some((task) =>
                occupants.some(
                    (shelf) =>
                        shelf.code !== task.shelfCode
                )
            )
        ) {
            issues.push(
                "Reserved destination is occupied"
            );
        }

        const quantity = items.reduce(
            (total, item) => total + item.qty,
            0
        );

        const hasConflict = issues.some(
            (issue) => issue !== "Location disabled"
        );

        let status: WarehouseLocationStatus =
            "available";

        if (hasConflict) {
            status = "exception";
        } else if (!location.enabled) {
            status = "disabled";
        } else if (occupants.length > 0) {
            status = "occupied";
        } else if (reservedBy.length > 0) {
            status = "reserved";
        }

        return {
            ...location,

            status,

            occupants,

            reservedBy,

            items,

            issues,

            available: status === "available",

            quantity,

            inventoryRecords: items.length
        };
    });
});

/* =========================================================
   14. LOCATION STATUS COLORS
   ========================================================= */

export const warehouseStatusColors: Record<
    WarehouseLocationStatus,
    string
> = {
    available: "#16A34A",
    occupied: "#2563EB",
    reserved: "#F59E0B",
    disabled: "#64748B",
    exception: "#DC2626"
};

export const locationStatusMapAtom = atom((get) => {
    return new Map(
        get(locationIntelligenceAtom).map(
            (location) => [
                location.code,
                {
                    status: location.status,
                    color:
                        warehouseStatusColors[
                            location.status
                        ],
                    quantity: location.quantity,
                    available: location.available
                }
            ]
        )
    );
});

/* =========================================================
   15. UNLOCATED SHELF DETECTION
   ========================================================= */

export const exceptionalShelfQtyAtom = atom<number>(
    (get) => {
        const shelves = get(shelvesAtom);

        const activeTasks = get(activeTasksAtom);

        const movingShelves = new Set(
            activeTasks.map(
                (task) => task.shelfCode
            )
        );

        return shelves.filter(
            (shelf) =>
                shelf.locationCode === null &&
                !movingShelves.has(shelf.code)
        ).length;
    }
);

/* =========================================================
   16. WAREHOUSE PERFORMANCE KPIs
   ========================================================= */

export const warehouseKpiAtom = atom((get) => {
    const locations = get(
        locationIntelligenceAtom
    );

    const shelves = get(shelvesAtom);

    const inventories = get(inventoriesAtom);

    const tasks = get(transportTasksAtom);

    const taskStats = get(
        transportTaskStatisticalDataAtom
    );

    const enabledLocations = locations.filter(
        (location) => location.enabled
    );

    const occupiedLocations =
        enabledLocations.filter(
            (location) =>
                location.occupants.length > 0
        ).length;

    const availableLocations =
        enabledLocations.filter(
            (location) => location.available
        ).length;

    const reservedLocations = locations.filter(
        (location) =>
            location.reservedBy.length > 0
    ).length;

    const disabledLocations = locations.filter(
        (location) => !location.enabled
    ).length;

    const exceptionLocations = locations.filter(
        (location) =>
            location.status === "exception"
    ).length;

    const inventoryUnits = inventories.reduce(
        (total, item) => total + item.qty,
        0
    );

    const uniqueSkus = new Set(
        inventories.map(
            (item) => item.materialCode
        )
    ).size;

    const uniqueBatches = new Set(
        inventories.map(
            (item) =>
                `${item.materialCode}:${item.batchNo}`
        )
    ).size;

    const utilizationPercent =
        enabledLocations.length > 0
            ? Math.round(
                (
                    occupiedLocations /
                    enabledLocations.length
                ) * 1000
            ) / 10
            : 0;

    return {
        totalLocations: locations.length,

        enabledLocations: enabledLocations.length,

        occupiedLocations,

        availableLocations,

        reservedLocations,

        disabledLocations,

        exceptionLocations,

        utilizationPercent,

        totalShelves: shelves.length,

        enabledShelves: shelves.filter(
            (shelf) => shelf.enabled
        ).length,

        inventoryRecords: inventories.length,

        inventoryUnits,

        uniqueSkus,

        uniqueBatches,

        totalTasks: tasks.length,

        activeTasks: get(activeTasksAtom).length,

        pending: taskStats.pending,

        executing: taskStats.executing,

        exceptional: taskStats.exceptional,

        unlocatedShelves: get(
            exceptionalShelfQtyAtom
        ),

        dataSource: get(dataSourceAtom),

        lastSync: get(lastSyncAtom)
    };
});

/* =========================================================
   17. WAREHOUSE ZONE ANALYTICS
   ========================================================= */

export const zoneAnalyticsAtom = atom((get) => {
    const areas = get(areasAtom);

    const locations = get(
        locationIntelligenceAtom
    );

    const locationsByArea = new Map<
        string,
        LocationIntelligence[]
    >();

    for (const location of locations) {
        const rows =
            locationsByArea.get(location.areaCode) ?? [];

        rows.push(location);

        locationsByArea.set(
            location.areaCode,
            rows
        );
    }

    return areas.map((area) => {
        const rows =
            locationsByArea.get(area.code) ?? [];

        const enabled = rows.filter(
            (location) => location.enabled
        );

        const occupied = enabled.filter(
            (location) =>
                location.occupants.length > 0
        ).length;

        const available = enabled.filter(
            (location) => location.available
        ).length;

        const reserved = rows.filter(
            (location) =>
                location.reservedBy.length > 0
        ).length;

        const exceptions = rows.filter(
            (location) =>
                location.status === "exception"
        ).length;

        const inventoryUnits = rows.reduce(
            (total, location) =>
                total + location.quantity,
            0
        );

        return {
            ...area,

            totalLocations: rows.length,

            enabledLocations: enabled.length,

            occupied,

            available,

            reserved,

            disabled: rows.length - enabled.length,

            exceptions,

            inventoryUnits,

            utilizationPercent:
                enabled.length > 0
                    ? Math.round(
                        (
                            occupied /
                            enabled.length
                        ) * 1000
                    ) / 10
                    : 0
        };
    });
});

/* =========================================================
   18. UNIVERSAL INVENTORY SEARCH
   ========================================================= */

export const warehouseSearchResultsAtom = atom(
    (get) => {
        const query = get(
            warehouseSearchAtom
        ).trim().toLowerCase();

        if (!query) return [];

        const shelves = get(shelfIndexAtom);

        const locations = get(locationIndexAtom);

        return get(inventoriesAtom)
            .map((item) => {
                const shelf = shelves.get(
                    item.shelfCode
                );

                const locationCode =
                    shelf?.locationCode ?? null;

                const location = locationCode
                    ? locations.get(locationCode)
                    : undefined;

                return {
                    ...item,

                    locationCode,

                    areaCode:
                        location?.areaCode ?? null,

                    shelfModel:
                        shelf?.model ?? null
                };
            })
            .filter((item) => {
                const searchableFields = [
                    item.code,
                    item.materialCode,
                    item.materialName,
                    item.batchNo,
                    item.supplierCode,
                    item.supplierName,
                    item.shelfCode,
                    item.locationCode,
                    item.areaCode,
                    item.shelfModel
                ];

                return searchableFields.some(
                    (value) =>
                        String(value ?? "")
                            .toLowerCase()
                            .includes(query)
                );
            });
    }
);

export const locationSearchResultsAtom = atom(
    (get) => {
        const query = get(
            warehouseSearchAtom
        ).trim().toLowerCase();

        if (!query) return [];

        return get(
            locationIntelligenceAtom
        ).filter((location) =>
            [
                location.code,
                location.areaCode,
                location.externalCode,
                location.status
            ].some((value) =>
                String(value ?? "")
                    .toLowerCase()
                    .includes(query)
            )
        );
    }
);

export const shelfSearchResultsAtom = atom(
    (get) => {
        const query = get(
            warehouseSearchAtom
        ).trim().toLowerCase();

        if (!query) return [];

        return get(shelvesAtom).filter(
            (shelf) =>
                [
                    shelf.code,
                    shelf.model,
                    shelf.locationCode
                ].some((value) =>
                    String(value ?? "")
                        .toLowerCase()
                        .includes(query)
                )
        );
    }
);

export const taskSearchResultsAtom = atom(
    (get) => {
        const query = get(
            warehouseSearchAtom
        ).trim().toLowerCase();

        if (!query) return [];

        return get(transportTasksAtom).filter(
            (task) =>
                [
                    task.code,
                    task.externalTaskCode,
                    task.shelfCode,
                    task.startLocationCode,
                    task.endLocationCode,
                    task.businessTypeName,
                    task.agvCode
                ].some((value) =>
                    String(value ?? "")
                        .toLowerCase()
                        .includes(query)
                )
        );
    }
);

/* =========================================================
   19. WAREHOUSE EXCEPTION ENGINE
   ========================================================= */

export type ExceptionSeverity =
    | "info"
    | "warning"
    | "critical";

export interface WarehouseException {
    id: string;

    entity:
        | "location"
        | "shelf"
        | "inventory"
        | "task";

    code: string;

    severity: ExceptionSeverity;

    message: string;

    recommendedAction: string;
}

export const warehouseExceptionsAtom = atom<
    WarehouseException[]
>((get) => {
    const exceptions: WarehouseException[] = [];

    const locations = get(
        locationIntelligenceAtom
    );

    const locationIndex = get(locationIndexAtom);

    const shelves = get(shelvesAtom);

    const shelfIndex = get(shelfIndexAtom);

    const tasks = get(transportTasksAtom);

    const activeTasks = get(activeTasksAtom);

    const inventories = get(inventoriesAtom);

    for (const location of locations) {
        for (const issue of location.issues) {
            const disabled =
                issue === "Location disabled";

            exceptions.push({
                id: `location:${location.code}:${issue}`,

                entity: "location",

                code: location.code,

                severity: disabled
                    ? "info"
                    : "critical",

                message: issue,

                recommendedAction: disabled
                    ? "Review the location restriction with an authorized WMS administrator."
                    : "Investigate the location records and active movement reservations."
            });
        }
    }

    for (const shelf of shelves) {
        if (
            shelf.locationCode &&
            !locationIndex.has(shelf.locationCode)
        ) {
            exceptions.push({
                id: `shelf:${shelf.code}:unknown-location`,

                entity: "shelf",

                code: shelf.code,

                severity: "critical",

                message:
                    "Shelf references an unknown location",

                recommendedAction:
                    "Verify the physical shelf location and reconcile the WMS record."
            });
        }

        if (
            !shelf.locationCode &&
            !activeTasks.some(
                (task) =>
                    task.shelfCode === shelf.code
            )
        ) {
            exceptions.push({
                id: `shelf:${shelf.code}:unlocated`,

                entity: "shelf",

                code: shelf.code,

                severity: "warning",

                message:
                    "Shelf has no recorded location or active transport task",

                recommendedAction:
                    "Investigate recent movement transactions and physically locate the shelf."
            });
        }
    }

    for (const item of inventories) {
        if (!shelfIndex.has(item.shelfCode)) {
            exceptions.push({
                id: `inventory:${item.code}:unknown-shelf`,

                entity: "inventory",

                code: item.code,

                severity: "critical",

                message:
                    "Inventory references an unknown shelf",

                recommendedAction:
                    "Investigate the inventory record and associated handling unit."
            });
        }

        if (
            !Number.isFinite(item.qty) ||
            item.qty < 0
        ) {
            exceptions.push({
                id: `inventory:${item.code}:quantity`,

                entity: "inventory",

                code: item.code,

                severity: "critical",

                message:
                    "Invalid inventory quantity",

                recommendedAction:
                    "Perform an authorized inventory reconciliation."
            });
        }
    }

    for (const task of tasks) {
        if (
            task.status ===
            transportTaskStatuses.exceptional
        ) {
            exceptions.push({
                id: `task:${task.code}:exception`,

                entity: "task",

                code: task.code,

                severity: "critical",

                message:
                    task.message ||
                    "Transport task exception",

                recommendedAction:
                    "Review the task history and equipment status before retrying."
            });
        }

        if (
            isActiveTransportTask(task) &&
            !locationIndex.has(
                task.endLocationCode
            )
        ) {
            exceptions.push({
                id: `task:${task.code}:destination`,

                entity: "task",

                code: task.code,

                severity: "critical",

                message:
                    "Transport task destination does not exist",

                recommendedAction:
                    "Verify the destination in the warehouse management system."
            });
        }

        if (
            isActiveTransportTask(task) &&
            !shelfIndex.has(task.shelfCode)
        ) {
            exceptions.push({
                id: `task:${task.code}:shelf`,

                entity: "task",

                code: task.code,

                severity: "critical",

                message:
                    "Transport task references an unknown shelf",

                recommendedAction:
                    "Reconcile the transport task with the shelf master data."
            });
        }
    }

    const severityOrder: Record<
        ExceptionSeverity,
        number
    > = {
        critical: 0,
        warning: 1,
        info: 2
    };

    return exceptions.sort(
        (a, b) =>
            severityOrder[a.severity] -
            severityOrder[b.severity]
    );
});

/* =========================================================
   20. EXCEPTION DASHBOARD METRICS
   ========================================================= */

export const exceptionSummaryAtom = atom((get) => {
    const exceptions = get(
        warehouseExceptionsAtom
    );

    return {
        total: exceptions.length,

        critical: exceptions.filter(
            (item) => item.severity === "critical"
        ).length,

        warning: exceptions.filter(
            (item) => item.severity === "warning"
        ).length,

        info: exceptions.filter(
            (item) => item.severity === "info"
        ).length
    };
});

/* =========================================================
   21. LOCATION DIAGNOSTICS
   ========================================================= */

export const selectedLocationIntelligenceAtom = atom(
    (get) => {
        const selected = get(
            selectedLocationsAtom
        );

        return get(
            locationIntelligenceAtom
        ).filter((location) =>
            selected.includes(location.code)
        );
    }
);

export const locationDiagnosticAtom = atom((get) => {
    const locations = get(
        locationIntelligenceAtom
    );

    return (locationCode: string) => {
        const location = locations.find(
            (item) =>
                item.code === locationCode
        );

        if (!location) {
            return {
                found: false,

                locationCode,

                available: false,

                reasons: [
                    "Location does not exist"
                ],

                recommendedAction:
                    "Verify the location code in the WMS."
            };
        }

        const reasons = [...location.issues];

        if (location.occupants.length > 0) {
            reasons.push(
                `Occupied by ${location.occupants
                    .map((shelf) => shelf.code)
                    .join(", ")}`
            );
        }

        if (location.reservedBy.length > 0) {
            reasons.push(
                `Reserved by ${location.reservedBy
                    .map((task) => task.code)
                    .join(", ")}`
            );
        }

        return {
            found: true,

            locationCode,

            areaCode: location.areaCode,

            available: location.available,

            status: location.status,

            reasons,

            inventoryUnits: location.quantity,

            shelves: location.occupants.map(
                (shelf) => shelf.code
            ),

            reservations: location.reservedBy.map(
                (task) => task.code
            ),

            recommendedAction: location.available
                ? "Location appears available in the current snapshot. Confirm with the WMS before movement."
                : "Investigate the recorded restrictions before assigning inventory."
        };
    };
});

/* =========================================================
   22. MOVEMENT VALIDATION ENGINE
   ========================================================= */

export interface MovementValidationResult {
    valid: boolean;

    reasons: string[];

    shelfCode: string;

    destinationCode: string;
}

export const movementValidationAtom = atom((get) => {
    const shelves = get(shelfIndexAtom);

    const locations = get(
        locationIntelligenceAtom
    );

    const activeTasks = get(activeTasksAtom);

    return (
        shelfCode: string,
        destinationCode: string
    ): MovementValidationResult => {
        const shelf = shelves.get(shelfCode);

        const destination = locations.find(
            (location) =>
                location.code === destinationCode
        );

        const reasons: string[] = [];

        if (!shelf) {
            reasons.push("Shelf does not exist");
        }

        if (shelf && !shelf.enabled) {
            reasons.push("Shelf is disabled");
        }

        if (
            shelf &&
            (
                !shelf.locationCode ||
                !locations.some(
                    (location) =>
                        location.code ===
                        shelf.locationCode
                )
            )
        ) {
            reasons.push(
                "Shelf has no valid source location"
            );
        }

        if (!destination) {
            reasons.push(
                "Destination location does not exist"
            );
        }

        if (destination && !destination.enabled) {
            reasons.push(
                "Destination location is disabled"
            );
        }

        if (
            destination &&
            destination.occupants.length > 0
        ) {
            reasons.push(
                "Destination location is occupied"
            );
        }

        if (
            destination &&
            destination.reservedBy.length > 0
        ) {
            reasons.push(
                "Destination location is reserved"
            );
        }

        if (
            destination &&
            destination.status === "exception"
        ) {
            reasons.push(
                "Destination has an unresolved exception"
            );
        }

        if (
            shelf &&
            destination &&
            !destination.shelfModels.includes(
                shelf.model
            )
        ) {
            reasons.push(
                "Shelf model is incompatible with destination"
            );
        }

        if (
            shelf?.locationCode === destinationCode
        ) {
            reasons.push(
                "Source and destination are identical"
            );
        }

        if (
            activeTasks.some(
                (task) =>
                    task.shelfCode === shelfCode
            )
        ) {
            reasons.push(
                "Shelf already has an active movement task"
            );
        }

        return {
            valid: reasons.length === 0,

            reasons,

            shelfCode,

            destinationCode
        };
    };
});

/* =========================================================
   23. AVAILABLE LOCATION RECOMMENDATIONS
   ========================================================= */

export const recommendedLocationsAtom = atom(
    (get) => {
        const locations = get(
            locationIntelligenceAtom
        );

        const shelves = get(shelfIndexAtom);

        const validate = get(
            movementValidationAtom
        );

        return (
            shelfCode: string,
            preferredArea?: string
        ) => {
            const shelf = shelves.get(shelfCode);

            if (!shelf?.enabled) return [];

            return locations
                .filter(
                    (location) =>
                        location.available &&
                        location.shelfModels.includes(
                            shelf.model
                        ) &&
                        validate(
                            shelfCode,
                            location.code
                        ).valid
                )
                .map((location) => ({
                    ...location,

                    score:
                        preferredArea &&
                        location.areaCode ===
                            preferredArea
                            ? 100
                            : 50
                }))
                .sort(
                    (a, b) =>
                        b.score - a.score ||
                        a.code.localeCompare(b.code)
                );
        };
    }
);

/* =========================================================
   24. INVENTORY TRACEABILITY
   ========================================================= */

export const inventoryTraceAtom = atom((get) => {
    const inventoryIndex = get(
        inventoryIndexAtom
    );

    const shelves = get(shelfIndexAtom);

    const locations = get(locationIndexAtom);

    const tasks = get(transportTasksAtom);

    return (inventoryCode: string) => {
        const inventory = inventoryIndex.get(
            inventoryCode
        );

        if (!inventory) return null;

        const shelf = shelves.get(
            inventory.shelfCode
        );

        const location = shelf?.locationCode
            ? locations.get(shelf.locationCode)
            : undefined;

        const movementHistory = tasks
            .filter(
                (task) =>
                    task.shelfCode ===
                    inventory.shelfCode
            )
            .sort(
                (a, b) =>
                    b.createdAt.getTime() -
                    a.createdAt.getTime()
            );

        return {
            inventory,

            shelf: shelf ?? null,

            location: location ?? null,

            movementHistory,

            locationKnown: Boolean(location)
        };
    };
});

/* =========================================================
   25. SKU INVENTORY AGGREGATION
   ========================================================= */

export const skuAnalyticsAtom = atom((get) => {
    const inventories = get(inventoriesAtom);

    const shelves = get(shelfIndexAtom);

    const result = new Map<
        string,
        {
            materialCode: string;
            materialName: string;
            totalQuantity: number;
            inventoryRecords: number;
            locations: Set<string>;
            batches: Set<string>;
        }
    >();

    for (const item of inventories) {
        const current = result.get(
            item.materialCode
        ) ?? {
            materialCode: item.materialCode,
            materialName: item.materialName,
            totalQuantity: 0,
            inventoryRecords: 0,
            locations: new Set<string>(),
            batches: new Set<string>()
        };

        current.totalQuantity += item.qty;

        current.inventoryRecords += 1;

        current.batches.add(item.batchNo);

        const locationCode = shelves.get(
            item.shelfCode
        )?.locationCode;

        if (locationCode) {
            current.locations.add(locationCode);
        }
        
        result.set(item.materialCode, {
        ...current,
        materialName: current.materialName ?? item.materialCode,
       });
    }

    return Array.from(result.values())
        .map((item) => ({
            ...item,

            locations: Array.from(
                item.locations
            ),

            batches: Array.from(
                item.batches
            )
        }))
        .sort(
            (a, b) =>
                b.totalQuantity - a.totalQuantity
        );
});

/* =========================================================
   26. WAREHOUSE DATA FRESHNESS
   ========================================================= */

export const dataFreshnessAtom = atom((get) => {
    const lastSync = get(lastSyncAtom);

    const source = get(dataSourceAtom);

    return {
        source,

        lastSync,

        hasSynchronized: lastSync !== null,

        isDemo: source === "demo"
    };
});

/* =========================================================
   27. WMS SNAPSHOT INTERFACE

   Compatible with normalized data from:
   - Blue Yonder / JDA
   - Manhattan
   - SAP EWM
   - Oracle WMS
   - Custom WMS
   - CSV integration adapters

   Actual connectors must be implemented separately.
   ========================================================= */

export interface WarehouseSnapshot {
    warehouseId?: string;

    warehouseName?: string;

    areas: Area[];

    locations: LocationMapElementModel[];

    shelves: ShelfMapElementModel[];

    inventories: InventoryMapModel[];

    tasks: TransportTaskMapModel[];

    materials?: Material[];

    suppliers?: Supplier[];

    shelfModels?: string[];

    polygonAnnotations?: PolygonAnnotation[];

    textAnnotations?: TextAnnotation[];

    mapSize?: {
        w: number;
        h: number;
    };
}

/* =========================================================
   28. SNAPSHOT VALIDATION
   ========================================================= */

function validateUniqueCodes(
    records: Array<{ code: string }>,
    label: string
): void {
    const codes = new Set<string>();

    for (const record of records) {
        if (
            typeof record.code !== "string" ||
            !record.code.trim()
        ) {
            throw new Error(
                `${label} contains an invalid code`
            );
        }

        if (codes.has(record.code)) {
            throw new Error(
                `${label} contains duplicate code: ${record.code}`
            );
        }

        codes.add(record.code);
    }
}

export function validateWarehouseSnapshot(
    snapshot: WarehouseSnapshot
): void {
    validateUniqueCodes(
        snapshot.areas,
        "Warehouse areas"
    );

    validateUniqueCodes(
        snapshot.locations,
        "Warehouse locations"
    );

    validateUniqueCodes(
        snapshot.shelves,
        "Warehouse shelves"
    );

    validateUniqueCodes(
        snapshot.inventories,
        "Warehouse inventory"
    );

    validateUniqueCodes(
        snapshot.tasks,
        "Transport tasks"
    );

    if (snapshot.materials) {
        validateUniqueCodes(
            snapshot.materials,
            "Materials"
        );
    }

    if (snapshot.suppliers) {
        validateUniqueCodes(
            snapshot.suppliers,
            "Suppliers"
        );
    }

    const areaCodes = new Set(
        snapshot.areas.map(
            (area) => area.code
        )
    );

    for (const location of snapshot.locations) {
        if (
            ![
                location.x,
                location.y,
                location.w,
                location.h
            ].every(Number.isFinite) ||
            location.w <= 0 ||
            location.h <= 0
        ) {
            throw new Error(
                `Invalid map geometry: ${location.code}`
            );
        }

        if (!areaCodes.has(location.areaCode)) {
            throw new Error(
                `Unknown area for location: ${location.code}`
            );
        }

        if (!Array.isArray(location.shelfModels)) {
            throw new Error(
                `Invalid shelf model configuration: ${location.code}`
            );
        }
    }

    for (const item of snapshot.inventories) {
        if (
            !Number.isFinite(item.qty) ||
            item.qty < 0
        ) {
            throw new Error(
                `Invalid inventory quantity: ${item.code}`
            );
        }
    }

    for (const task of snapshot.tasks) {
        if (
            !(task.createdAt instanceof Date) ||
            !Number.isFinite(
                task.createdAt.getTime()
            )
        ) {
            throw new Error(
                `Invalid transport task date: ${task.code}`
            );
        }
    }

    if (
        snapshot.mapSize &&
        (
            !Number.isFinite(snapshot.mapSize.w) ||
            !Number.isFinite(snapshot.mapSize.h) ||
            snapshot.mapSize.w <= 0 ||
            snapshot.mapSize.h <= 0
        )
    ) {
        throw new Error(
            "Invalid warehouse map dimensions"
        );
    }
}

/* =========================================================
   29. WAREHOUSE MAP POLYGON FACTORY
   ========================================================= */

function createPolygon(
    id: string,
    areaCode: string | null,
    x: number,
    y: number,
    w: number,
    h: number,
    backgroundColor = "#E8EEF7"
): PolygonAnnotation {
    return {
        id,

        type: areaCode ? "area" : null,

        areaCode,

        x,
        y,
        w,
        h,

        backgroundColor
    };
}

/* =========================================================
   30. WAREHOUSE MAP POLYGON ANNOTATIONS
   ========================================================= */

export const polygonAnnotationsAtom = atom<
    PolygonAnnotation[]
>([
    createPolygon(
        "0", "1007B",
        29, 190, 433, 119
    ),

    createPolygon(
        "1", "23H",
        1774, 914, 645, 425
    ),

    createPolygon(
        "2", null,
        29, 320, 2390, 100,
        "#E2E8F0"
    ),

    createPolygon(
        "100", "1007",
        344, 434, 120, 120
    ),

    createPolygon(
        "102", "1002",
        529, 194, 120, 115
    ),

    createPolygon(
        "104", "1001B",
        704, 194, 120, 115
    ),

    createPolygon(
        "105", "1001B",
        934, 49, 120, 260
    ),

    createPolygon(
        "107", "1001",
        824, 49, 110, 110
    ),

    createPolygon(
        "109", "2003X",
        1169, 189, 120, 220
    ),

    createPolygon(
        "111", "2003",
        1294, 189, 120, 120
    ),

    createPolygon(
        "113", "2002",
        1494, 189, 120, 120
    ),

    createPolygon(
        "115", "2002B",
        1679, 189, 605, 120
    ),

    createPolygon(
        "117", "2003B",
        1849, 434, 225, 120
    ),

    createPolygon(
        "119", "21D",
        1889, 1414, 530, 120
    ),

    createPolygon(
        "121", "22J",
        1779, 1414, 100, 120
    ),

    createPolygon(
        "124", null,
        2479, 319, 110, 1215,
        "#E2E8F0"
    )
]);

/* =========================================================
   31. MAP TEXT ANNOTATION FACTORY
   ========================================================= */

function createTextAnnotation(
    id: string,
    content: string,
    x: number,
    y: number,
    size: number,
    w: number,
    h: number,
    color = "#334155"
): TextAnnotation {
    return {
        id,

        content,

        x,
        y,

        size,

        w,
        h,

        color
    };
}

/* =========================================================
   32. ENGLISH WAREHOUSE MAP LABELS
   ========================================================= */

export const textAnnotationsAtom = atom<
    TextAnnotation[]
>([
    createTextAnnotation(
        "21", "1 0 0 7 B",
        80, 210, 80, 310, 80
    ),

    createTextAnnotation(
        "22", "23H",
        1820, 970, 315, 579, 315,
        "#CBD5E1"
    ),

    createTextAnnotation(
        "23", "Aisle",
        40, 349, 50, 140, 50,
        "#475569"
    ),

    createTextAnnotation(
        "101", "1007",
        344, 559, 20, 46, 20
    ),

    createTextAnnotation(
        "103", "1002",
        528, 174, 20, 46, 20
    ),

    createTextAnnotation(
        "106", "1001B",
        949, 169, 20, 58, 20
    ),

    createTextAnnotation(
        "108", "1001",
        824, 29, 20, 46, 20
    ),

    createTextAnnotation(
        "110", "2003X",
        1171, 169, 20, 58, 20
    ),

    createTextAnnotation(
        "112", "2003",
        1298, 169, 20, 46, 20
    ),

    createTextAnnotation(
        "114", "2002",
        1494, 169, 20, 46, 20
    ),

    createTextAnnotation(
        "116", "2 0 0 2 B",
        1723, 214, 75, 291, 75
    ),

    createTextAnnotation(
        "118", "2003B",
        1854, 459, 75, 216, 75
    ),

    createTextAnnotation(
        "120", "2 1 D",
        2233, 1439, 75, 171, 75
    ),

    createTextAnnotation(
        "122", "22J",
        1754, 1444, 75, 126, 75
    ),

    createTextAnnotation(
        "123", "Aisle",
        2304, 349, 50, 140, 50,
        "#475569"
    ),

    createTextAnnotation(
        "125", "Aisle",
        2479, 349, 50, 140, 50,
        "#475569"
    ),

    createTextAnnotation(
        "126", "1001B",
        709, 174, 20, 58, 20
    )
]);

/* =========================================================
   33. WMS SNAPSHOT INGESTION

   Accept normalized snapshots from trusted adapters.
   This does not directly connect to a live WMS.
   ========================================================= */

export const ingestWarehouseSnapshotAtom = atom(
    null,

    (_get, set, snapshot: WarehouseSnapshot) => {
        set(warehouseLoadingAtom, true);

        set(warehouseErrorAtom, null);

        try {
            validateWarehouseSnapshot(snapshot);

            set(
                areasAtom,
                snapshot.areas
            );

            set(
                mapLocationsAtom,
                snapshot.locations
            );

            set(
                locationsAtom,
                snapshot.locations.map(
                    toLocationModel
                )
            );

            set(
                shelvesAtom,
                snapshot.shelves
            );

            set(
                inventoriesAtom,
                snapshot.inventories
            );

            set(
                transportTasksAtom,
                snapshot.tasks
            );

            if (snapshot.warehouseId) {
                set(
                    warehouseIdAtom,
                    snapshot.warehouseId
                );
            }

            if (snapshot.warehouseName) {
                set(
                    warehouseNameAtom,
                    snapshot.warehouseName
                );
            }

            if (snapshot.materials) {
                set(
                    materialsAtom,
                    snapshot.materials
                );
            }

            if (snapshot.suppliers) {
                set(
                    suppliersAtom,
                    snapshot.suppliers
                );
            }

            if (snapshot.shelfModels) {
                set(
                    shelfModelsAtom,
                    snapshot.shelfModels
                );
            }

            set(
                polygonAnnotationsAtom,
                snapshot.polygonAnnotations ?? []
            );

            set(
                textAnnotationsAtom,
                snapshot.textAnnotations ?? []
            );

            if (snapshot.mapSize) {
                set(
                    mapSizeAtom,
                    snapshot.mapSize
                );
            }

            set(
                selectedLocationsAtom,
                []
            );

            set(
                selectedTasksAtom,
                null
            );

            set(
                selectedShelfAtom,
                null
            );

            set(
                selectedInventoryAtom,
                null
            );

            set(
                warehouseSearchAtom,
                ""
            );

            set(
                lastSyncAtom,
                new Date().toISOString()
            );

            set(
                dataSourceAtom,
                "snapshot"
            );

            set(
                globalAlertAtom,
                "Warehouse snapshot synchronized successfully."
            );

        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : "Warehouse synchronization failed";

            set(
                warehouseErrorAtom,
                message
            );

            set(
                globalAlertAtom,
                message
            );

            throw error;

        } finally {
            set(
                warehouseLoadingAtom,
                false
            );
        }
    }
);

/* =========================================================
   34. WAREHOUSE INTELLIGENCE ASSISTANT CONTEXT

   Structured operational data for a future AI integration.
   No external AI API is called from this store.
   ========================================================= */

export const warehouseAssistantContextAtom = atom(
    (get) => {
        return {
            warehouse: {
                id: get(warehouseIdAtom),

                name: get(warehouseNameAtom),

                source: get(dataSourceAtom),

                lastSync: get(lastSyncAtom)
            },

            metrics: get(warehouseKpiAtom),

            exceptions: get(
                warehouseExceptionsAtom
            ),

            zones: get(zoneAnalyticsAtom),

            selectedLocations: get(
                selectedLocationIntelligenceAtom
            ).map((location) => ({
                code: location.code,

                areaCode: location.areaCode,

                status: location.status,

                available: location.available,

                quantity: location.quantity,

                issues: location.issues
            })),

            restrictions: [
                "Warehouse data may be incomplete or outdated.",
                "Do not authorize physical equipment movements.",
                "Do not modify inventory without server-side authorization.",
                "Do not bypass location restrictions.",
                "Verify recommendations against the source WMS."
            ]
        };
    }
);

/* =========================================================
   35. WAREHOUSE COMMAND CENTER SUMMARY
   ========================================================= */

export const warehouseDashboardAtom = atom((get) => {
    return {
        warehouseId: get(warehouseIdAtom),

        warehouseName: get(warehouseNameAtom),

        metrics: get(warehouseKpiAtom),

        exceptionSummary: get(
            exceptionSummaryAtom
        ),

        exceptions: get(
            warehouseExceptionsAtom
        ),

        zones: get(zoneAnalyticsAtom),

        skuAnalytics: get(skuAnalyticsAtom),

        freshness: get(dataFreshnessAtom),

        loading: get(warehouseLoadingAtom),

        error: get(warehouseErrorAtom)
    };
});

/* =========================================================
   36. CLEAR WAREHOUSE SELECTIONS
   ========================================================= */

export const clearWarehouseSelectionAtom = atom(
    null,

    (_get, set) => {
        set(selectedLocationsAtom, []);

        set(selectedTasksAtom, null);

        set(selectedShelfAtom, null);

        set(selectedInventoryAtom, null);

        set(warehouseSearchAtom, "");
    }
);

/* =========================================================
   END OF VID WMS WAREHOUSE INTELLIGENCE ENGINE
   ========================================================= */