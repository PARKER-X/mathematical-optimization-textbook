"use client";

import React, { useState } from "react";

export function ConstraintBuilderLab() {
  const [useCap1, setUseCap1] = useState(true); // 2x1 + x2 <= 10
  const [useCap2, setUseCap2] = useState(true); // x1 + 2x2 <= 11
  const [useMinX1, setUseMinX1] = useState(false); // x1 >= 6 (triggers infeasibility with cap1!)

  // Objective: max 40*x1 + 30*x2
  let status = "Unique Optimal Vertex";
  let opt = "(3.0, 4.0) · Z* = 240";
  let detail = "Both capacity half-spaces bound the feasible polytope cleanly.";

  if (useMinX1 && useCap1) {
    status = "Infeasible (Empty Set)";
    opt = "None";
    detail = "x₁ ≥ 6 requires 2x₁ ≥ 12 > 10, contradicting 2x₁ + x₂ ≤ 10.";
  } else if (!useCap1 && !useCap2) {
    status = "Unbounded (Z → ∞)";
    opt = "∞";
    detail = "Without upper resource caps, x₁, x₂ can grow forever while 40x₁ + 30x₂ → ∞.";
  } else if (!useCap1 && useCap2) {
    status = "Bounded by Assembly Only";
    opt = "(11.0, 0.0) · Z* = 440";
    detail = "With Machining uncapped, we spend all 11 Assembly hours on x₁ (higher profit/hr).";
  } else if (useCap1 && !useCap2) {
    status = "Bounded by Machining Only";
    opt = useMinX1 ? "Infeasible" : "(0.0, 10.0) · Z* = 300";
    detail = "With Assembly uncapped, x₂ yields $30 per Machining hour vs $20 for x₁.";
  } else if (useMinX1 && !useCap1) {
    status = "Optimal with Minimum Quota";
    opt = "(6.0, 2.5) · Z* = 315";
    detail = "x₁ ≥ 6 forces at least 6 units of x₁; remaining Assembly capacity goes to x₂.";
  }

  return (
    <div className="not-prose brutal-card my-7 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="font-serif text-base font-bold text-ink">
            Interactive Feasibility &amp; Boundedness Lab
          </h4>
          <p className="text-xs text-muted">
            Toggle constraints on/off for max 40x₁ + 30x₂ (x₁, x₂ ≥ 0) to observe feasible, infeasible, and unbounded regimes.
          </p>
        </div>
        <span className="rounded border border-[var(--border-color)] bg-[#5eead4] px-2.5 py-1 font-mono text-[11px] font-bold text-slate-950">
          {status}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 text-xs font-mono">
        <label className="flex items-center gap-2 rounded-md border border-hairline bg-paper/70 p-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={useCap1}
            onChange={(e) => setUseCap1(e.target.checked)}
            className="h-4 w-4 accent-accent"
          />
          <span>2x₁ + x₂ ≤ 10 (Machining)</span>
        </label>
        <label className="flex items-center gap-2 rounded-md border border-hairline bg-paper/70 p-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={useCap2}
            onChange={(e) => setUseCap2(e.target.checked)}
            className="h-4 w-4 accent-accent"
          />
          <span>x₁ + 2x₂ ≤ 11 (Assembly)</span>
        </label>
        <label className="flex items-center gap-2 rounded-md border border-hairline bg-paper/70 p-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={useMinX1}
            onChange={(e) => setUseMinX1(e.target.checked)}
            className="h-4 w-4 accent-accent"
          />
          <span>x₁ ≥ 6 (Min Contract)</span>
        </label>
      </div>

      <div className="rounded-lg border border-hairline bg-[var(--bg-subtle)]/70 p-3 text-xs space-y-1">
        <div className="font-mono font-bold text-ink">Optimum: {opt}</div>
        <p className="text-muted">{detail}</p>
      </div>
    </div>
  );
}

