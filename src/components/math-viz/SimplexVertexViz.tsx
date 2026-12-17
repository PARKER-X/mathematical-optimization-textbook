"use client";

import React, { useState } from "react";
import { RotateCcw, StepBack, StepForward } from "lucide-react";

const SIMPLEX_STEPS = [
  {
    vertex: { x: 0, y: 0 },
    z: 0,
    basis: "s₁, s₂ (Origin)",
    ratioTest: "Enter x₁: min(θ₁ = 10/2 = 5, θ₂ = 11/1 = 11) ⇒ s₁ leaves",
    note: "Start at basic feasible solution (0, 0). Both decision variables are non-basic. Reduced cost for x₁ is +40 > 0, so x₁ enters.",
  },
  {
    vertex: { x: 5, y: 0 },
    z: 200,
    basis: "x₁, s₂ (Edge Pivot)",
    ratioTest: "Enter x₂ (d_s2 = 3/2): θ₂ = 6 / (3/2) = 4 ⇒ s₂ leaves",
    note: "Move along the x₁-axis until Carpentry (2x₁ + x₂ ≤ 10) blocks further increase at (5, 0). Z improves from 0 to 200. Now x₂ has reduced cost +10 > 0.",
  },
  {
    vertex: { x: 3, y: 4 },
    z: 240,
    basis: "x₁, x₂ (Optimal Vertex)",
    ratioTest: "Reduced costs: r_s1 = −16.67 ≤ 0, r_s2 = −6.67 ≤ 0 (Optimal!)",
    note: "Pivot along the Carpentry boundary to (3, 4) where Carpentry and Finishing constraints intersect. All reduced costs ≤ 0: optimality is proven!",
  },
];

export function SimplexVertexViz() {
  const [step, setStep] = useState(0);
  const current = SIMPLEX_STEPS[step];

  const width = 400;
  const height = 270;
  const pad = 36;
  const maxC = 6.5;
  const sx = (x: number) => pad + (x / maxC) * (width - 2 * pad);
  const sy = (y: number) => height - pad - (y / maxC) * (height - 2 * pad);

  // Polytope: (0,0), (5,0), (3,4), (0,5.5)
  const poly = `${sx(0)},${sy(0)} ${sx(5)},${sy(0)} ${sx(3)},${sy(4)} ${sx(0)},${sy(5.5)}`;

  // Iso-profit line 40*x + 30*y = current.z (if z > 0)
  const isoX2 = current.z / 30;
  const isoX1 = current.z / 40;

  return (
    <div className="my-7 rounded-xl border border-hairline bg-surface p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="text-sm font-semibold text-ink">
            Simplex Algorithm: Vertex-to-Vertex Walk
          </h4>
          <p className="text-xs text-muted">
            Model: max 40x₁ + 30x₂ s.t. 2x₁ + x₂ ≤ 10 (Carpentry), x₁ + 2x₂ ≤ 11 (Finishing). Step through each edge pivot.
          </p>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setStep(0)}
            className="inline-flex items-center gap-1 rounded-md border border-hairline px-2 py-1 text-xs text-muted hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="inline-flex items-center gap-1 rounded-md border border-hairline px-2 py-1 text-xs text-ink disabled:opacity-40"
          >
            <StepBack className="h-3 w-3" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(s + 1, SIMPLEX_STEPS.length - 1))}
            disabled={step === SIMPLEX_STEPS.length - 1}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-color)] bg-[#5eead4] px-3 py-1 text-xs font-bold text-slate-950 disabled:opacity-45"
          >
            <StepForward className="h-3 w-3" />
            <span>Next Pivot</span>
          </button>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_220px] items-center">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[420px] mx-auto select-none">
          <defs>
            <clipPath id="simplex-clip">
              <rect x={pad} y={pad} width={width - 2 * pad} height={height - 2 * pad} />
            </clipPath>
          </defs>

          {[0, 2, 4, 6].map((v) => (
            <g key={v}>
              <line x1={sx(v)} y1={sy(0)} x2={sx(v)} y2={sy(maxC)} stroke="currentColor" strokeOpacity={0.08} />
              <line x1={sx(0)} y1={sy(v)} x2={sx(maxC)} y2={sy(v)} stroke="currentColor" strokeOpacity={0.08} />
              <text x={sx(v)} y={sy(0) + 13} textAnchor="middle" className="fill-muted text-[9px] font-mono">
                {v}
              </text>
              {v > 0 && (
                <text x={sx(0) - 8} y={sy(v) + 3} textAnchor="end" className="fill-muted text-[9px] font-mono">
                  {v}
                </text>
              )}
            </g>
          ))}

          <line x1={sx(0)} y1={sy(0)} x2={sx(maxC)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.35} />
          <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(maxC)} stroke="currentColor" strokeOpacity={0.35} />
          <text x={sx(maxC) - 4} y={sy(0) - 5} textAnchor="end" className="fill-ink text-[10px] font-semibold">
            x₁
          </text>
          <text x={sx(0) + 6} y={sy(maxC) + 9} className="fill-ink text-[10px] font-semibold">
            x₂
          </text>

          <g clipPath="url(#simplex-clip)">
            <polygon points={poly} className="fill-sky-500/15 stroke-sky-600/70" strokeWidth={1.8} />

            {/* Constraint boundaries */}
            <line x1={sx(5)} y1={sy(0)} x2={sx(1.75)} y2={sy(6.5)} stroke="#1e3a5f" strokeOpacity={0.5} strokeDasharray="3 3" />
            <line x1={sx(0)} y1={sy(5.5)} x2={sx(6.5)} y2={sy(2.25)} stroke="#b45309" strokeOpacity={0.5} strokeDasharray="3 3" />

            {/* Iso-profit line */}
            {current.z > 0 && (
              <line x1={sx(isoX1)} y1={sy(0)} x2={sx(0)} y2={sy(isoX2)} stroke="#15803d" strokeWidth={1.5} strokeDasharray="4 2" />
            )}

            {/* Traversed path */}
            {step >= 1 && (
              <line x1={sx(0)} y1={sy(0)} x2={sx(5)} y2={sy(0)} stroke="#b45309" strokeWidth={3} />
            )}
            {step >= 2 && (
              <line x1={sx(5)} y1={sy(0)} x2={sx(3)} y2={sy(4)} stroke="#15803d" strokeWidth={3} />
            )}
          </g>

          {/* Vertex coordinate labels */}
          <circle cx={sx(0)} cy={sy(5.5)} r={3} fill="#94a3b8" />
          <text x={sx(0) + 6} y={sy(5.5) - 4} className="fill-muted text-[9px] font-mono">
            (0, 5.5)
          </text>
          <text x={sx(5) - 2} y={sy(0) - 7} className="fill-ink text-[9px] font-mono">
            (5, 0)
          </text>
          <text x={sx(3) + 7} y={sy(4) - 2} className="fill-ink text-[9px] font-mono font-semibold">
            (3, 4)
          </text>

          {SIMPLEX_STEPS.map((s, idx) => (
            <circle
              key={idx}
              cx={sx(s.vertex.x)}
              cy={sy(s.vertex.y)}
              r={idx === step ? 6 : 3.5}
              fill={idx === step ? "#15803d" : idx < step ? "#b45309" : "#94a3b8"}
              stroke="#ffffff"
              strokeWidth={idx === step ? 2 : 1}
              className="cursor-pointer"
              onClick={() => setStep(idx)}
            />
          ))}
        </svg>

        <div className="space-y-2 text-xs">
          <div className="font-mono text-[11px] rounded bg-[var(--bg-subtle)] p-2.5">
            <div>Step {step + 1} / {SIMPLEX_STEPS.length}</div>
            <div className="font-semibold text-ink mt-0.5">
              Vertex: ({current.vertex.x}, {current.vertex.y}) · Z = {current.z}
            </div>
            <div className="text-teal-800 dark:text-[#5eead4] font-semibold mt-0.5">
              Basis: {current.basis}
            </div>
            <div className="text-muted mt-1 pt-1 border-t border-hairline">
              {current.ratioTest}
            </div>
          </div>
          <p className="text-muted leading-relaxed">{current.note}</p>
        </div>
      </div>
    </div>
  );
}
