"use client";

import React, { useState } from "react";

export function KKTViz() {
  const [b, setB] = useState(2.2);

  // Minimize f(x1, x2) = (x1 - 3)^2 + (x2 - 2.5)^2
  // Subject to g(x1, x2) = x1 + x2 - b <= 0
  // Unconstrained optimum: (3, 2.5) -> x1+x2 = 5.5
  // If b >= 5.5: constraint inactive (mu = 0), x* = (3, 2.5)
  // If b < 5.5: projection onto x1 + x2 = b -> delta = (5.5 - b)/2
  const active = b < 5.5;
  const xStar = active ? 3 - (5.5 - b) / 2 : 3;
  const yStar = active ? 2.5 - (5.5 - b) / 2 : 2.5;
  const mu = active ? 5.5 - b : 0;

  const width = 380;
  const height = 260;
  const pad = 34;
  const maxC = 7;
  const sx = (x: number) => pad + (x / maxC) * (width - 2 * pad);
  const sy = (y: number) => height - pad - (y / maxC) * (height - 2 * pad);

  return (
    <div className="my-7 rounded-xl border border-hairline bg-surface p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="text-sm font-semibold text-ink">
            KKT Complementary Slackness &amp; Gradient Alignment
          </h4>
          <p className="text-xs text-muted">
            Minimize distance to (3, 2.5) subject to x₁ + x₂ ≤ b. Observe when μ &gt; 0 (active) vs μ = 0 (inactive).
          </p>
        </div>
        <span className="rounded-md bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-xs text-ink">
          μ = {mu.toFixed(2)} · g(x*) = {(xStar + yStar - b).toFixed(2)}
        </span>
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_215px] items-center">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[400px] mx-auto">
          <defs>
            <clipPath id="kkt-plot-clip">
              <rect
                x={pad}
                y={pad}
                width={width - 2 * pad}
                height={height - 2 * pad}
              />
            </clipPath>
          </defs>
          <line x1={sx(0)} y1={sy(0)} x2={sx(maxC)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.3} />
          <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(maxC)} stroke="currentColor" strokeOpacity={0.3} />

          <g clipPath="url(#kkt-plot-clip)">
            {/* Feasible triangle x1 + x2 <= b */}
            <polygon
              points={`${sx(0)},${sy(0)} ${sx(b)},${sy(0)} ${sx(0)},${sy(b)}`}
              className="fill-sky-500/15 stroke-sky-600"
              strokeWidth={1.8}
            />

            {/* Level-set circles centered at (3, 2.5) */}
            {[0.6, 1.3, 2.1].map((r) => (
              <circle
                key={r}
                cx={sx(3)}
                cy={sy(2.5)}
                r={(r / maxC) * (width - 2 * pad)}
                fill="none"
                stroke="currentColor"
                strokeOpacity={0.18}
                strokeDasharray="3 3"
              />
            ))}
          </g>

          {/* Unconstrained center */}
          <circle cx={sx(3)} cy={sy(2.5)} r={3.5} fill="#6366f1" />

          {/* Constrained optimum */}
          <circle
            cx={sx(xStar)}
            cy={sy(yStar)}
            r={5.5}
            fill="#15803d"
            stroke="#ffffff"
            strokeWidth={1.8}
          />
        </svg>

        <div className="space-y-3 text-xs">
          <div>
            <div className="font-medium text-ink mb-1">
              Constraint bound b = {b.toFixed(1)}
            </div>
            <input
              type="range"
              min={1.0}
              max={6.5}
              step={0.1}
              value={b}
              onChange={(e) => setB(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div className="rounded border border-hairline bg-[var(--bg-subtle)]/60 p-2.5 font-mono text-[11px] space-y-1">
            <div>x* = ({xStar.toFixed(2)}, {yStar.toFixed(2)})</div>
            <div>Status: {active ? "Constraint Active" : "Constraint Inactive"}</div>
            <div>μ · g(x*) = {(mu * (xStar + yStar - b)).toFixed(2)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

