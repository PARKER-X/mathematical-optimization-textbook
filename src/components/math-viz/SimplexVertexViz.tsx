"use client";

import React, { useState } from "react";
import { RotateCcw, StepForward } from "lucide-react";

const SIMPLEX_STEPS = [
  {
    vertex: { x: 0, y: 0 },
    z: 0,
    basis: "s₁, s₂ (Origin)",
    note: "Start at basic feasible solution (0, 0). Both decision variables are non-basic. Reduced cost for x₁ is +40 > 0, so x₁ enters.",
  },
  {
    vertex: { x: 5, y: 0 },
    z: 200,
    basis: "x₁, s₂ (Edge Pivot)",
    note: "Move along the x₁-axis until Labor (2x₁ + x₂ ≤ 10) blocks further increase at (5, 0). Z improves from 0 to 200. Now x₂ has positive reduced cost.",
  },
  {
    vertex: { x: 3, y: 4 },
    z: 240,
    basis: "x₁, x₂ (Optimal Vertex)",
    note: "Pivot along the Labor boundary to (3, 4) where Labor and Machine constraints intersect. All reduced costs ≤ 0: optimality is proven!",
  },
];

export function SimplexVertexViz() {
  const [step, setStep] = useState(0);
  const current = SIMPLEX_STEPS[step];

  const width = 380;
  const height = 260;
  const pad = 34;
  const maxC = 7;
  const sx = (x: number) => pad + (x / maxC) * (width - 2 * pad);
  const sy = (y: number) => height - pad - (y / maxC) * (height - 2 * pad);

  // Polytope: (0,0), (5,0), (3,4), (0,5.5)
  const poly = `${sx(0)},${sy(0)} ${sx(5)},${sy(0)} ${sx(3)},${sy(4)} ${sx(0)},${sy(5.5)}`;

  return (
    <div className="my-7 rounded-xl border border-hairline bg-surface p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="text-sm font-semibold text-ink">
            Simplex Algorithm: Vertex-to-Vertex Walk
          </h4>
          <p className="text-xs text-muted">
            Step through each pivot to see how Simplex moves along edges of the feasible polytope.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setStep(0)}
            className="inline-flex items-center gap-1 rounded-md border border-hairline px-2.5 py-1 text-xs text-muted hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(s + 1, SIMPLEX_STEPS.length - 1))}
            disabled={step === SIMPLEX_STEPS.length - 1}
            className="inline-flex items-center gap-1 rounded-md bg-accent px-3 py-1 text-xs font-medium text-white dark:text-slate-950 disabled:opacity-45"
          >
            <StepForward className="h-3 w-3" />
            <span>Next Pivot</span>
          </button>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_220px] items-center">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[400px] mx-auto">
          <line x1={sx(0)} y1={sy(0)} x2={sx(maxC)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.3} />
          <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(maxC)} stroke="currentColor" strokeOpacity={0.3} />
          <polygon points={poly} className="fill-sky-500/15 stroke-sky-600/70" strokeWidth={1.8} />

          {/* Traversed path */}
          {step >= 1 && (
            <line
              x1={sx(0)}
              y1={sy(0)}
              x2={sx(5)}
              y2={sy(0)}
              stroke="#b45309"
              strokeWidth={3}
            />
          )}
          {step >= 2 && (
            <line
              x1={sx(5)}
              y1={sy(0)}
              x2={sx(3)}
              y2={sy(4)}
              stroke="#15803d"
              strokeWidth={3}
            />
          )}

          {SIMPLEX_STEPS.map((s, idx) => (
            <circle
              key={idx}
              cx={sx(s.vertex.x)}
              cy={sy(s.vertex.y)}
              r={idx === step ? 6 : 3.5}
              fill={idx === step ? "#15803d" : idx < step ? "#b45309" : "#94a3b8"}
              stroke="#ffffff"
              strokeWidth={idx === step ? 2 : 1}
            />
          ))}
        </svg>

        <div className="space-y-2 text-xs">
          <div className="font-mono text-[11px] rounded bg-[var(--bg-subtle)] p-2.5">
            <div>Step {step + 1} / {SIMPLEX_STEPS.length}</div>
            <div className="font-semibold text-ink mt-0.5">
              Vertex: ({current.vertex.x}, {current.vertex.y}) · Z = {current.z}
            </div>
            <div className="text-accent mt-0.5">Basis: {current.basis}</div>
          </div>
          <p className="text-muted leading-relaxed">{current.note}</p>
        </div>
      </div>
    </div>
  );
}

