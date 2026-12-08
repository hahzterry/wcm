import {
    memo,
    useMemo,
    useEffect,
} from "react";

import { useAtomValue } from "jotai";

import {
    selectedTasksAtom,
    mapLocationsAtom,
    transportTasksAtom,
} from "../store";

import { AnimatedArrow } from "./AnimatedArrow";

import type {
    LocationMapElementModel,
} from "../types/location";

import type {
    TransportTaskMapModel,
} from "../types/transportTask";


/* =========================================================
   WCM INTELLIGENCE

   Warehouse Transport Intelligence
   Task Arrow Manager

   Responsibilities:
   - Selected transport task visualization
   - Incoming warehouse movements
   - Outgoing warehouse movements
   - Location indexing
   - Transport task indexing
   - Route classification
   - Duplicate route prevention
   - Incomplete route handling
   - Optional route diagnostics
   - Accessible route descriptions
   - Optimized React rendering
   ========================================================= */


/* =========================================================
   1. COMPONENT CONFIGURATION
   ========================================================= */

const CONFIG = {
    enableDiagnostics: false,

    // Preserve the original behavior when a task has
    // a known source but no mapped destination.
    showIncompleteRoutes: true,

    // Preserve the original selected-task behavior.
    showAllTasksWhenUnselected: false,
} as const;


/* =========================================================
   2. TRANSPORT INTELLIGENCE TYPES
   ========================================================= */

type RouteDirection =
    | "incoming"
    | "outgoing"
    | "internal"
    | "selected"
    | "movement";

type RouteStatus =
    | "complete"
    | "incomplete"
    | "stationary";

type RouteIssue =
    | "missing-source"
    | "missing-target"
    | "missing-endpoints"
    | "duplicate-task";

interface TaskSelection {
    taskCode?: string | null;
    locationCode?: string | null;
}

interface TransportRoute {
    id: string;

    task: TransportTaskMapModel;

    source: LocationMapElementModel;

    target: LocationMapElementModel;

    direction: RouteDirection;

    status: RouteStatus;

    description: string;
}

interface RouteDiagnostic {
    taskCode: string;

    issue: RouteIssue;

    message: string;
}

interface RouteBuildResult {
    routes: TransportRoute[];

    diagnostics: RouteDiagnostic[];
}

interface RouteStatistics {
    total: number;

    incoming: number;

    outgoing: number;

    internal: number;

    selected: number;

    movement: number;

    incomplete: number;

    stationary: number;
}

interface TaskIndex {
    byCode: Map<
        string,
        TransportTaskMapModel[]
    >;

    byLocation: Map<
        string,
        TransportTaskMapModel[]
    >;
}


/* =========================================================
   3. TRANSPORT COLOR SYSTEM

   These colors are exposed as route metadata for
   compatibility with the warehouse stylesheet and
   future AnimatedArrow upgrades.
   ========================================================= */

const ROUTE_COLORS: Record<
    RouteDirection,
    string
> = {
    incoming: "#059669",

    outgoing: "#2563EB",

    internal: "#0891B2",

    selected: "#7C3AED",

    movement: "#64748B",
};

const INCOMPLETE_ROUTE_COLOR =
    "#D97706";


/* =========================================================
   4. IDENTIFIER UTILITIES
   ========================================================= */

function normalizeIdentifier(
    value: unknown
): string {

    if (
        value === null ||
        value === undefined
    ) {
        return "";
    }

    return String(value);
}

function hasIdentifier(
    value: unknown
): boolean {

    return (
        normalizeIdentifier(value).trim()
            .length > 0
    );
}


/* =========================================================
   5. WAREHOUSE LOCATION INDEX

   Creates a direct lookup table for warehouse locations.

   This avoids repeatedly scanning the location array
   for every transport task.
   ========================================================= */

function buildLocationIndex(
    locations: LocationMapElementModel[]
): Map<string, LocationMapElementModel> {

    const index = new Map<
        string,
        LocationMapElementModel
    >();

    for (const location of locations) {

        const code = normalizeIdentifier(
            location.code
        );

        if (!hasIdentifier(code)) {
            continue;
        }

        // Preserve the first matching location,
        // consistent with the original Array.find().
        if (!index.has(code)) {

            index.set(
                code,
                location
            );
        }
    }

    return index;
}


/* =========================================================
   6. TRANSPORT TASK INDEX
   ========================================================= */

function addTaskToIndex(
    index: Map<
        string,
        TransportTaskMapModel[]
    >,

    key: string,

    task: TransportTaskMapModel
): void {

    if (!hasIdentifier(key)) {
        return;
    }

    const existing = index.get(key);

    if (existing) {

        existing.push(task);

    } else {

        index.set(
            key,
            [task]
        );
    }
}

function buildTaskIndex(
    tasks: TransportTaskMapModel[]
): TaskIndex {

    const byCode = new Map<
        string,
        TransportTaskMapModel[]
    >();

    const byLocation = new Map<
        string,
        TransportTaskMapModel[]
    >();

    for (const task of tasks) {

        const taskCode =
            normalizeIdentifier(
                task.code
            );

        const sourceCode =
            normalizeIdentifier(
                task.startLocationCode
            );

        const targetCode =
            normalizeIdentifier(
                task.endLocationCode
            );


        // Index by transport task identifier.

        addTaskToIndex(
            byCode,
            taskCode,
            task
        );


        // Index by source location.

        addTaskToIndex(
            byLocation,
            sourceCode,
            task
        );


        // Avoid indexing the same task twice
        // when source and destination are identical.

        if (targetCode !== sourceCode) {

            addTaskToIndex(
                byLocation,
                targetCode,
                task
            );
        }
    }

    return {
        byCode,
        byLocation,
    };
}


/* =========================================================
   7. SELECT ACTIVE TRANSPORT TASKS

   Selection priority:
   1. Explicitly selected task
   2. Selected warehouse location
   3. Optional all-task visualization
   ========================================================= */

function getActiveTasks(
    tasks: TransportTaskMapModel[],

    index: TaskIndex,

    selection: TaskSelection | null | undefined
): TransportTaskMapModel[] {

    if (!selection) {

        return CONFIG.showAllTasksWhenUnselected
            ? tasks
            : [];
    }

    const taskCode =
        normalizeIdentifier(
            selection.taskCode
        );

    const locationCode =
        normalizeIdentifier(
            selection.locationCode
        );


    // Explicit task selection takes priority.

    if (hasIdentifier(taskCode)) {

        return (
            index.byCode.get(taskCode) ??
            []
        );
    }


    // Display tasks associated with the selected location.

    if (hasIdentifier(locationCode)) {

        return (
            index.byLocation.get(locationCode) ??
            []
        );
    }

    return CONFIG.showAllTasksWhenUnselected
        ? tasks
        : [];
}


/* =========================================================
   8. ROUTE DIRECTION CLASSIFICATION
   ========================================================= */

function determineRouteDirection(
    task: TransportTaskMapModel,

    selection: TaskSelection | null | undefined
): RouteDirection {

    const selectedTaskCode =
        normalizeIdentifier(
            selection?.taskCode
        );

    const selectedLocationCode =
        normalizeIdentifier(
            selection?.locationCode
        );

    const sourceCode =
        normalizeIdentifier(
            task.startLocationCode
        );

    const targetCode =
        normalizeIdentifier(
            task.endLocationCode
        );


    // Explicit task selection.

    if (
        hasIdentifier(selectedTaskCode) &&

        normalizeIdentifier(task.code) ===
            selectedTaskCode
    ) {
        return "selected";
    }


    // No warehouse location selected.

    if (!hasIdentifier(selectedLocationCode)) {

        return "movement";
    }


    const isSource =
        sourceCode === selectedLocationCode;

    const isTarget =
        targetCode === selectedLocationCode;


    // Movement within the selected location.

    if (isSource && isTarget) {

        return "internal";
    }


    // Movement leaving the selected location.

    if (isSource) {

        return "outgoing";
    }


    // Movement arriving at the selected location.

    if (isTarget) {

        return "incoming";
    }

    return "movement";
}


/* =========================================================
   9. HUMAN-READABLE ROUTE LABELS
   ========================================================= */

function getDirectionLabel(
    direction: RouteDirection
): string {

    switch (direction) {

        case "incoming":
            return "Incoming movement";

        case "outgoing":
            return "Outgoing movement";

        case "internal":
            return "Internal movement";

        case "selected":
            return "Selected transport task";

        case "movement":
            return "Warehouse movement";
    }
}

function getRouteStatusLabel(
    status: RouteStatus
): string {

    switch (status) {

        case "complete":
            return "Mapped route";

        case "incomplete":
            return "Incomplete route";

        case "stationary":
            return "Same-location route";
    }
}


/* =========================================================
   10. ACCESSIBLE ROUTE DESCRIPTION
   ========================================================= */

function buildRouteDescription(
    task: TransportTaskMapModel,

    direction: RouteDirection,

    status: RouteStatus
): string {

    const taskCode =
        normalizeIdentifier(
            task.code
        ) || "Unknown task";

    const sourceCode =
        normalizeIdentifier(
            task.startLocationCode
        ) || "Unknown source";

    const targetCode =
        normalizeIdentifier(
            task.endLocationCode
        ) || "Unknown destination";

    return [

        getDirectionLabel(direction),

        `Task ${taskCode}`,

        `From ${sourceCode}`,

        `To ${targetCode}`,

        getRouteStatusLabel(status),

    ].join(". ");
}


/* =========================================================
   11. UNIQUE ROUTE IDENTIFIER
   ========================================================= */

function createRouteId(
    task: TransportTaskMapModel
): string {

    return JSON.stringify([

        normalizeIdentifier(
            task.code
        ),

        normalizeIdentifier(
            task.startLocationCode
        ),

        normalizeIdentifier(
            task.endLocationCode
        ),

    ]);
}


/* =========================================================
   12. TRANSPORT ROUTE ENGINE

   Converts transport task records into renderable
   warehouse movement routes.

   Important:
   These are visual source-to-destination connections,
   not calculated forklift or AGV navigation paths.
   ========================================================= */

function buildTransportRoutes(
    tasks: TransportTaskMapModel[],

    locationIndex: Map<
        string,
        LocationMapElementModel
    >,

    selection: TaskSelection | null | undefined
): RouteBuildResult {

    const routes: TransportRoute[] = [];

    const diagnostics: RouteDiagnostic[] = [];

    const processedRoutes =
        new Set<string>();


    for (const task of tasks) {

        const taskCode =
            normalizeIdentifier(
                task.code
            );

        const routeId =
            createRouteId(task);


        /* =============================================
           Prevent duplicate route rendering
           ============================================= */

        if (processedRoutes.has(routeId)) {

            diagnostics.push({

                taskCode,

                issue: "duplicate-task",

                message:
                    `Duplicate transport route ignored: ${taskCode}`,

            });

            continue;
        }

        processedRoutes.add(routeId);


        /* =============================================
           Resolve source and destination locations
           ============================================= */

        const sourceCode =
            normalizeIdentifier(
                task.startLocationCode
            );

        const targetCode =
            normalizeIdentifier(
                task.endLocationCode
            );

        const source =
            locationIndex.get(sourceCode);

        const target =
            locationIndex.get(targetCode);


        /* =============================================
           Classify transport direction
           ============================================= */

        const direction =
            determineRouteDirection(
                task,
                selection
            );


        /* =============================================
           Both endpoints are missing
           ============================================= */

        if (!source && !target) {

            diagnostics.push({

                taskCode,

                issue: "missing-endpoints",

                message:
                    `Task ${taskCode} has no mapped source or destination.`,

            });

            continue;
        }


        /* =============================================
           Missing source location
           ============================================= */

        if (!source) {

            diagnostics.push({

                taskCode,

                issue: "missing-source",

                message:
                    `Source location could not be resolved for task ${taskCode}.`,

            });

            // Preserve the original behavior:
            // do not draw a route without a known source.

            continue;
        }


        /* =============================================
           Missing destination location
           ============================================= */

        if (!target) {

            diagnostics.push({

                taskCode,

                issue: "missing-target",

                message:
                    `Destination location could not be resolved for task ${taskCode}.`,

            });

            if (!CONFIG.showIncompleteRoutes) {

                continue;
            }

            const status: RouteStatus =
                "incomplete";

            routes.push({

                id: routeId,

                task,

                source,

                // Preserve the original fallback behavior.
                target: source,

                direction,

                status,

                description:
                    buildRouteDescription(
                        task,
                        direction,
                        status
                    ),

            });

            continue;
        }


        /* =============================================
           Both endpoints successfully resolved
           ============================================= */

        const status: RouteStatus =
            source.code === target.code
                ? "stationary"
                : "complete";

        routes.push({

            id: routeId,

            task,

            source,

            target,

            direction,

            status,

            description:
                buildRouteDescription(
                    task,
                    direction,
                    status
                ),

        });
    }

    return {
        routes,
        diagnostics,
    };
}


/* =========================================================
   13. TRANSPORT ROUTE STATISTICS

   All statistics are derived from actual renderable
   routes. No simulated warehouse metrics are used.
   ========================================================= */

function calculateRouteStatistics(
    routes: TransportRoute[]
): RouteStatistics {

    const statistics: RouteStatistics = {

        total: routes.length,

        incoming: 0,

        outgoing: 0,

        internal: 0,

        selected: 0,

        movement: 0,

        incomplete: 0,

        stationary: 0,
    };

    for (const route of routes) {

        statistics[route.direction]++;

        if (route.status === "incomplete") {

            statistics.incomplete++;
        }

        if (route.status === "stationary") {

            statistics.stationary++;
        }
    }

    return statistics;
}


/* =========================================================
   14. ROUTE COLOR RESOLUTION
   ========================================================= */

function getRouteColor(
    route: TransportRoute
): string {

    if (route.status === "incomplete") {

        return INCOMPLETE_ROUTE_COLOR;
    }

    return ROUTE_COLORS[
        route.direction
    ];
}


/* =========================================================
   15. MEMOIZED TRANSPORT ROUTE COMPONENT

   Preserves the existing AnimatedArrow interface:
   - source
   - target

   Additional route metadata is exposed through
   HTML data attributes and CSS custom properties.
   ========================================================= */

const TransportRouteArrow = memo(
    function TransportRouteArrow({
        route,
    }: {
        route: TransportRoute;
    }) {

        const color =
            getRouteColor(route);

        return (
            <div

                className={[
                    "transport-route",

                    `transport-route-${route.direction}`,

                    `transport-route-${route.status}`,

                ].join(" ")}

                data-task-code={
                    route.task.code
                }

                data-source-location={
                    route.source.code
                }

                data-target-location={
                    route.task.endLocationCode ??
                    ""
                }

                data-rendered-target-location={
                    route.target.code
                }

                data-route-direction={
                    route.direction
                }

                data-route-status={
                    route.status
                }

                data-route-color={
                    color
                }

                role="img"

                aria-label={
                    route.description
                }

                style={{

                    position: "absolute",

                    inset: 0,

                    pointerEvents: "none",

                    // Available to the AnimatedArrow
                    // stylesheet through inheritance.
                    "--route-color": color,

                } as React.CSSProperties}
            >
                <AnimatedArrow

                    source={
                        route.source
                    }

                    target={
                        route.target
                    }

                />
            </div>
        );
    }
);

TransportRouteArrow.displayName =
    "TransportRouteArrow";


/* =========================================================
   16. MAIN TASK ARROW MANAGER
   ========================================================= */

export function TaskArrowManager() {


    /* =====================================================
       17. WAREHOUSE STORE
       ===================================================== */

    const tasks =
        useAtomValue(
            transportTasksAtom
        );

    const locations =
        useAtomValue(
            mapLocationsAtom
        );

    const selection =
        useAtomValue(
            selectedTasksAtom
        );


    /* =====================================================
       18. INDEX WAREHOUSE LOCATIONS
       ===================================================== */

    const locationIndex =
        useMemo(

            () =>
                buildLocationIndex(
                    locations
                ),

            [locations]

        );


    /* =====================================================
       19. INDEX TRANSPORT TASKS
       ===================================================== */

    const taskIndex =
        useMemo(

            () =>
                buildTaskIndex(
                    tasks
                ),

            [tasks]

        );


    /* =====================================================
       20. RESOLVE ACTIVE TASKS
       ===================================================== */

    const activeTasks =
        useMemo(

            () =>
                getActiveTasks(
                    tasks,
                    taskIndex,
                    selection
                ),

            [
                tasks,
                taskIndex,
                selection,
            ]

        );


    /* =====================================================
       21. BUILD WAREHOUSE MOVEMENT ROUTES
       ===================================================== */

    const routeResult =
        useMemo(

            () =>
                buildTransportRoutes(
                    activeTasks,
                    locationIndex,
                    selection
                ),

            [
                activeTasks,
                locationIndex,
                selection,
            ]

        );

    const {
        routes,
        diagnostics,
    } = routeResult;


    /* =====================================================
       22. CALCULATE TRANSPORT STATISTICS
       ===================================================== */

    const statistics =
        useMemo(

            () =>
                calculateRouteStatistics(
                    routes
                ),

            [routes]

        );


    /* =====================================================
       23. OPTIONAL TRANSPORT DIAGNOSTICS

       Disabled by default to avoid excessive
       production console output.
       ===================================================== */

    useEffect(() => {

        if (!CONFIG.enableDiagnostics) {

            return;
        }

        if (diagnostics.length === 0) {

            return;
        }

        console.groupCollapsed(
            `[WCM Intelligence] Transport diagnostics (${diagnostics.length})`
        );

        console.table(
            diagnostics
        );

        console.groupEnd();

    }, [diagnostics]);


    /* =====================================================
       24. EMPTY STATE

       No transport overlay is rendered when no valid
       selected routes are available.
       ===================================================== */

    if (routes.length === 0) {

        return null;
    }


    /* =====================================================
       25. TRANSPORT INTELLIGENCE OVERLAY
       ===================================================== */

    return (
        <div

            className="warehouse-transport-overlay"

            role="group"

            aria-label={
                `Warehouse transport visualization. ` +

                `${statistics.total} routes. ` +

                `${statistics.incoming} incoming. ` +

                `${statistics.outgoing} outgoing. ` +

                `${statistics.incomplete} incomplete.`
            }

            data-active-task-count={
                activeTasks.length
            }

            data-route-count={
                statistics.total
            }

            data-incoming-count={
                statistics.incoming
            }

            data-outgoing-count={
                statistics.outgoing
            }

            data-internal-count={
                statistics.internal
            }

            data-selected-count={
                statistics.selected
            }

            data-movement-count={
                statistics.movement
            }

            data-incomplete-count={
                statistics.incomplete
            }

            data-stationary-count={
                statistics.stationary
            }

            data-diagnostic-count={
                diagnostics.length
            }

            style={{

                position: "absolute",

                inset: 0,

                width: "100%",

                height: "100%",

                overflow: "visible",

                pointerEvents: "none",

            }}
        >

            {routes.map((route) => (

                <TransportRouteArrow

                    key={
                        route.id
                    }

                    route={
                        route
                    }

                />

            ))}

        </div>
    );
}