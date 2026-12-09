import { supabase } from "../lib/supabase";

export interface Warehouse {
    id: string;
    organization_id: string;
    name: string;
    code: string;
    address: string | null;
    city: string | null;
    state: string | null;
    postal_code: string | null;
    country: string | null;
    timezone: string | null;
    map_width: number;
    map_height: number;
    enabled: boolean;
    created_at: string;
    updated_at: string;
}

export interface WarehouseLocation {
    id: string;
    warehouse_id: string;
    code: string;
    external_code: string | null;
    area_code: string | null;
    level: number;
    enabled: boolean;
    is_mapped: boolean;
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface WarehouseShelf {
    id: string;
    warehouse_id: string;
    code: string;
    model: string;
    location_code: string | null;
    enabled: boolean;
}

export interface WarehouseInventory {
    id: string;
    warehouse_id: string;
    code: string;
    shelf_code: string;
    material_code: string;
    supplier_code: string;
    batch_no: string;
    qty: number;
    status: number;
}

export async function getWarehouses(): Promise<Warehouse[]> {
    const { data, error } = await supabase
        .from("warehouses")
        .select("*")
        .order("name");

    if (error) throw error;

    return (data ?? []) as Warehouse[];
}

export async function getWarehouse(
    warehouseId: string
): Promise<Warehouse> {
    const { data, error } = await supabase
        .from("warehouses")
        .select("*")
        .eq("id", warehouseId)
        .single();

    if (error) throw error;

    return data as Warehouse;
}

export async function getWarehouseRole(
    warehouseId: string
): Promise<string | null> {
    const { data, error } = await supabase.rpc(
        "get_warehouse_role",
        {
            p_warehouse_id: warehouseId,
        }
    );

    if (error) throw error;

    return typeof data === "string" ? data : null;
}

export async function getWarehouseOverview(
    warehouseId: string
) {
    const { data, error } = await supabase
        .from("warehouse_overview")
        .select("*")
        .eq("warehouse_id", warehouseId)
        .single();

    if (error) throw error;

    return data;
}

export async function getLocations(
    warehouseId: string
): Promise<WarehouseLocation[]> {
    const results: WarehouseLocation[] = [];
    const pageSize = 500;

    for (let offset = 0; ; offset += pageSize) {
        const { data, error } = await supabase
            .from("locations")
            .select("*")
            .eq("warehouse_id", warehouseId)
            .order("id")
            .range(offset, offset + pageSize - 1);

        if (error) throw error;

        const page = (data ?? []) as WarehouseLocation[];

        results.push(...page);

        if (page.length < pageSize) break;
    }

    return results;
}

export async function getShelves(
    warehouseId: string
): Promise<WarehouseShelf[]> {
    const results: WarehouseShelf[] = [];
    const pageSize = 500;

    for (let offset = 0; ; offset += pageSize) {
        const { data, error } = await supabase
            .from("shelves")
            .select("*")
            .eq("warehouse_id", warehouseId)
            .order("id")
            .range(offset, offset + pageSize - 1);

        if (error) throw error;

        const page = (data ?? []) as WarehouseShelf[];

        results.push(...page);

        if (page.length < pageSize) break;
    }

    return results;
}

export async function getInventories(
    warehouseId: string
): Promise<WarehouseInventory[]> {
    const results: WarehouseInventory[] = [];
    const pageSize = 500;

    for (let offset = 0; ; offset += pageSize) {
        const { data, error } = await supabase
            .from("inventories")
            .select("*")
            .eq("warehouse_id", warehouseId)
            .order("id")
            .range(offset, offset + pageSize - 1);

        if (error) throw error;

        const page = (data ?? []) as WarehouseInventory[];

        results.push(...page);

        if (page.length < pageSize) break;
    }

    return results;
}

export async function getAreas(warehouseId: string) {
    const { data, error } = await supabase
        .from("areas")
        .select("*")
        .eq("warehouse_id", warehouseId)
        .order("code");

    if (error) throw error;

    return data ?? [];
}

export async function getMaterials(warehouseId: string) {
    const { data, error } = await supabase
        .from("materials")
        .select("*")
        .eq("warehouse_id", warehouseId)
        .order("code");

    if (error) throw error;

    return data ?? [];
}

export async function getSuppliers(warehouseId: string) {
    const { data, error } = await supabase
        .from("suppliers")
        .select("*")
        .eq("warehouse_id", warehouseId)
        .order("code");

    if (error) throw error;

    return data ?? [];
}

export async function getShelfModels(warehouseId: string) {
    const { data, error } = await supabase
        .from("shelf_models")
        .select("*")
        .eq("warehouse_id", warehouseId)
        .order("code");

    if (error) throw error;

    return data ?? [];
}

export async function getLocationShelfModels(
    warehouseId: string
) {
    const { data, error } = await supabase
        .from("location_shelf_models")
        .select("*")
        .eq("warehouse_id", warehouseId);

    if (error) throw error;

    return data ?? [];
}

export async function getTransportTasks(
    warehouseId: string
) {
    const { data, error } = await supabase
        .from("transport_tasks")
        .select("*")
        .eq("warehouse_id", warehouseId)
        .in("status", [0, 1, 2, 3])
        .order("created_at", {
            ascending: false,
        });

    if (error) throw error;

    return data ?? [];
}

export async function getPolygonAnnotations(
    warehouseId: string
) {
    const { data, error } = await supabase
        .from("polygon_annotations")
        .select("*")
        .eq("warehouse_id", warehouseId);

    if (error) throw error;

    return data ?? [];
}

export async function getTextAnnotations(
    warehouseId: string
) {
    const { data, error } = await supabase
        .from("text_annotations")
        .select("*")
        .eq("warehouse_id", warehouseId);

    if (error) throw error;

    return data ?? [];
}

export async function loadWarehouseData(
    warehouseId: string
) {
    const [
        warehouse,
        role,
        locations,
        shelves,
        inventories,
        areas,
        materials,
        suppliers,
        shelfModels,
        locationShelfModels,
        transportTasks,
        polygonAnnotations,
        textAnnotations,
    ] = await Promise.all([
        getWarehouse(warehouseId),
        getWarehouseRole(warehouseId),
        getLocations(warehouseId),
        getShelves(warehouseId),
        getInventories(warehouseId),
        getAreas(warehouseId),
        getMaterials(warehouseId),
        getSuppliers(warehouseId),
        getShelfModels(warehouseId),
        getLocationShelfModels(warehouseId),
        getTransportTasks(warehouseId),
        getPolygonAnnotations(warehouseId),
        getTextAnnotations(warehouseId),
    ]);

    if (!role || !warehouse.enabled) {
        throw new Error(
            "This warehouse is unavailable or access is restricted."
        );
    }

    return {
        warehouse,
        role,
        locations,
        shelves,
        inventories,
        areas,
        materials,
        suppliers,
        shelfModels,
        locationShelfModels,
        transportTasks,
        polygonAnnotations,
        textAnnotations,
    };
}

export type WarehouseData = Awaited<
    ReturnType<typeof loadWarehouseData>
>;

export async function updateLocationGeometry(
    warehouseId: string,
    locationCode: string,
    geometry: {
        x: number;
        y: number;
        w: number;
        h: number;
    }
) {
    if (
        !Object.values(geometry).every(Number.isFinite) ||
        geometry.x < 0 ||
        geometry.y < 0 ||
        geometry.w <= 0 ||
        geometry.h <= 0
    ) {
        throw new Error("Invalid location geometry.");
    }

    const { data, error } = await supabase
        .from("locations")
        .update({
            ...geometry,
            is_mapped: true,
        })
        .eq("warehouse_id", warehouseId)
        .eq("code", locationCode)
        .select()
        .single();

    if (error) throw error;

    return data;
}

export async function updateWarehouseDimensions(
    warehouseId: string,
    width: number,
    height: number
) {
    if (
        !Number.isFinite(width) ||
        !Number.isFinite(height) ||
        width <= 0 ||
        height <= 0
    ) {
        throw new Error("Invalid warehouse dimensions.");
    }

    const { data, error } = await supabase
        .from("warehouses")
        .update({
            map_width: width,
            map_height: height,
        })
        .eq("id", warehouseId)
        .select()
        .single();

    if (error) throw error;

    return data;
}

export async function updateInventoryQuantity(
    warehouseId: string,
    inventoryCode: string,
    quantity: number,
    expectedQuantity: number
) {
    if (
        !Number.isFinite(quantity) ||
        quantity < 0
    ) {
        throw new Error("Invalid inventory quantity.");
    }

    const { data, error } = await supabase
        .from("inventories")
        .update({
            qty: quantity,
        })
        .eq("warehouse_id", warehouseId)
        .eq("code", inventoryCode)
        .eq("qty", expectedQuantity)
        .select()
        .maybeSingle();

    if (error) throw error;

    if (!data) {
        throw new Error(
            "Inventory changed or access was denied. Refresh before retrying."
        );
    }

    return data;
}

export function subscribeToWarehouse(
    warehouseId: string,
    onChange: () => void
) {
    const channel = supabase.channel(
        `warehouse:${warehouseId}:${crypto.randomUUID()}`
    );

    const tables = [
        "locations",
        "shelves",
        "inventories",
        "transport_tasks",
        "polygon_annotations",
        "text_annotations",
        "location_shelf_models",
        "exceptions",
        "location_videos",
    ];

    for (const table of tables) {
        channel.on(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table,
                filter: `warehouse_id=eq.${warehouseId}`,
            },
            () => onChange()
        );
    }

    channel.subscribe();

    return () => {
        void supabase.removeChannel(channel);
    };
}