import React from "react";
import clsx from "clsx";

/**
 * The two colours of the pictures. Colour-blind readers can tell them apart in both themes, which was checked.
 * A third thing gets the text colour or a dash instead, and everything important has a label as well.
 */
export const BLUE = "stroke-[#257de0] dark:stroke-[#338ced]";
export const BLUE_AREA = "fill-[#257de0]/15 dark:fill-[#338ced]/20";
export const BLUE_FILL = "fill-[#257de0] dark:fill-[#338ced]";
export const ORANGE = "stroke-[#f47230] dark:stroke-[#e76624]";
export const ORANGE_FILL = "fill-[#f47230] dark:fill-[#e76624]";
export const DASHED_INK = "stroke-ink [stroke-dasharray:6_4]";
/** Text on top of lines stays readable */
export const HALO = "stroke-surface [paint-order:stroke] [stroke-width:3px]";

const WIDTH = 420;
const LEFT = 34;
const RIGHT = 12;
const TOP = 22;
const BOTTOM = 34;

export type Range = [from: number, to: number];
export type Position = [x: number, y: number];

export interface PlotScale {
  x: (value: number) => number;
  y: (value: number) => number;
  /** "x,y x,y" for a line or polygon */
  points: (positions: Position[]) => string;
  xRange: Range;
  yRange: Range;
}

interface PlotProps {
  x: Range;
  y: Range;
  /** Names of the axes */
  names: [x: string, y: string];
  /** What the picture shows, for readers who cannot see it */
  label: string;
  height?: number;
  children: (scale: PlotScale) => React.ReactNode;
}

/** A picture with two axes. */
export function Plot({ x: xRange, y: yRange, names, label, height = 280, children }: PlotProps) {
  const across = (value: number) => LEFT + ((value - xRange[0]) / (xRange[1] - xRange[0])) * (WIDTH - LEFT - RIGHT);
  const up = (value: number) => height - BOTTOM - ((value - yRange[0]) / (yRange[1] - yRange[0])) * (height - BOTTOM - TOP);
  const [left, right, bottom, top] = [across(xRange[0]), across(xRange[1]), up(yRange[0]), up(yRange[1])];

  return (
    <svg viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={label} className="mx-auto w-full max-w-[440px] select-none">
      {ticks(xRange).map((value) => (
        <g key={`x${value}`}>
          <line x1={across(value)} x2={across(value)} y1={bottom} y2={top} className="stroke-hairline" />
          <text x={across(value)} y={bottom + 14} textAnchor="middle" className="fill-muted font-mono text-[10px]">{signed(value)}</text>
        </g>
      ))}
      {ticks(yRange).map((value) => (
        <g key={`y${value}`}>
          <line x1={left} x2={right} y1={up(value)} y2={up(value)} className="stroke-hairline" />
          {(value !== yRange[0] || ticks(xRange)[0] !== xRange[0]) && <text x={left - 6} y={up(value) + 3} textAnchor="end" className="fill-muted font-mono text-[10px]">{signed(value)}</text>}
        </g>
      ))}
      <text x={right} y={bottom + 28} textAnchor="end" className="fill-ink text-[11px] font-semibold">{names[0]}</text>
      <text x={left - 6} y={top - 8} className="fill-ink text-[11px] font-semibold">{names[1]}</text>
      {children({
        x: across,
        y: up,
        points: (positions) => positions.map(([x, y]) => `${across(x).toFixed(1)},${up(y).toFixed(1)}`).join(" "),
        xRange,
        yRange,
      })}
    </svg>
  );
}

/** Hides whatever lies outside the axes. */
export function Inside({ scale, children }: { scale: PlotScale; children: React.ReactNode }) {
  const [left, right] = scale.xRange.map(scale.x);
  const [bottom, top] = scale.yRange.map(scale.y);
  const [width, height] = [right - left, bottom - top];
  // An inner svg cuts off what does not fit. A clipPath would need an id, see widgets.tsx.
  return (
    <svg x={left} y={top} width={width} height={height} viewBox={`${left} ${top} ${width} ${height}`}>
      {children}
    </svg>
  );
}

/** The graph of a function, cut off at the axes. */
export function Curve({ scale, of, className = BLUE }: { scale: PlotScale; of: (x: number) => number; className?: string }) {
  const [from, to] = scale.xRange;
  const positions = Array.from({ length: 121 }, (_, i): Position => {
    const x = from + (i / 120) * (to - from);
    return [x, of(x)];
  });
  return (
    <Inside scale={scale}>
      <polyline points={scale.points(positions)} strokeWidth={2} className={clsx("fill-none", className)} />
    </Inside>
  );
}

interface DotProps {
  scale: PlotScale;
  at: Position;
  label?: string;
  /** Hollow, for something that is only there to compare with */
  open?: boolean;
  below?: boolean;
}

/** A dot, with its label on the side where there is room. */
export function Dot({ scale, at: [x, y], label, open = false, below = false }: DotProps) {
  const [from, to] = scale.xRange;
  const left = x > from + (to - from) * 0.6;
  return (
    <g>
      <circle cx={scale.x(x)} cy={scale.y(y)} r={open ? 5 : 6} strokeWidth={2} className={open ? "fill-surface stroke-ink" : clsx(ORANGE_FILL, "stroke-surface")} />
      {label && (
        <text x={scale.x(x) + (left ? -10 : 10)} y={scale.y(y) + (below ? 16 : -9)} textAnchor={left ? "end" : "start"} className={clsx("fill-ink font-mono text-[11px] font-semibold", HALO)}>
          {label}
        </text>
      )}
    </g>
  );
}

/** An arrow from one point to another. The class gives the stroke colour. */
export function Arrow({ scale, from: start, to, className = BLUE, dashed = false }: { scale: PlotScale; from: Position; to: Position; className?: string; dashed?: boolean }) {
  const [x1, y1, x2, y2] = [scale.x(start[0]), scale.y(start[1]), scale.x(to[0]), scale.y(to[1])];
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 1) return null;
  const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
  const head = Math.min(9, length);
  const side = (turn: number) => `${(x2 - head * ux + turn * uy * head * 0.45).toFixed(1)},${(y2 - head * uy - turn * ux * head * 0.45).toFixed(1)}`;
  return (
    <g className={clsx("fill-none", className)} strokeWidth={2.5} strokeLinejoin="round">
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeDasharray={dashed ? "5 4" : undefined} />
      <polyline points={`${side(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${side(-1)}`} />
    </g>
  );
}

/** Words inside a picture. */
export function Note({ scale, at: [x, y], anchor = "start", children }: { scale: PlotScale; at: Position; anchor?: "start" | "middle" | "end"; children: React.ReactNode }) {
  return (
    <text x={scale.x(x)} y={scale.y(y)} textAnchor={anchor} className={clsx("fill-ink text-[10px]", HALO)}>
      {children}
    </text>
  );
}

/** Says which line is which when there is no room beside the lines. The position is that of the first one. */
export function Key({ scale, at: [x, y], lines }: { scale: PlotScale; at: Position; lines: { name: string; className: string }[] }) {
  return (
    <>
      {lines.map(({ name, className }, i) => (
        <g key={name} transform={`translate(${scale.x(x)} ${scale.y(y) + 14 * i})`}>
          <line x2={18} strokeWidth={2} className={className} />
          <text x={24} y={3.5} className={clsx("fill-ink text-[10px]", HALO)}>{name}</text>
        </g>
      ))}
    </>
  );
}

/** Round numbers for an axis, about six of them. */
function ticks([from, to]: Range): number[] {
  const rough = (to - from) / 6;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].find((size) => size * power >= rough)! * power;
  const first = Math.ceil(from / step);
  return Array.from({ length: Math.floor(to / step) - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(3)));
}

function signed(value: number) {
  return String(value).replace("-", "−");
}
