"use client";

import React, { useMemo, useState } from "react";

export function NewtonVsGradient2D() {
  // f(x, y) = 0.5*x^2 + 5*y^2 (condition number 10)
  // grad = [x, 10*y], H^-1 = diag(1, 0.1)
  const [gdSteps, setGdSteps] = useState(6);
  const [lr, setLr] = useState(0.16);

  const gdPath = useMemo(() => {
    const pts = [{ x: 4.0, y: 1.5 }];
    let x = 4.0;
    let y = 1.5;
    for (let i = 0; i < gdSteps; i++) {
      const gx = x;
      const gy = 10 * y;
      x = x - lr * gx;
      y = y - lr * gy;
      pts.push({ x, y });
    }
    return pts;
  }, [gdSteps, lr]);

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

      <div className="grid gap-4 md:grid-cols-[1fr_210px] items-center">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[420px] mx-auto">
          {[0.8, 2.5, 5.5, 10].map((c) => (
            <ellipse
              key={c}
              cx={sx(0)}
              cy={sy(0)}
              rx={Math.sqrt(2 * c) * 40}
              ry={Math.sqrt(c / 5) * 48}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.2}
              strokeDasharray="3 3"
            />
          ))}

          {/* Newton 1-step line */}
          <line
            x1={sx(4.0)}
            y1={sy(1.5)}
            x2={sx(0)}
            y2={sy(0)}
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
          <circle cx={sx(0)} cy={sy(0)} r={5} fill="#15803d" />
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
          </div>
          <div className="rounded border border-hairline bg-paper/70 p-2.5 text-[11px] space-y-1">
            <div>GD at step {gdSteps}: ({last.x.toFixed(2)}, {last.y.toFixed(2)})</div>
            <div className="text-emerald-700 dark:text-emerald-400">
              Newton step 1: (0.00, 0.00)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

