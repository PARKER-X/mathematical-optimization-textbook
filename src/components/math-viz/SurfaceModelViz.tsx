"use client";

import React, { useMemo, useState } from "react";
import { Choice, Slider } from "@/components/kit/Controls";
import { Arrow, BLUE, Curve, DASHED_INK, Dot, Inside, Key, ORANGE, Plot, type Position, type Range } from "@/components/kit/Plot";
import { Facts, Remark, Widget } from "@/components/kit/Widget";
import { contour } from "@/lib/or/contour";

interface Surface {
  name: string;
  of: (x: number, y: number) => number;
  slopes: (x: number, y: number) => Position;
  /** The second derivatives: twice by x, by both, twice by y */
  bends: (x: number, y: number) => [number, number, number];
  x: Range;
  y: Range;
  start: Position;
  levels: number[];
  heights: Range;
}

const SURFACES: Record<"tank" | "bowl" | "saddle", Surface> = {
  tank: {
    name: "Steel for the tank",
    of: (x, y) => x * y + 64 / x + 64 / y,
    slopes: (x, y) => [y - 64 / x ** 2, x - 64 / y ** 2],
    bends: (x, y) => [128 / x ** 3, 1, 128 / y ** 3],
    x: [1, 9], y: [1, 9], start: [3, 6], levels: [49, 51, 54, 58, 64, 72, 82], heights: [40, 80],
  },
  bowl: {
    name: "A bowl",
    of: (x, y) => x * x + 3 * y * y - 6 * x + 12 * y + 25,
    slopes: (x, y) => [2 * x - 6, 6 * y + 12],
    bends: () => [2, 0, 6],
    x: [-1, 7], y: [-6, 2], start: [1, 0], levels: [5, 8, 13, 20, 30, 42, 56], heights: [0, 50],
  },
  saddle: {
    name: "A saddle",
    of: (x, y) => x * x - y * y,
    slopes: (x, y) => [2 * x, -2 * y],
    bends: () => [2, 0, -2],
    x: [-4, 4], y: [-4, 4], start: [0, 0], levels: [-9, -4, -1, 1, 4, 9], heights: [-12, 12],
  },
};
const show = (value: number) => String(Number(value.toFixed(2)) + 0).replace("-", "−");

/** A map of a surface with a point on it, and the cut through the surface in the direction that the reader chooses. */
export function SurfaceModelViz() {
  const [kind, setKind] = useState<keyof typeof SURFACES>("tank");
  const surface = SURFACES[kind];
  const [[x, y], setPlace] = useState<Position>(SURFACES.tank.start);
  const [angle, setAngle] = useState(0);
  const pick = (next: keyof typeof SURFACES) => { setKind(next); setPlace(SURFACES[next].start); setAngle(0); };

  const lines = useMemo(() => surface.levels.map((level) => contour(surface.of, level, surface.x, surface.y)), [surface]);
  const value = surface.of(x, y);
  const [gx, gy] = surface.slopes(x, y);
  const [hxx, hxy, hyy] = surface.bends(x, y);
  const [dx, dy] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  const slope = gx * dx + gy * dy;
  const bend = hxx * dx * dx + 2 * hxy * dx * dy + hyy * dy * dy;
  const size = Math.hypot(gx, gy);
  const flat = size < 0.05;
  const line = contour(surface.of, value, surface.x, surface.y);
  const inside = (t: number) => {
    const [px, py] = [x + t * dx, y + t * dy];
    return px >= surface.x[0] && px <= surface.x[1] && py >= surface.y[0] && py <= surface.y[1];
  };
  const cut = Array.from({ length: 121 }, (_, i) => -3 + i / 20).filter(inside).map((t): Position => [t, surface.of(x + t * dx, y + t * dy)]);
  const uphill = Math.round(((Math.atan2(gy, gx) * 180) / Math.PI + 360) % 360);

  return (
    <Widget
      title="A map and a cut"
      about="Left: the surface from above, with lines of equal value. Right: what you would see if you cut along the dashed line."
      result={`f = ${show(value)}`}
      onReset={() => pick("tank")}
      tries={[
        "Turn the direction until the slope is as large as possible. It then points the same way as the blue arrow, the gradient.",
        "Turn on by 90 degrees. The slope is 0, and the dashed line touches the line of equal value.",
        "Tank: move to x = 4 and y = 4. The gradient disappears, and the cut bends upward in every direction.",
        "Saddle: at the start the slope is 0 in every direction. Turn, and see the bend change its sign.",
      ]}
    >
      <Choice label="Surface" value={kind} options={{ tank: SURFACES.tank.name, bowl: SURFACES.bowl.name, saddle: SURFACES.saddle.name }} onChange={pick} />
      <div className="grid items-start gap-4 md:grid-cols-2 print:grid-cols-2">
        <Plot x={surface.x} y={surface.y} names={["x", "y"]} label={`A map of the surface. The point is at (${show(x)}, ${show(y)}).`} height={430}>
          {(scale) => (
            <Inside scale={scale}>
              {lines.map((pieces, i) => <path key={i} d={draw(pieces, scale.x, scale.y)} className="fill-none stroke-muted" strokeWidth={1} />)}
              <path d={draw(line, scale.x, scale.y)} className="fill-none stroke-ink" strokeWidth={2} />
              <polyline points={scale.points([[x - 12 * dx, y - 12 * dy], [x + 12 * dx, y + 12 * dy]])} className={`fill-none ${DASHED_INK}`} />
              {!flat && <Arrow scale={scale} from={[x, y]} to={[x + (gx / size) * Math.min(1.6, 0.4 + size / 8), y + (gy / size) * Math.min(1.6, 0.4 + size / 8)]} />}
              <Dot scale={scale} at={[x, y]} />
            </Inside>
          )}
        </Plot>
        <Plot x={[-3, 3]} y={surface.heights} names={["steps in this direction", "f"]} label={`The cut in the direction of ${angle} degrees, with the line and the parabola that fit at the point.`} height={430}>
          {(scale) => (
            <>
              <Curve scale={scale} of={(t) => value + slope * t} className={DASHED_INK} />
              <Curve scale={scale} of={(t) => value + slope * t + (bend / 2) * t * t} className={ORANGE} />
              <Inside scale={scale}><polyline points={scale.points(cut)} strokeWidth={2.5} className={`fill-none ${BLUE}`} /></Inside>
              {value > surface.heights[0] && value < surface.heights[1] && <Dot scale={scale} at={[0, value]} />}
              <Key scale={scale} at={[-2.8, surface.heights[1] - (surface.heights[1] - surface.heights[0]) * 0.04]} lines={[{ name: "the surface", className: BLUE }, { name: "tangent", className: DASHED_INK }, { name: "with the bend", className: ORANGE }]} />
            </>
          )}
        </Plot>
      </div>
      <div className="grid gap-3 sm:grid-cols-3 print:hidden">
        <Slider label="x" value={x} shown={show(x)} min={surface.x[0]} max={surface.x[1]} step={0.25} onChange={(n) => setPlace([n, y])} />
        <Slider label="y" value={y} shown={show(y)} min={surface.y[0]} max={surface.y[1]} step={0.25} onChange={(n) => setPlace([x, n])} />
        <Slider label="Direction" value={angle} shown={`${angle}°`} min={0} max={359} onChange={setAngle} />
      </div>
      <Facts
        items={[
          { label: "Gradient", value: `(${show(gx)}, ${show(gy)})`, note: flat ? "nothing to climb" : `points to ${uphill}°` },
          { label: "Slope in this direction", value: show(slope) },
          { label: "Bend in this direction", value: show(bend) },
          { label: "Second derivatives", value: <>{`[ ${show(hxx)}  ${show(hxy)} ]`}<br />{`[ ${show(hxy)}  ${show(hyy)} ]`}</> },
        ]}
      />
      <Remark>
        {flat
          ? hxx * hyy - hxy * hxy > 0
            ? "The gradient is zero, and the surface bends upward in every direction. This is a lowest point."
            : "The gradient is zero, but the surface bends upward in one direction and downward in another. This is a saddle and not a lowest point."
          : Math.abs(slope) < size * 0.04
            ? "You walk along a line of equal value. For a moment, nothing changes."
            : `One small step in this direction changes the value by about ${show(slope)} times the length of the step.`}
      </Remark>
    </Widget>
  );
}

const draw = (pieces: [Position, Position][], x: (n: number) => number, y: (n: number) => number) =>
  pieces.map(([a, b]) => `M${x(a[0]).toFixed(1)} ${y(a[1]).toFixed(1)}L${x(b[0]).toFixed(1)} ${y(b[1]).toFixed(1)}`).join("");
