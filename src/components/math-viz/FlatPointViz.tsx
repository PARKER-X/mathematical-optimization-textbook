"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Slider } from "@/components/kit/Controls";
import { BLUE, DASHED_INK, Dot, Inside, Key, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { contour } from "@/lib/or/contour";

const START = { a: 2, b: 0.5, c: 1 };
const SIZE = 3;
const PRESETS = [
  { label: "Bowl", a: 2, b: 0.5, c: 1 },
  { label: "Hill", a: -2, b: 0, c: -1 },
  { label: "Pass", a: 1, b: 2, c: 1 },
  { label: "Valley", a: 1, b: 1, c: 1 },
];

/** The reader shapes a surface with a flat place in the middle and sees what kind of place it is. */
export function FlatPointViz() {
  const [{ a, b, c }, set] = useState(START);
  const f = (x: number, y: number) => 0.5 * a * x * x + b * x * y + 0.5 * c * y * y;
  // The two bends are the eigenvalues of [[a, b], [b, c]], and the directions are its eigenvectors
  const [middle, away] = [(a + c) / 2, Math.hypot((a - c) / 2, b)];
  const [least, most] = [middle - away, middle + away];
  const angle = 0.5 * Math.atan2(2 * b, a - c);
  const along = (turn: number): Position => [Math.cos(angle + turn), Math.sin(angle + turn)];
  const [mostWay, leastWay] = [along(0), along(Math.PI / 2)];
  const zero = (value: number) => Math.abs(value) < 1e-9;
  const kind = zero(least) && zero(most) ? "flat everywhere"
    : least > 1e-9 ? "lowest point" : most < -1e-9 ? "highest point"
    : zero(least) || zero(most) ? "cannot tell" : "saddle";
  const levels = [0.25, 1, 2.25, 4, 6.25, 9];
  const show = (value: number) => (zero(value) ? "0" : value.toFixed(2).replace("-", "−"));
  const change = (part: Partial<typeof START>) => set({ a, b, c, ...part });

  return (
    <Widget
      title="What kind of flat place is it?"
      about="The slope is zero in the middle. The three sliders bend the surface f = ½ax² + bxy + ½cy² around it."
      result={kind}
      onReset={() => set(START)}
      tries={[
        "Start with the bowl and raise b slowly. Both x and y still bend up, but at some point a way down appears between them.",
        "Set a = 1, b = 1 and c = 1. One direction is flat, and terms that are not in this formula decide.",
        "Try to make a saddle with b = 0.",
      ]}
    >
      <Columns>
        <Plot x={[-SIZE, SIZE]} y={[-SIZE, SIZE]} names={["x", "y"]} height={400} label={`Lines of equal height around a flat place. It is of this kind: ${kind}. The bends are ${show(least)} and ${show(most)}.`}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                {levels.flatMap((level) => [level, -level]).map((level) => contour(f, level, [-SIZE, SIZE], [-SIZE, SIZE]).map((piece, k) => (
                  <polyline key={`${level} ${k}`} points={scale.points(piece)} strokeWidth={1.5} className={clsx("fill-none", level > 0 ? BLUE : ORANGE)} />
                )))}
                {[mostWay, leastWay].map(([x, y], i) => (
                  <line key={i} x1={scale.x(-3 * SIZE * x)} y1={scale.y(-3 * SIZE * y)} x2={scale.x(3 * SIZE * x)} y2={scale.y(3 * SIZE * y)} strokeWidth={1.5} className={DASHED_INK} />
                ))}
              </Inside>
              <Dot scale={scale} at={[0, 0]} />
              <Key scale={scale} at={[-2.8, 2.7]} lines={[{ name: "higher than the middle", className: BLUE }, { name: "lower than the middle", className: ORANGE }]} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map(({ label, ...values }) => <button key={label} type="button" className={button} onClick={() => set(values)}>{label}</button>)}
          </div>
          <Slider label="a, the bend along x" value={a} shown={show(a)} min={-3} max={3} step={0.25} onChange={(value) => change({ a: value })} />
          <Slider label="b, the twist" value={b} shown={show(b)} min={-3} max={3} step={0.25} onChange={(value) => change({ b: value })} />
          <Slider label="c, the bend along y" value={c} shown={show(c)} min={-3} max={3} step={0.25} onChange={(value) => change({ c: value })} />
        </div>
      </Columns>
      <Facts items={[
        { label: "Smallest bend", value: show(least), note: "one dashed direction" },
        { label: "Largest bend", value: show(most), note: "the other dashed direction" },
        { label: "Determinant ac − b²", value: show(a * c - b * b) },
      ]} />
      <Remark>
        {kind === "lowest point" ? "Even in the direction with the smallest bend the surface goes up. So it goes up in every direction."
          : kind === "highest point" ? "Even in the direction with the largest bend the surface goes down. So it goes down in every direction."
          : kind === "saddle" ? "One dashed line goes up and the other one down, like a pass between two mountains. Whoever stands here can still go lower."
          : kind === "cannot tell" ? "Along one dashed line the surface is level. A term of higher order, however small, decides whether it goes up or down there."
          : "Nothing bends at all."}
      </Remark>
    </Widget>
  );
}
