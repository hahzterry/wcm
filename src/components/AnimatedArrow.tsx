import {
    memo,
    useMemo,
    type CSSProperties,
} from "react";

import {
    getBoxToBoxArrow,
    type ArrowOptions,
} from "perfect-arrows";

import type {
    Rectangle,
} from "../types/rectangle";

/*
 * Original arrow geometry approach adapted from:
 * https://github.com/Little-Languages/quiver
 *
 * WCM Intelligence
 * Warehouse Transport Visualization
 */


/* =========================================================
   1. COMPONENT TYPES
   ========================================================= */

interface Props {
    source: Rectangle;
    target: Rectangle;

    // Optional overrides.
    // Existing TaskArrowManager calls remain compatible.
    color?: string;
    strokeWidth?: number;
    animated?: boolean;
    dashed?: boolean;
    duration?: number;
    className?: string;
}

type Arrow = [
    sx: number,
    sy: number,
    cx: number,
    cy: number,
    ex: number,
    ey: number,
    ae: number,
    as: number,
    ac: number
];

interface Point {
    x: number;
    y: number;
}

interface ArrowGeometry {
    start: Point;
    end: Point;
    control: Point;
    angle: number;
    path: string;
    length: number;
    isLoop: boolean;
}

interface ArrowStyle extends CSSProperties {
    "--path"?: string;
    "--arrow-color"?: string;
    "--arrow-duration"?: string;
    "--arrow-stroke-width"?: string;
}


/* =========================================================
   2. TRANSPORT VISUALIZATION CONFIGURATION
   ========================================================= */

const CONFIG = {
    defaultColor: "#7C3AED",

    defaultStrokeWidth: 3,

    defaultDuration: 2,

    minimumDuration: 0.5,

    maximumDuration: 30,

    sourceRadius: 4,

    arrowHeadLength: 12,

    arrowHeadWidth: 6,

    outlineWidth: 3,

    loopMinimumSize: 24,

    curveStrength: 0.12,
} as const;


/* =========================================================
   3. DEFAULT ARROW OPTIONS
   ========================================================= */

const DEFAULT_ARROW_OPTIONS: ArrowOptions = {
    bow: 0,

    stretch: 0.25,

    stretchMin: 50,

    stretchMax: 420,

    padStart: 3,

    padEnd: 20,

    flip: false,

    straights: true,
};


/* =========================================================
   4. NUMBER VALIDATION
   ========================================================= */

function isFiniteNumber(
    value: unknown
): value is number {

    return (
        typeof value === "number" &&
        Number.isFinite(value)
    );
}

function clamp(
    value: number,
    minimum: number,
    maximum: number
): number {

    return Math.min(
        maximum,
        Math.max(minimum, value)
    );
}


/* =========================================================
   5. RECTANGLE VALIDATION

   Prevents invalid warehouse geometry from producing
   malformed SVG paths.
   ========================================================= */

function isValidRectangle(
    rectangle: Rectangle
): boolean {

    if (!rectangle) {
        return false;
    }

    return (

        isFiniteNumber(rectangle.x) &&

        isFiniteNumber(rectangle.y) &&

        isFiniteNumber(rectangle.w) &&

        isFiniteNumber(rectangle.h) &&

        rectangle.w > 0 &&

        rectangle.h > 0

    );
}


/* =========================================================
   6. RECTANGLE CENTER
   ========================================================= */

function getRectangleCenter(
    rectangle: Rectangle
): Point {

    return {
        x: rectangle.x + rectangle.w / 2,

        y: rectangle.y + rectangle.h / 2,
    };
}


/* =========================================================
   7. POINT DISTANCE
   ========================================================= */

function getDistance(
    first: Point,
    second: Point
): number {

    return Math.hypot(
        second.x - first.x,

        second.y - first.y
    );
}


/* =========================================================
   8. SAME-LOCATION DETECTION

   TaskArrowManager can pass the same location as both
   source and target when a destination is unavailable.
   ========================================================= */

function isSameRectangle(
    source: Rectangle,
    target: Rectangle
): boolean {

    const tolerance = 0.001;

    return (

        Math.abs(source.x - target.x) < tolerance &&

        Math.abs(source.y - target.y) < tolerance &&

        Math.abs(source.w - target.w) < tolerance &&

        Math.abs(source.h - target.h) < tolerance

    );
}


/* =========================================================
   9. QUADRATIC CURVE LENGTH ESTIMATION

   Estimates visual route length by sampling the curve.
   This is map geometry, not physical travel distance.
   ========================================================= */

function estimateQuadraticLength(
    start: Point,
    control: Point,
    end: Point,
    samples = 20
): number {

    let length = 0;

    let previous = start;

    for (
        let index = 1;
        index <= samples;
        index++
    ) {

        const t = index / samples;

        const inverse = 1 - t;

        const point: Point = {

            x:
                inverse * inverse * start.x +

                2 * inverse * t * control.x +

                t * t * end.x,

            y:
                inverse * inverse * start.y +

                2 * inverse * t * control.y +

                t * t * end.y,
        };

        length += getDistance(
            previous,
            point
        );

        previous = point;
    }

    return length;
}


/* =========================================================
   10. CUBIC CURVE LENGTH ESTIMATION
   ========================================================= */

function estimateCubicLength(
    start: Point,
    controlOne: Point,
    controlTwo: Point,
    end: Point,
    samples = 24
): number {

    let length = 0;

    let previous = start;

    for (
        let index = 1;
        index <= samples;
        index++
    ) {

        const t = index / samples;

        const inverse = 1 - t;

        const point: Point = {

            x:
                inverse ** 3 * start.x +

                3 * inverse ** 2 * t * controlOne.x +

                3 * inverse * t ** 2 * controlTwo.x +

                t ** 3 * end.x,

            y:
                inverse ** 3 * start.y +

                3 * inverse ** 2 * t * controlOne.y +

                3 * inverse * t ** 2 * controlTwo.y +

                t ** 3 * end.y,
        };

        length += getDistance(
            previous,
            point
        );

        previous = point;
    }

    return length;
}


/* =========================================================
   11. ARROW ANGLE CALCULATION
   ========================================================= */

function getArrowAngle(
    from: Point,
    to: Point
): number {

    return Math.atan2(

        to.y - from.y,

        to.x - from.x

    ) * (180 / Math.PI);
}


/* =========================================================
   12. PERFECT ARROWS INTEGRATION

   Preserves the existing perfect-arrows dependency.
   ========================================================= */

function getArrow(
    source: Rectangle,
    target: Rectangle,
    options: ArrowOptions
): Arrow {

    return getBoxToBoxArrow(

        source.x,

        source.y,

        source.w,

        source.h,

        target.x,

        target.y,

        target.w,

        target.h,

        options

    ) as Arrow;
}


/* =========================================================
   13. SAME-LOCATION LOOP GEOMETRY

   Creates a visible loop outside the location boundary.

   Used for:
   - Same-location tasks
   - Source-only fallback routes

   The parent TaskArrowManager determines whether the
   route represents an incomplete or same-location task.
   ========================================================= */

function createLoopGeometry(
    rectangle: Rectangle
): ArrowGeometry {

    const loopSize = Math.max(

        CONFIG.loopMinimumSize,

        Math.min(
            rectangle.w,
            rectangle.h
        ) * 0.65
    );

    const start: Point = {

        x:
            rectangle.x +
            rectangle.w,

        y:
            rectangle.y +
            rectangle.h * 0.25,
    };

    const end: Point = {

        x:
            rectangle.x +
            rectangle.w + 12,

        y:
            rectangle.y +
            rectangle.h * 0.75,
    };

    const controlOne: Point = {

        x:
            rectangle.x +
            rectangle.w +
            loopSize * 2,

        y:
            rectangle.y -
            loopSize,
    };

    const controlTwo: Point = {

        x:
            rectangle.x +
            rectangle.w +
            loopSize * 2,

        y:
            rectangle.y +
            rectangle.h +
            loopSize,
    };

    const path = [

        `M ${start.x},${start.y}`,

        `C ${controlOne.x},${controlOne.y}`,

        `${controlTwo.x},${controlTwo.y}`,

        `${end.x},${end.y}`,

    ].join(" ");

    return {

        start,

        end,

        control: controlTwo,

        angle: getArrowAngle(
            controlTwo,
            end
        ),

        path,

        length: estimateCubicLength(
            start,
            controlOne,
            controlTwo,
            end
        ),

        isLoop: true,
    };
}


/* =========================================================
   14. RECTANGLE BOUNDARY INTERSECTION

   Finds the edge of a location in the direction of
   another point.
   ========================================================= */

function getBoundaryPoint(
    rectangle: Rectangle,
    toward: Point
): Point {

    const center =
        getRectangleCenter(rectangle);

    const dx =
        toward.x - center.x;

    const dy =
        toward.y - center.y;

    if (dx === 0 && dy === 0) {

        return {
            x: rectangle.x + rectangle.w,
            y: center.y,
        };
    }

    const horizontalRatio =
        dx === 0

            ? Infinity

            : (rectangle.w / 2) /
                Math.abs(dx);

    const verticalRatio =
        dy === 0

            ? Infinity

            : (rectangle.h / 2) /
                Math.abs(dy);

    const ratio = Math.min(
        horizontalRatio,
        verticalRatio
    );

    return {

        x: center.x + dx * ratio,

        y: center.y + dy * ratio,
    };
}


/* =========================================================
   15. FALLBACK ROUTE GEOMETRY

   Used when perfect-arrows returns invalid coordinates
   or cannot calculate a usable path.
   ========================================================= */

function createFallbackGeometry(
    source: Rectangle,
    target: Rectangle
): ArrowGeometry | null {

    const sourceCenter =
        getRectangleCenter(source);

    const targetCenter =
        getRectangleCenter(target);

    const centerDistance =
        getDistance(
            sourceCenter,
            targetCenter
        );

    if (centerDistance < 0.001) {

        return createLoopGeometry(source);
    }

    const start = getBoundaryPoint(

        source,

        targetCenter
    );

    const targetBoundary = getBoundaryPoint(

        target,

        sourceCenter
    );

    const distance = getDistance(

        start,

        targetBoundary
    );

    // Overlapping or extremely close rectangles.
    // Do not invent a movement route.

    if (distance < 1) {

        return null;
    }

    const directionX =
        (targetCenter.x - sourceCenter.x) /
        centerDistance;

    const directionY =
        (targetCenter.y - sourceCenter.y) /
        centerDistance;

    const padding = Math.min(
        20,
        distance * 0.25
    );

    const end: Point = {

        x:
            targetBoundary.x -
            directionX * padding,

        y:
            targetBoundary.y -
            directionY * padding,
    };

    const curveOffset = clamp(

        distance * CONFIG.curveStrength,

        0,

        80
    );

    const control: Point = {

        x:
            (start.x + end.x) / 2 -
            directionY * curveOffset,

        y:
            (start.y + end.y) / 2 +
            directionX * curveOffset,
    };

    const path = [

        `M ${start.x},${start.y}`,

        `Q ${control.x},${control.y}`,

        `${end.x},${end.y}`,

    ].join(" ");

    return {

        start,

        end,

        control,

        angle: getArrowAngle(
            control,
            end
        ),

        path,

        length: estimateQuadraticLength(
            start,
            control,
            end
        ),

        isLoop: false,
    };
}


/* =========================================================
   16. MAIN ARROW GEOMETRY ENGINE
   ========================================================= */

function createArrowGeometry(
    source: Rectangle,
    target: Rectangle
): ArrowGeometry | null {

    if (

        !isValidRectangle(source) ||

        !isValidRectangle(target)

    ) {

        return null;
    }


    // Same-location movement or missing destination
    // fallback supplied by TaskArrowManager.

    if (isSameRectangle(source, target)) {

        return createLoopGeometry(source);
    }


    try {

        const [

            sx,

            sy,

            cx,

            cy,

            ex,

            ey,

            ae,

        ] = getArrow(

            source,

            target,

            DEFAULT_ARROW_OPTIONS
        );


        // Validate every required geometry value.

        const valid = [

            sx,

            sy,

            cx,

            cy,

            ex,

            ey,

            ae,

        ].every(Number.isFinite);


        if (!valid) {

            return createFallbackGeometry(
                source,
                target
            );
        }


        const start: Point = {

            x: sx,

            y: sy,
        };

        const control: Point = {

            x: cx,

            y: cy,
        };

        const end: Point = {

            x: ex,

            y: ey,
        };


        const length =
            estimateQuadraticLength(

                start,

                control,

                end
            );


        if (
            !Number.isFinite(length) ||
            length < 1
        ) {

            return createFallbackGeometry(
                source,
                target
            );
        }


        const path = [

            `M ${sx},${sy}`,

            `Q ${cx},${cy}`,

            `${ex},${ey}`,

        ].join(" ");


        return {

            start,

            end,

            control,

            angle:
                ae * (180 / Math.PI),

            path,

            length,

            isLoop: false,
        };

    } catch {

        return createFallbackGeometry(
            source,
            target
        );
    }
}


/* =========================================================
   17. ANIMATION DURATION

   Optional explicit duration overrides the inherited
   route animation duration from TaskArrowManager CSS.
   ========================================================= */

function resolveDuration(
    duration?: number
): string {

    if (
        isFiniteNumber(duration) &&
        duration > 0
    ) {

        return `${clamp(

            duration,

            CONFIG.minimumDuration,

            CONFIG.maximumDuration

        )}s`;
    }

    return `var(--route-animation-duration, ${CONFIG.defaultDuration}s)`;
}


/* =========================================================
   18. STROKE WIDTH VALIDATION
   ========================================================= */

function resolveStrokeWidth(
    strokeWidth?: number
): number {

    if (
        isFiniteNumber(strokeWidth) &&
        strokeWidth > 0
    ) {

        return clamp(
            strokeWidth,
            1,
            12
        );
    }

    return CONFIG.defaultStrokeWidth;
}


/* =========================================================
   19. MAIN ANIMATED ARROW COMPONENT
   ========================================================= */

export const AnimatedArrow = memo(
    function AnimatedArrow({

        source,

        target,

        color,

        strokeWidth,

        animated = true,

        dashed = true,

        duration,

        className = "",

    }: Props) {


        /* =================================================
           20. MEMOIZED ROUTE GEOMETRY
           ================================================= */

        const geometry = useMemo(

            () => createArrowGeometry(

                source,

                target
            ),

            [
                source,
                target,
            ]
        );


        /* =================================================
           21. INVALID GEOMETRY PROTECTION
           ================================================= */

        if (!geometry) {

            return null;
        }


        /* =================================================
           22. ROUTE VISUAL CONFIGURATION
           ================================================= */

        const resolvedColor =

            color ||

            `var(--route-color, ${CONFIG.defaultColor})`;


        const resolvedStrokeWidth =
            resolveStrokeWidth(strokeWidth);


        const resolvedDuration =
            resolveDuration(duration);


        const arrowHeadLength =

            CONFIG.arrowHeadLength *

            (resolvedStrokeWidth / 3);


        const arrowHeadWidth =

            CONFIG.arrowHeadWidth *

            (resolvedStrokeWidth / 3);


        const arrowHeadPoints = [

            `0,${-arrowHeadWidth}`,

            `${arrowHeadLength},0`,

            `0,${arrowHeadWidth}`,

        ].join(" ");


        const arrowHeadTransform = [

            `translate(${geometry.end.x},${geometry.end.y})`,

            `rotate(${geometry.angle})`,

        ].join(" ");


        /* =================================================
           23. CSS CUSTOM PROPERTIES

           Inherits the route color and animation speed
           supplied by TaskArrowManager.
           ================================================= */

        const arrowStyle: ArrowStyle = {

            position: "absolute",

            inset: 0,

            width: "100%",

            height: "100%",

            pointerEvents: "none",

            overflow: "visible",

            zIndex: 2,

            "--path":
                `"${geometry.path}"`,

            "--arrow-color":
                resolvedColor,

            "--arrow-duration":
                resolvedDuration,

            "--arrow-stroke-width":
                `${resolvedStrokeWidth}px`,
        };


        /* =================================================
           24. COMPONENT CLASS NAMES
           ================================================= */

        const classes = [

            "animated-arrow",

            "warehouse-animated-arrow",

            geometry.isLoop

                ? "warehouse-arrow-loop"

                : "warehouse-arrow-standard",

            animated

                ? "warehouse-arrow-active"

                : "warehouse-arrow-static",

            dashed

                ? "warehouse-arrow-dashed"

                : "warehouse-arrow-solid",

            className,

        ]
            .filter(Boolean)
            .join(" ");


        /* =================================================
           25. SVG ARROW VISUALIZATION
           ================================================= */

        return (
            <div

                className={classes}

                data-arrow-type={

                    geometry.isLoop

                        ? "loop"

                        : "standard"
                }

                data-animated={

                    animated

                        ? "true"

                        : "false"
                }

                data-route-length={

                    Math.round(
                        geometry.length
                    )
                }

                aria-hidden="true"

                style={arrowStyle}
            >

                <svg

                    part="svg-arrow"

                    className="warehouse-arrow-svg"

                    xmlns="http://www.w3.org/2000/svg"

                    focusable="false"

                    aria-hidden="true"

                    style={{

                        position: "absolute",

                        inset: 0,

                        width: "100%",

                        height: "100%",

                        overflow: "visible",

                        pointerEvents: "none",
                    }}
                >

                    {/* =============================
                        26. HIGH-CONTRAST ROUTE OUTLINE
                       ============================= */}

                    <path

                        className="warehouse-arrow-outline"

                        d={geometry.path}

                        fill="none"

                        stroke="var(--arrow-outline-color, #FFFFFF)"

                        strokeWidth={

                            resolvedStrokeWidth +

                            CONFIG.outlineWidth
                        }

                        strokeLinecap="round"

                        strokeLinejoin="round"

                        opacity={0.8}

                    />


                    {/* =============================
                        27. TRANSPORT ROUTE GLOW
                       ============================= */}

                    <path

                        className="warehouse-arrow-glow"

                        d={geometry.path}

                        fill="none"

                        stroke="var(--arrow-color)"

                        strokeWidth={

                            resolvedStrokeWidth + 5
                        }

                        strokeLinecap="round"

                        strokeLinejoin="round"

                        opacity={0.12}

                    />


                    {/* =============================
                        28. MAIN TRANSPORT ROUTE
                       ============================= */}

                    <path

                        className="warehouse-arrow-path"

                        d={geometry.path}

                        fill="none"

                        stroke="var(--arrow-color)"

                        strokeWidth={

                            resolvedStrokeWidth
                        }

                        strokeLinecap="round"

                        strokeLinejoin="round"

                        strokeDasharray={

                            dashed

                                ? "8 5"

                                : undefined
                        }

                    />


                    {/* =============================
                        29. SOURCE LOCATION HALO
                       ============================= */}

                    <circle

                        className="warehouse-arrow-source-halo"

                        cx={geometry.start.x}

                        cy={geometry.start.y}

                        r={

                            CONFIG.sourceRadius + 4
                        }

                        fill="var(--arrow-color)"

                        opacity={0.18}

                    />


                    {/* =============================
                        30. SOURCE LOCATION INDICATOR
                       ============================= */}

                    <circle

                        className="warehouse-arrow-source"

                        cx={geometry.start.x}

                        cy={geometry.start.y}

                        r={CONFIG.sourceRadius}

                        fill="var(--arrow-color)"

                        stroke="var(--arrow-outline-color, #FFFFFF)"

                        strokeWidth={1.5}

                    />


                    {/* =============================
                        31. DESTINATION ARROWHEAD
                       ============================= */}

                    <polygon

                        className="warehouse-arrow-head"

                        points={arrowHeadPoints}

                        transform={arrowHeadTransform}

                        fill="var(--arrow-color)"

                        stroke="var(--arrow-outline-color, #FFFFFF)"

                        strokeWidth={0.8}

                        strokeLinejoin="round"

                    />

                </svg>

            </div>
        );
    }
);

AnimatedArrow.displayName = "AnimatedArrow";