"use client";

import React, { useState } from "react";

export function BigMRelaxationGapViz() {
  // Model: min 50*z + 2*x  s.t. x >= 8,  x <= M*z,  z in {0, 1}
  // True MILP optimum: z* = 1, x* = 8 -> Z_MILP* = 66
  // LP relaxation: z_LP = 8/M, x_LP = 8 -> Z_LP* = 16 + 400/M
  const [bigM, setBigM] = useState(100);

  const zMilp = 66;
  const zLpFrac = 8 / bigM;
  const zLp = 16 + 400 / bigM;
  const gapPct = ((zMilp - zLp) / zMilp) * 100;

  return (
    <div className="not-prose brutal-card my-7 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="font-serif text-base font-bold text-ink">
            Why Oversized Big-M Destroys LP Relaxations
          </h4>
          <p className="text-xs text-muted">
            Model: min 50z + 2x s.t. x ≥ 8, x ≤ M·z, z ∈ &#123;0, 1&#125;. Drag M from 8 (tightest) to 10,000.
          </p>
        </div>
        <span className="rounded border border-[var(--border-color)] bg-[#fcd34d] px-2.5 py-1 font-mono text-[11px] font-bold text-slate-950">
          Gap: {gapPct.toFixed(1)}%
        </span>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex justify-between font-mono font-semibold text-ink">
          <span>Big-M parameter: M = {bigM}</span>
          <span>Tightest valid M = 8</span>
        </div>
        <input
          type="range"
          min={8}
          max={1000}
          step={4}
          value={bigM}
          onChange={(e) => setBigM(Number(e.target.value))}
          className="w-full accent-accent"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3 font-mono text-xs">
        <div className="rounded-lg border border-hairline bg-paper/70 p-3">
          <div className="text-[10px] text-muted uppercase">LP Relaxed z</div>
          <div className="mt-1 text-base font-bold text-ink">
            {zLpFrac.toFixed(4)}
          </div>
          <div className="text-[11px] text-muted">True binary z* = 1</div>
        </div>
        <div className="rounded-lg border border-hairline bg-paper/70 p-3">
          <div className="text-[10px] text-muted uppercase">LP Lower Bound</div>
          <div className="mt-1 text-base font-bold text-ink">
            {zLp.toFixed(2)}
          </div>
          <div className="text-[11px] text-muted">True MILP Z* = 66.00</div>
        </div>
        <div className="rounded-lg border border-hairline bg-paper/70 p-3">
          <div className="text-[10px] text-muted uppercase">Formulation Quality</div>
          <div className="mt-1 text-base font-bold text-ink">
            {bigM === 8 ? "Exact (0% gap)" : gapPct > 50 ? "Very Weak" : "Moderate"}
          </div>
          <div className="text-[11px] text-muted">
            {bigM === 8 ? "Root LP = Integer!" : "More B&B nodes needed"}
          </div>
        </div>
      </div>
    </div>
  );
}

