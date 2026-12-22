"use client";

import React, { useMemo, useState } from "react";
import { gradientDescent } from "@/lib/or/smooth";

// Clean convex quadratic with gentle asymmetry: f(x) = 0.45*(x - 0.5)^2 + 0.6
function fQuad(x: number): number {
  return 0.45 * (x - 0.5) * (x - 0.5) + 0.6;
}
/** The slope changes by this much per unit of x. Steps longer than 2 divided by it move away from the bottom. */
const CURVATURE = 0.9;
function dfQuad(x: number): number {
  return CURVATURE * (x - 0.5);
}

export function GradientDescentViz() {
  const [lr, setLr] = useState(0.45);
  const [x0, setX0] = useState(-3.2);
  const [steps, setSteps] = useState(8);

  const trajectory = useMemo(() => {
    const path = gradientDescent(([x]) => [dfQuad(x)], [x0], lr, steps).map(([x]) => ({ x, y: fQuad(x) }));
    const lost = path.findIndex(({ x }) => Math.abs(x) > 20);
    return lost < 0 ? path : path.slice(0, lost);
  }, [lr, x0, steps]);

  const width = 420;
  const height = 260;
  const pad = 36;
  const xMin = -4.5;
  const xMax = 5.5;
  const yMin = 0;
  const yMax = 12;

  const sx = (x: number) => pad + ((x - xMin) / (xMax - xMin)) * (width - 2 * pad);
  const sy = (y: number) =>
    height - pad - ((y - yMin) / (yMax - yMin)) * (height - 2 * pad);

  const curvePath = useMemo(() => {
    const d: string[] = [];
    for (let i = 0; i <= 100; i++) {
      const x = xMin + (i / 100) * (xMax - xMin);
      const y = fQuad(x);
      d.push(`${i === 0 ? "M" : "L"} ${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`);
    }
    return d.join(" ");
  }, []);

  const last = trajectory[trajectory.length - 1];
  const regime =
    lr > 2 / CURVATURE
      ? "Divergent (step size > 2/L)"
      : lr > 1 / CURVATURE
        ? "Oscillating convergence"
        : lr < 0.15
          ? "Slow monotonic descent"
          : "Fast monotonic descent";

  return (
    <div className="my-7 rounded-xl border border-hairline bg-surface p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="text-sm font-semibold text-ink">
            Interactive Gradient Descent &amp; Step-Size Explorer
          </h4>
          <p className="text-xs text-muted">
            Minimizing f(x) = 0.45(x − 0.5)² + 0.6. Watch how the learning rate η controls convergence vs. oscillation.
          </p>
        </div>
        <span className="rounded-md bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-xs text-ink">
          {regime}
        </span>
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_210px] items-center">
        <div className="overflow-x-auto">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[440px] mx-auto">
            <line
              x1={sx(xMin)}
              y1={sy(0)}
              x2={sx(xMax)}
              y2={sy(0)}
              stroke="currentColor"
              strokeOpacity={0.3}
            />
            <line
              x1={sx(0.5)}
              y1={sy(0)}
              x2={sx(0.5)}
              y2={sy(yMax)}
              stroke="#15803d"
              strokeOpacity={0.35}
              strokeDasharray="4 3"
            />
            <path
              d={curvePath}
              fill="none"
              stroke="#1e3a5f"
              className="dark:stroke-sky-400"
              strokeWidth={2.2}
            />

            {trajectory.map((pt, idx) => {
              const next = trajectory[idx + 1];
              const clampedX = Math.max(xMin, Math.min(xMax, pt.x));
              const clampedY = Math.min(yMax, pt.y);
              return (
                <g key={idx}>
                  {next && (
                    <line
                      x1={sx(clampedX)}
                      y1={sy(clampedY)}
                      x2={sx(Math.max(xMin, Math.min(xMax, next.x)))}
                      y2={sy(Math.min(yMax, next.y))}
                      stroke="#b45309"
                      strokeWidth={1.6}
                      strokeOpacity={0.85}
                    />
                  )}
                  <circle
                    cx={sx(clampedX)}
                    cy={sy(clampedY)}
                    r={idx === 0 ? 5 : idx === trajectory.length - 1 ? 5.5 : 3.5}
                    fill={
                      idx === 0
                        ? "#6366f1"
                        : idx === trajectory.length - 1
                          ? "#15803d"
                          : "#b45309"
                    }
                  />
                </g>
              );
            })}
          </svg>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <div className="flex justify-between font-medium text-ink mb-1">
              <span>Learning rate η = {lr.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={2.4}
              step={0.05}
              value={lr}
              onChange={(e) => setLr(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div>
            <div className="flex justify-between font-medium text-ink mb-1">
              <span>Initial point x₀ = {x0.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={-4.0}
              max={4.5}
              step={0.2}
              value={x0}
              onChange={(e) => setX0(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div>
            <div className="flex justify-between font-medium text-ink mb-1">
              <span>Iterations = {steps}</span>
            </div>
            <input
              type="range"
              min={1}
              max={15}
              step={1}
              value={steps}
              onChange={(e) => setSteps(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div className="rounded border border-hairline bg-[var(--bg-subtle)]/60 p-2.5 font-mono text-[11px] text-ink space-y-1">
            <div>Final: x = {last.x.toFixed(3)}, f(x) = {last.y.toFixed(3)}</div>
            <div className="text-muted">True optimum: x* = 0.500</div>
            <div className="flex flex-wrap gap-2 pt-1 text-[10px] text-muted">
              <span><span className="inline-block w-2 h-2 rounded-full bg-[#6366f1] mr-1" />Start</span>
              <span><span className="inline-block w-2 h-2 rounded-full bg-[#b45309] mr-1" />Steps</span>
              <span><span className="inline-block w-2 h-2 rounded-full bg-[#15803d] mr-1" />Final</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

