"use client";

import React, { useMemo, useState } from "react";
import { gradientDescent, newton } from "@/lib/or/smooth";

/** f(x, y) = 0.5 x² + 5 y², which is ten times as steep along y as along x */
const gradient = ([x, y]: number[]) => [x, 10 * y];
const hessian = () => [[1, 0], [0, 10]];
const START = [4, 1.5];
const NEWTON = newton(gradient, hessian, START, 1).at(-1)!;

export function NewtonVsGradient2D() {
  const [gdSteps, setGdSteps] = useState(6);
  const [lr, setLr] = useState(0.16);

  const gdPath = useMemo(() => gradientDescent(gradient, START, lr, gdSteps).map(([x, y]) => ({ x, y })), [gdSteps, lr]);

  const width = 400;
  const height = 220;
  const sx = (x: number) => width / 2 + x * 40;
  const sy = (y: number) => height / 2 - y * 48;
  const last = gdPath[gdPath.length - 1];

  return (
    <div className="not-prose brutal-card my-7 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="font-serif text-base font-bold text-ink">
            Steepest Descent Zig-Zag vs. Newton&rsquo;s Method (2D Contours)
          </h4>
          <p className="text-xs text-muted">
            Minimizing f(x, y) = 0.5x² + 5y². Gradient descent bounces across the steep canyon; Newton lands at (0,0) in 1 step!
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_220px] items-center">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[420px] mx-auto select-none">
          <line x1={12} y1={sy(0)} x2={width - 12} y2={sy(0)} stroke="currentColor" strokeOpacity={0.25} />
          <line x1={sx(0)} y1={10} x2={sx(0)} y2={height - 10} stroke="currentColor" strokeOpacity={0.25} />
          <text x={width - 16} y={sy(0) - 5} textAnchor="end" className="fill-muted text-[9px] font-mono">x</text>
          <text x={sx(0) + 6} y={18} className="fill-muted text-[9px] font-mono">y</text>

          {[0.8, 2.5, 5.5, 10, 19.25].map((c) => (
            <ellipse
              key={c}
              cx={sx(0)}
              cy={sy(0)}
              rx={Math.sqrt(2 * c) * 40}
              ry={Math.sqrt(c / 5) * 48}
              fill="none"
              stroke="currentColor"
              strokeOpacity={c === 19.25 ? 0.3 : 0.18}
              strokeDasharray="3 3"
            />
          ))}

          {/* Newton 1-step line */}
          <line
            x1={sx(4.0)}
            y1={sy(1.5)}
            x2={sx(NEWTON[0])}
            y2={sy(NEWTON[1])}
            stroke="#15803d"
            strokeWidth={2.2}
            strokeDasharray="5 3"
          />

          {/* GD zig-zag */}
          {gdPath.map((pt, i) => {
            const nxt = gdPath[i + 1];
            return (
              <g key={i}>
                {nxt && (
                  <line
                    x1={sx(pt.x)}
                    y1={sy(pt.y)}
                    x2={sx(nxt.x)}
                    y2={sy(nxt.y)}
                    stroke="#b45309"
                    strokeWidth={2}
                  />
                )}
                <circle cx={sx(pt.x)} cy={sy(pt.y)} r={3.5} fill="#b45309" />
              </g>
            );
          })}
          <circle cx={sx(4.0)} cy={sy(1.5)} r={4} fill="#6366f1" />
          <text x={sx(4.0) - 4} y={sy(1.5) - 7} textAnchor="end" className="fill-ink text-[9px] font-mono">
            x₀=(4, 1.5)
          </text>
          <circle cx={sx(0)} cy={sy(0)} r={5} fill="#15803d" />
          <text x={sx(0) - 8} y={sy(0) + 12} textAnchor="end" className="fill-emerald-800 dark:fill-emerald-300 text-[9px] font-mono">
            (0, 0)
          </text>
        </svg>

        <div className="space-y-3 text-xs font-mono">
          <div>
            <div className="mb-1 text-ink">GD Steps: {gdSteps}</div>
            <input
              type="range"
              min={1}
              max={15}
              value={gdSteps}
              onChange={(e) => setGdSteps(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div>
            <div className="mb-1 text-ink">Step size η = {lr.toFixed(2)}</div>
            <input
              type="range"
              min={0.04}
              max={0.19}
              step={0.01}
              value={lr}
              onChange={(e) => setLr(Number(e.target.value))}
              className="w-full accent-accent"
            />
            <div className="mt-0.5 text-[10px] text-muted">Stability limit: η &lt; 2/λ_max = 0.20</div>
          </div>
          <div className="rounded border border-hairline bg-paper/70 p-2.5 text-[11px] space-y-1">
            <div><span className="inline-block w-3 h-0.5 bg-[#b45309] mr-1.5 align-middle" />GD: ({last.x.toFixed(2)}, {last.y.toFixed(2)})</div>
            <div className="text-emerald-700 dark:text-emerald-400">
              <span className="inline-block w-3 h-0.5 bg-[#15803d] mr-1.5 align-middle" />Newton 1-step: ({NEWTON.map((value) => value.toFixed(2)).join(", ")})
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

