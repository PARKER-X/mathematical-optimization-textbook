"use client";

import React, { useState } from "react";
import { Slider } from "@/components/kit/Controls";
import { BLUE, Dot, Inside, Key, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { gradientDescent, newton } from "@/lib/or/smooth";

/** f(x, y) = 0.5 x² + 5 y², which is ten times as curved along y as along x */
const f = ([x, y]: number[]) => 0.5 * x * x + 5 * y * y;
const gradient = ([x, y]: number[]) => [x, 10 * y];
const hessian = () => [[1, 0], [0, 10]];
const FROM = [4, 1.5];
const NEWTON = newton(gradient, hessian, FROM, 1).at(-1)!;

const START = { size: 0.16, steps: 6 };

export function NewtonVsGradient2D() {
  const [{ size, steps }, set] = useState(START);
  const path = gradientDescent(gradient, FROM, size, steps).map(([x, y]): Position => [x, y]);
  const last = path.at(-1)!;

  return (
    <Widget
      title="A narrow valley: gradient descent against Newton's method"
      about="Both look for the lowest point of f(x, y) = 0.5x² + 5y² from (4, 1.5). The rings join points of equal height."
      result={`After ${steps} ${steps === 1 ? "step" : "steps"}: f = ${f(last).toFixed(3)}`}
      onReset={() => set(START)}
      tries={[
        "Raise the step size to 0.19. The path swings from wall to wall, and each swing is only a tenth smaller than the last.",
        "Lower it to 0.04. The swings are gone, but the path crawls along the valley floor.",
        "Find the best step size for 15 steps. No choice gets there in one step, as Newton's method does here.",
      ]}
    >
      <Columns>
        <Plot x={[-4.6, 4.6]} y={[-1.9, 1.9]} names={["x", "y"]} height={250} label={`Rings of equal height, the path of gradient descent ending at (${last.map((value) => fixed(value, 2)).join(", ")}), and Newton's single step to (0, 0).`}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                {[0.8, 2.5, 5.5, 10, f(FROM)].map((level) => (
                  <ellipse
                    key={level}
                    cx={scale.x(0)}
                    cy={scale.y(0)}
                    rx={scale.x(Math.sqrt(2 * level)) - scale.x(0)}
                    ry={scale.y(0) - scale.y(Math.sqrt(level / 5))}
                    strokeOpacity={0.5}
                    strokeDasharray="3 3"
                    className="fill-none stroke-muted"
                  />
                ))}
              </Inside>
              <line x1={scale.x(FROM[0])} y1={scale.y(FROM[1])} x2={scale.x(NEWTON[0])} y2={scale.y(NEWTON[1])} strokeWidth={2} strokeDasharray="6 4" className={BLUE} />
              <polyline points={scale.points(path)} strokeWidth={2} className={`fill-none ${ORANGE}`} />
              {path.slice(1, -1).map(([x, y], i) => <circle key={i} cx={scale.x(x)} cy={scale.y(y)} r={3} strokeWidth={1.5} className={`fill-surface ${ORANGE}`} />)}
              <Key
                scale={scale}
                at={[-4.4, -1.35]}
                lines={[
                  { name: `gradient descent, ${steps} ${steps === 1 ? "step" : "steps"}`, className: ORANGE },
                  { name: "Newton's method, 1 step", className: `${BLUE} [stroke-dasharray:6_4]` },
                ]}
              />
              <Dot scale={scale} at={[NEWTON[0], NEWTON[1]]} open />
              <Dot scale={scale} at={[FROM[0], FROM[1]]} label="start" open />
              <Dot scale={scale} at={last} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Slider label="Step size η" value={size} shown={size.toFixed(2)} min={0.04} max={0.19} step={0.01} onChange={(value) => set({ size: value, steps })} />
          <Slider label="Steps of gradient descent" value={steps} min={1} max={15} onChange={(value) => set({ size, steps: value })} />
          <Facts
            items={[
              { label: "Gradient descent", value: `(${last.map((value) => fixed(value, 2)).join(", ")})` },
              { label: "Newton's method", value: `(${NEWTON.map((value) => fixed(value, 2)).join(", ")})`, note: "after 1 step" },
            ]}
          />
        </div>
      </Columns>
      <Remark>
        A step multiplies x by 1 − η = {fixed(1 - size, 2)} and y by 1 − 10η = {fixed(1 - 10 * size, 2)}. One step size has to serve both directions. Newton's method scales each direction by its own curvature, and on a quadratic function that is exact.
      </Remark>
    </Widget>
  );
}
