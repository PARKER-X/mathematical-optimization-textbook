"use client";

import React, { useState } from "react";
import { branchAndBound } from "@/lib/or/branch-and-bound";
import { linearProgram, simplex } from "@/lib/or/simplex";

/** min 50 z + 2 x with x >= 8, x <= M z and z <= 1. In the real problem z is 0 or 1. */
const model = (bigM: number) => linearProgram("min", [50, 2], [[[0, 1], ">=", 8], [[-bigM, 1], "<=", 0], [[1, 0], "<=", 1]], ["z", "x"]);

export function BigMRelaxationGapViz() {
  const [bigM, setBigM] = useState(100);

  const relaxed = simplex(model(bigM));
  const zMilp = branchAndBound(model(bigM), { whole: [true, false] }).value!.toNumber();
  const zLpFrac = relaxed.x![0].toNumber();
  const zLp = relaxed.value!.toNumber();
  const gapPct = ((zMilp - zLp) / zMilp) * 100;

  return (
    <div className="not-prose brutal-card my-7 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="font-serif text-base font-bold text-ink">
            Why Oversized Big-M Destroys LP Relaxations
          </h4>
          <p className="text-xs text-muted">
            Model: min 50z + 2x s.t. x ≥ 8, x ≤ M·z, z ∈ &#123;0, 1&#125;. Drag M from 8 (tightest) to 1,000.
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
          <div className="text-[11px] text-muted">True MILP Z* = {zMilp.toFixed(2)}</div>
        </div>
        <div className="rounded-lg border border-hairline bg-paper/70 p-3">
          <div className="text-[10px] text-muted uppercase">Formulation Quality</div>
          <div className="mt-1 text-base font-bold text-ink">
            {gapPct === 0 ? "Exact (0% gap)" : gapPct > 50 ? "Very Weak" : "Moderate"}
          </div>
          <div className="text-[11px] text-muted">
            {gapPct === 0 ? "Root LP = Integer!" : "More B&B nodes needed"}
          </div>
        </div>
      </div>
    </div>
  );
}

