import React from "react";
import clsx from "clsx";
import { Fraction, ONE } from "@/lib/or/fraction";
import { showName } from "@/lib/or/notation";
import { corners, type Point, regionInside } from "@/lib/or/plane";
import { isFeasible, type LinearProgram, simplex } from "@/lib/or/simplex";
import { BLUE, BLUE_AREA, Dot, HALO, Plot, type PlotScale, type Position } from "./Plot";

export interface Scale extends PlotScale {
  /** "x,y x,y" for a polygon or line */
  path: (points: Point[]) => string;
  /** The part of the line coefficients · x = rhs that is in view */
  line: (coefficients: Fraction[], rhs: Fraction) => Point[];
  width: number;
  height: number;
}

interface LpPictureProps {
  problem: LinearProgram;
  label: string;
  /** Names the edge of each constraint */
  lines?: (string | null)[];
  /** How far the axes go. Worked out from the problem if it is not given. */
  view?: Position;
  /** Names of the axes, if they should say more than the variables do */
  axes?: [string, string];
  faint?: boolean;
  children?: (scale: Scale) => React.ReactNode;
}

/** The feasible region of a problem with two variables. */
export function LpPicture({ problem, label, lines = [], view = viewOf(problem), axes, faint = false, children }: LpPictureProps) {
  const [width, height] = view;
  const box = [Fraction.of(width), Fraction.of(height)] as const;
  const names = axes ?? [showName(problem.names[0]), showName(problem.names[1])] as [string, string];

  return (
    <Plot x={[0, width]} y={[0, height]} names={names} label={label} height={320}>
      {(plot) => {
        const scale: Scale = {
          ...plot,
          path: (points) => plot.points(points.map(position)),
          line: (coefficients, rhs) => regionInside({ ...problem, constraints: [{ coefficients, relation: "=", rhs }] }, ...box),
          width,
          height,
        };
        const inside = corners(problem);
        return (
          <>
            <Region scale={scale} points={regionInside(problem, ...box)} faint={faint} />
            {problem.constraints.map(({ coefficients, rhs }, i) => (
              <polyline key={i} points={scale.path(scale.line(coefficients, rhs))} strokeWidth={1.25} className="fill-none stroke-muted" />
            ))}
            {children?.(scale)}
            {problem.constraints.map(({ coefficients, rhs }, i) => {
              const [a, b] = scale.line(coefficients, rhs);
              if (!lines[i] || !a || !b) return null;
              // Near one end, where lines are far apart. Best is the end that is no edge of the region, because plans have labels too.
              const near = (one: Point, other: Point) => one.map((value, axis) => value.plus(other[axis].minus(value).over(6)));
              const ends = a[1].compare(b[1]) >= 0 ? [near(a, b), near(b, a)] : [near(b, a), near(a, b)];
              // A label that would cover a corner of the region, where the plan often is, goes to the other end
              const covers = (point: Point) => inside.some((corner) => {
                const [across, down] = [scale.x(corner[0].toNumber()) - scale.x(point[0].toNumber()), scale.y(corner[1].toNumber()) - scale.y(point[1].toNumber())];
                return across > -30 && across < 60 && Math.abs(down) < 22;
              });
              const free = ends.filter((point) => !covers(point));
              const [x, y] = position(free.find((point) => !isFeasible(problem, point)) ?? free[0] ?? ends[0]);
              // A letter is about 5.7 units wide. The label must end inside the picture.
              const end = scale.x(width) + 10 - 5.7 * lines[i]!.length;
              return (
                <text key={i} x={Math.min(scale.x(x) + 5, end)} y={scale.y(y) - 4} className={clsx("fill-ink text-[10px]", HALO)}>
                  {lines[i]}
                </text>
              );
            })}
          </>
        );
      }}
    </Plot>
  );
}

/** A filled region with its real edges. Where the region goes on past the picture it has no edge. */
export function Region({ scale, points, faint = false }: { scale: Scale; points: Point[]; faint?: boolean }) {
  const cutOff = (a: Point, b: Point) =>
    points.length > 2 && ((a[0].equals(scale.width) && b[0].equals(scale.width)) || (a[1].equals(scale.height) && b[1].equals(scale.height)));
  return (
    <g className={clsx(faint && "opacity-50")}>
      <polygon points={scale.path(points)} className={BLUE_AREA} />
      {points.map((point, i) => {
        const next = points[(i + 1) % points.length];
        if (cutOff(point, next)) return null;
        return <polyline key={i} points={scale.path([point, next])} strokeWidth={points.length > 2 ? (faint ? 1.5 : 2) : 6} strokeLinecap="round" className={clsx("fill-none", BLUE)} />;
      })}
    </g>
  );
}

export function PlanDot({ scale, at, label }: { scale: Scale; at: Point; label: string }) {
  return <Dot scale={scale} at={position(at)} label={label} />;
}

function position(point: Point): Position {
  return [point[0].toNumber(), point[1].toNumber()];
}

/** How far each axis goes: past every corner, and past where the constraints meet the axes if the region is open or empty. */
export function viewOf(problem: LinearProgram, room = 1.12): Position {
  const points = corners(problem).map(position);
  const closed = simplex({ ...problem, goal: "max", objective: [ONE, ONE] }).status === "optimal";
  const furthest = [0, 1].map((axis) =>
    Math.max(
      ...points.map((point) => point[axis] * (closed ? 1 : 1.25)),
      ...(closed ? [] : problem.constraints.map(({ coefficients, rhs }) => (coefficients[axis].sign ? rhs.over(coefficients[axis]).toNumber() : 0))),
      0
    )
  );
  const largest = Math.max(...furthest) || 1;
  // Close to square axes are drawn square, so that slopes look right
  return furthest.map((value) => Number(((value > largest / 2.5 ? largest : value || largest) * room).toPrecision(3))) as Position;
}
