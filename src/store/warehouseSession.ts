import { atom } from "jotai";

import type {
    WarehouseData,
} from "../services/warehouseService";

export const activeWarehouseIdAtom =
    atom<string | null>(null);

export const warehouseDataAtom =
    atom<WarehouseData | null>(null);

export const warehouseLoadingAtom =
    atom<boolean>(false);

export const warehouseErrorAtom =
    atom<string | null>(null);

export const warehouseRoleAtom = atom(
    (get) => get(warehouseDataAtom)?.role ?? null
);

export const activeWarehouseAtom = atom(
    (get) => get(warehouseDataAtom)?.warehouse ?? null
);

export const canEditLayoutAtom = atom((get) => {
    const role = get(warehouseRoleAtom);

    return role === "owner" || role === "admin";
});

export const canOperateWarehouseAtom = atom((get) => {
    const role = get(warehouseRoleAtom);

    return [
        "owner",
        "admin",
        "supervisor",
        "operator",
    ].includes(role ?? "");
});

export const cloudLocationsAtom = atom(
    (get) => get(warehouseDataAtom)?.locations ?? []
);

export const cloudShelvesAtom = atom(
    (get) => get(warehouseDataAtom)?.shelves ?? []
);

export const cloudInventoriesAtom = atom(
    (get) => get(warehouseDataAtom)?.inventories ?? []
);

export const cloudTransportTasksAtom = atom(
    (get) => get(warehouseDataAtom)?.transportTasks ?? []
);

export const cloudWarehouseStatisticsAtom = atom(
    (get) => {
        const data = get(warehouseDataAtom);

        if (!data) return null;

        const occupied = new Set(
            data.shelves
                .map((shelf) => shelf.location_code)
                .filter(Boolean)
        );

        const reserved = new Set(
            data.transportTasks
                .map((task) => task.end_location_code)
                .filter(Boolean)
        );

        const mapped = data.locations.filter(
            (location) => location.is_mapped
        );

        const enabled = mapped.filter(
            (location) => location.enabled
        );

        const occupiedCount = enabled.filter(
            (location) => occupied.has(location.code)
        ).length;

        const availableCount = enabled.filter(
            (location) =>
                !occupied.has(location.code) &&
                !reserved.has(location.code)
        ).length;

        return {
            totalLocations: data.locations.length,
            mappedLocations: mapped.length,
            occupiedLocations: occupiedCount,
            availableLocations: availableCount,
            disabledLocations: data.locations.filter(
                (location) => !location.enabled
            ).length,
            totalRacks: data.shelves.length,
            unassignedRacks: data.shelves.filter(
                (shelf) => !shelf.location_code
            ).length,
            inventoryRecords: data.inventories.length,
            uniqueMaterials: new Set(
                data.inventories
                    .filter((inventory) => inventory.qty > 0)
                    .map((inventory) => inventory.material_code)
            ).size,
            pendingTasks: data.transportTasks.filter(
                (task) => task.status === 0
            ).length,
            executingTasks: data.transportTasks.filter(
                (task) =>
                    task.status === 2 ||
                    task.status === 3
            ).length,
            exceptionalTasks: data.transportTasks.filter(
                (task) => task.status === 1
            ).length,
            occupancyRate:
                enabled.length > 0
                    ? (occupiedCount / enabled.length) * 100
                    : 0,
        };
    }
);

export const clearWarehouseSessionAtom = atom(
    null,
    (_, set) => {
        set(activeWarehouseIdAtom, null);
        set(warehouseDataAtom, null);
        set(warehouseLoadingAtom, false);
        set(warehouseErrorAtom, null);
    }
);