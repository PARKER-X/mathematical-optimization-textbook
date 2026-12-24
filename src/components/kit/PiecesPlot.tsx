import React from "react";
import clsx from "clsx";
import { BLUE, Dot, HALO, Plot, type Position } from "./Plot";

interface PiecesPlotProps {
  /** The ends and corners of the curve, from left to right */
  points: Position[];
  /** What is written beside each piece, or null if the piece is too short */
  names: (string | null)[];
  axes: [x: string, y: string];
  at: Position;
  atLabel: string;
  label: string;
  /** How far the horizontal axis goes. The curve can end earlier. */
  x: [from: number, to: number];
}

/** A curve made of straight pieces, with a name on each piece, its corners, and a dot for the present value. */
export function PiecesPlot({ points, names, axes, at, atLabel, label, x }: PiecesPlotProps) {
  const heights = points.map(([, y]) => y);
  const [low, high] = [Math.min(0, ...heights), Math.max(0, ...heights)];
  const room = (high - low || 1) * 0.14;

  return (
    <Plot x={x} y={[low < 0 ? low - room : 0, high + room]} names={axes} height={320} label={label}>
      {(scale) => {
        const [left, right] = x.map(scale.x);
        const rises = points[points.length - 1][1] >= points[0][1];
        const toLeft = (place: number) => (rises ? place - left > 45 : right - place < 45);
        return (
          <>
            <polyline points={scale.points(points)} strokeWidth={2} className={clsx("fill-none", BLUE)} />
            {points.slice(1).map(([toX, toY], i) => {
              const [fromX, fromY] = points[i];
              const [x1, y1, x2, y2] = [scale.x(fromX), scale.y(fromY), scale.x(toX), scale.y(toY)];
              // Names go below the curve on the right, where there is no curve and no value of the dot
              if (!names[i] || x2 - x1 < (right - left) * 0.08) return null;
              const steep = Math.abs(y2 - y1) > (x2 - x1) * 0.5;
              const falls = y2 > y1;
              const wide = names[i]!.length * 5;
              const wanted = (x1 + x2) / 2 + (steep ? (falls ? -8 : 8) : 0);
              return (
                <text key={i} x={steep ? (falls ? Math.max(wanted, left + wide) : Math.min(wanted, right - wide)) : wanted} y={(y1 + y2) / 2 + (steep ? 12 : 18)} textAnchor={steep ? (falls ? "end" : "start") : "middle"} className={clsx("fill-ink text-[10px]", HALO)}>
                  {names[i]}
                </text>
              );
            })}
            {points.slice(1, -1).map(([cx, cy], i) => <circle key={i} cx={scale.x(cx)} cy={scale.y(cy)} r={3.5} strokeWidth={1.5} className={clsx("fill-surface", BLUE)} />)}
            <Dot scale={scale} at={at} />
            {/* Above the curve, on the side where it goes down */}
            <text
              x={scale.x(at[0]) + (toLeft(scale.x(at[0])) ? -8 : 8)}
              y={scale.y(at[1]) + (rises && !toLeft(scale.x(at[0])) ? 16 : -9)}
              textAnchor={toLeft(scale.x(at[0])) ? "end" : "start"}
              className={clsx("fill-ink font-mono text-[11px] font-semibold", HALO)}
            >
              {atLabel}
            </text>
          </>
        );
      }}
    </Plot>
  );
}

/** The pieces as a table, with the present one marked. */
export function PiecesTable({ head, rows }: { head: string[]; rows: { cells: string[]; now: boolean }[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs text-ink">
        <thead>
          <tr>{head.map((one) => <th key={one} scope="col" className="border-b border-hairline px-2 py-1 font-semibold">{one}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(({ cells, now }, i) => (
            <tr key={i} aria-current={now || undefined} className={clsx(now && "bg-[var(--bg-subtle)] font-semibold")}>
              {cells.map((cell, k) => <td key={k} className="whitespace-nowrap border-b border-hairline px-2 py-1 font-mono">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
