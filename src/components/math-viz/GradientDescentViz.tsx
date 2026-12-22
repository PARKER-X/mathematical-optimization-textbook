"use client";

import React, { useState } from "react";
import { Slider } from "@/components/kit/Controls";
import { Curve, Dot, Inside, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { gradientDescent } from "@/lib/or/smooth";

const BOTTOM = 0.5;
/** The slope changes by this much per unit of x */
const CURVATURE = 0.9;
const f = (x: number) => (CURVATURE / 2) * (x - BOTTOM) ** 2 + 0.6;
const slope = (x: number) => CURVATURE * (x - BOTTOM);

const START = { size: 0.45, from: -3.2, steps: 8 };

export function GradientDescentViz() {
  const [{ size, from, steps }, set] = useState(START);
  const change = (part: Partial<typeof START>) => set((old) => ({ ...old, ...part }));

  const path = gradientDescent(([x]) => [slope(x)], [from], size, steps).map(([x]): Position => [x, f(x)]);
  const [last] = path.at(-1)!;
  // Each step multiplies the distance to the bottom by this
  const factor = 1 - size * CURVATURE;

  return (
    <Widget
      title="How long should a step be?"
      about="Gradient descent on f(x) = 0.45(x − 0.5)² + 0.6. Each step moves against the slope: new x = x − η · f′(x). Change the step size η."
      result={factor < -1 ? "Moves away" : factor < 0 ? "Jumps across and settles" : "Walks down"}
      onReset={() => set(START)}
      tries={[
        "Set η to 1.10. One step takes you almost exactly to the bottom.",
        "Set η to 1.60. Every step lands on the other side, but closer each time.",
        "Set η to 2.30. Now every jump lands further away than the last one.",
      ]}
    >
      <Columns>
        <Plot x={[-4.5, 5.5]} y={[0, 12]} names={["x", "f(x)"]} label={`The curve f and ${steps} steps of gradient descent from x = ${fixed(from, 1)}. The last one is at x = ${fixed(last, 3)}.`}>
          {(scale) => (
            <>
              <Curve scale={scale} of={f} />
              <Inside scale={scale}>
                <polyline points={scale.points(path)} strokeWidth={1.75} className={`fill-none ${ORANGE}`} />
                {path.slice(1, -1).map(([x, y], i) => <circle key={i} cx={scale.x(x)} cy={scale.y(y)} r={3.5} strokeWidth={1.5} className={`fill-surface ${ORANGE}`} />)}
              </Inside>
              <Dot scale={scale} at={path[0]} label="start" open />
              {last > scale.xRange[0] && last < scale.xRange[1] && f(last) < scale.yRange[1] && <Dot scale={scale} at={[last, f(last)]} label={`step ${steps}`} below />}
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Slider label="Step size η" value={size} shown={size.toFixed(2)} min={0.05} max={2.4} step={0.05} onChange={(value) => change({ size: value })} />
          <Slider label="Start x₀" value={from} shown={fixed(from, 1)} min={-4} max={4.4} step={0.2} onChange={(value) => change({ from: value })} />
          <Slider label="Steps" value={steps} min={1} max={15} onChange={(value) => change({ steps: value })} />
          <Facts
            items={[
              { label: `x after ${steps} ${steps === 1 ? "step" : "steps"}`, value: Math.abs(last) < 1000 ? fixed(last, 3) : last.toExponential(1).replace("-", "−") },
              { label: "Bottom of the curve", value: BOTTOM.toFixed(3) },
            ]}
          />
        </div>
      </Columns>
      <Remark>
        Each step multiplies the distance to the bottom by 1 − {CURVATURE}η = {fixed(factor, 3)}.{" "}
        {factor < -1
          ? "That is beyond −1, so the distance grows. Steps longer than 2/0.9 ≈ 2.22 never settle."
          : factor < 0
            ? "It is negative, so every step crosses to the other side, but it is smaller than 1 in size, so the distance shrinks."
            : "It is between 0 and 1, so the point walks down on one side."}
      </Remark>
    </Widget>
  );
}
