import React from "react";
import clsx from "clsx";
import { Fraction, ONE } from "@/lib/or/fraction";
import { showName } from "@/lib/or/notation";
import { corners, type Point, regionInside } from "@/lib/or/plane";
import { type LinearProgram, simplex } from "@/lib/or/simplex";

/** Region blue, path and plan orange. The objective line is dashed in the text colour, so nothing rests on colour alone. */
const REGION = "fill-[#257de0]/15 dark:fill-[#338ced]/20";
const EDGE = "fill-none stroke-[#257de0] dark:stroke-[#338ced]";
export const PATH = "stroke-[#f47230] dark:stroke-[#e76624]";
export const PLAN = "fill-[#f47230] dark:fill-[#e76624]";
export const OBJECTIVE = "stroke-ink [stroke-dasharray:6_4]";
/** Text on top of lines stays readable */
export const HALO = "stroke-surface [paint-order:stroke] [stroke-width:3px]";

const WIDTH = 420;
const HEIGHT = 320;
const PAD = 34;
const TOP = 22;

export interface Scale {
  x: (value: number) => number;
  y: (value: number) => number;
  /** "x,y x,y" for a polygon or line */
  path: (points: Point[]) => string;
  /** The part of the line coefficients · x = rhs that is in view */
  line: (coefficients: Fraction[], rhs: Fraction) => Point[];
  width: number;
  height: number;
}

/** The feasible region of a problem with two variables. `lines` names the edge of each constraint. */
export function LpPicture({
  problem,
  label,
  lines = [],
  faint = false,
  children,
}: {
  problem: LinearProgram;
  label: string;
  lines?: (string | null)[];
  faint?: boolean;
  children?: (scale: Scale) => React.ReactNode;
}) {
  const [width, height] = viewOf(problem);
  const box = [Fraction.of(width), Fraction.of(height)] as const;
  const scale: Scale = {
    x: (value) => PAD + (value / width) * (WIDTH - PAD - 12),
    y: (value) => HEIGHT - PAD - (value / height) * (HEIGHT - PAD - TOP),
    path: (points) => points.map(([x, y]) => `${scale.x(x.toNumber()).toFixed(1)},${scale.y(y.toNumber()).toFixed(1)}`).join(" "),
    line: (coefficients, rhs) => regionInside({ ...problem, constraints: [{ coefficients, relation: "=", rhs }] }, ...box),
    width,
    height,
  };
  const region = regionInside(problem, ...box);

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label} className="mx-auto w-full max-w-[440px] select-none">
      {ticks(width).map((v) => (
        <g key={`x${v}`}>
          <line x1={scale.x(v)} x2={scale.x(v)} y1={scale.y(0)} y2={scale.y(height)} className="stroke-hairline" />
          <text x={scale.x(v)} y={scale.y(0) + 14} textAnchor="middle" className="fill-muted font-mono text-[10px]">{v}</text>
        </g>
      ))}
      {ticks(height).map((v) => (
        <g key={`y${v}`}>
          <line x1={scale.x(0)} x2={scale.x(width)} y1={scale.y(v)} y2={scale.y(v)} className="stroke-hairline" />
          {v > 0 && <text x={scale.x(0) - 6} y={scale.y(v) + 3} textAnchor="end" className="fill-muted font-mono text-[10px]">{v}</text>}
        </g>
      ))}
      <text x={scale.x(width)} y={scale.y(0) + 28} textAnchor="end" className="fill-ink text-[11px] font-semibold">{showName(problem.names[0])}</text>
      <text x={scale.x(0)} y={scale.y(height) - 8} textAnchor="middle" className="fill-ink text-[11px] font-semibold">{showName(problem.names[1])}</text>

      <Region scale={scale} points={region} faint={faint} />

      {problem.constraints.map(({ coefficients, rhs }, i) => (
        <polyline key={i} points={scale.path(scale.line(coefficients, rhs))} strokeWidth={1.25} className="fill-none stroke-muted" />
      ))}
      {children?.(scale)}
      {problem.constraints.map(({ coefficients, rhs }, i) => {
        const [a, b] = scale.line(coefficients, rhs).map((point) => point.map((value) => value.toNumber()));
        if (!lines[i] || !a || !b) return null;
        // A sixth of the way down from the upper end, where lines from the axes are far apart
        const [top, end] = a[1] >= b[1] ? [a, b] : [b, a];
        const at = [0, 1].map((axis) => top[axis] + (end[axis] - top[axis]) / 6);
        return (
          <text key={i} x={scale.x(at[0]) + 5} y={scale.y(at[1]) - 4} className={clsx("fill-ink text-[10px]", HALO)}>
            {lines[i]}
          </text>
        );
      })}
    </svg>
  );
}

/** A filled region with its real edges. Where the region goes on past the picture it has no edge. */
export function Region({ scale, points, faint = false }: { scale: Scale; points: Point[]; faint?: boolean }) {
  const cutOff = (a: Point, b: Point) =>
    points.length > 2 && ((a[0].equals(scale.width) && b[0].equals(scale.width)) || (a[1].equals(scale.height) && b[1].equals(scale.height)));
  return (
    <g className={clsx(faint && "opacity-50")}>
      <polygon points={scale.path(points)} className={REGION} />
      {points.map((point, i) => {
        const next = points[(i + 1) % points.length];
        if (cutOff(point, next)) return null;
        return <polyline key={i} points={scale.path([point, next])} strokeWidth={points.length > 2 ? (faint ? 1.5 : 2) : 6} strokeLinecap="round" className={EDGE} />;
      })}
    </g>
  );
}

/** A dot with a label beside it, inside the picture. */
export function PlanDot({ scale, at, label }: { scale: Scale; at: Point; label: string }) {
  const [x, y] = at.map((value) => value.toNumber());
  const left = x > scale.width * 0.6;
  return (
    <g>
      <circle cx={scale.x(x)} cy={scale.y(y)} r={6} strokeWidth={2} className={clsx(PLAN, "stroke-surface")} />
      <text x={scale.x(x) + (left ? -10 : 10)} y={scale.y(y) - 9} textAnchor={left ? "end" : "start"} className={clsx("fill-ink font-mono text-[11px] font-semibold", HALO)}>
        {label}
      </text>
    </g>
  );
}

/** How far each axis goes: past every corner, and past where the constraints meet the axes if the region is open or empty. */
function viewOf(problem: LinearProgram): [number, number] {
  const points = corners(problem).map((point) => point.map((value) => value.toNumber()));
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
  return furthest.map((value) => round((value > largest / 2.5 ? largest : value || largest) * 1.12)) as [number, number];
}

function round(value: number) {
  return Number(value.toPrecision(3));
}

function ticks(end: number): number[] {
  const rough = end / 6;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].find((size) => size * power >= rough)! * power;
  return Array.from({ length: Math.floor(end / step) + 1 }, (_, i) => round(i * step));
}
