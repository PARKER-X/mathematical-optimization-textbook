"use client";

import React, { useState } from "react";
import { explainProof } from "@/lib/or/explain";
import { dot } from "@/lib/or/fraction";
import { show, showConstraint, showPoint } from "@/lib/or/notation";
import { linearProgram, type LinearProgram, simplex, type Solution } from "@/lib/or/simplex";
import { LpPicture, PlanDot } from "./LpPicture";

const ALL = linearProgram("max", [40, 30], [
  [[2, 1], "<=", 10],
  [[1, 2], "<=", 11],
  [[1, 0], ">=", 6],
]);
const MEANING = ["Machining", "Assembly", "Minimum contract"];

export function ConstraintBuilderLab() {
  const [used, setUsed] = useState([true, true, false]);
  const problem = { ...ALL, constraints: ALL.constraints.filter((_, i) => used[i]) };
  const solution = simplex(problem);
  const names = MEANING.filter((_, i) => used[i]);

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
        <span className="rounded border border-[var(--border-color)] bg-[#5eead4] px-2.5 py-1 font-mono text-[11px] font-bold capitalize text-slate-950">
          {solution.status}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 text-xs font-mono">
        {ALL.constraints.map((constraint, i) => (
          <label key={i} className="flex items-center gap-2 rounded-md border border-hairline bg-paper/70 p-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={used[i]}
              onChange={(e) => setUsed(used.map((value, k) => (k === i ? e.target.checked : value)))}
              className="h-4 w-4 accent-accent"
            />
            <span>{showConstraint(constraint, ALL.names)} ({MEANING[i]})</span>
          </label>
        ))}
      </div>

      <LpPicture problem={problem} label="The region that satisfies the chosen constraints, and the best plan in it." lines={names}>
        {(scale) => solution.status === "optimal" && <PlanDot scale={scale} at={solution.x!} label={showPoint(solution.x!)} />}
      </LpPicture>

      <div aria-live="polite" className="rounded-lg border border-hairline bg-[var(--bg-subtle)]/70 p-3 text-xs space-y-1">
        <div className="font-mono font-bold text-ink">
          Optimum: {solution.status === "optimal" ? `${showPoint(solution.x!)} · Z* = ${show(solution.value!)}` : "none"}
        </div>
        <p className="text-muted">{describe(problem, solution, names)}</p>
      </div>
    </div>
  );
}

function describe(problem: LinearProgram, { status, x, direction, proof }: Solution, names: string[]) {
  if (status === "infeasible") return explainProof(problem, proof!);
  if (status === "unbounded") {
    return `From ${showPoint(x!)} you can move in the direction ${showPoint(direction!)} for ever. Each such step adds ${show(dot(problem.objective, direction!))} to Z and breaks no constraint.`;
  }
  const binding = names.filter((_, i) => dot(problem.constraints[i].coefficients, x!).equals(problem.constraints[i].rhs));
  return `Used up completely: ${binding.join(" and ")}. Any plan with a higher Z would need more of ${binding.length > 1 ? "them" : "it"}.`;
}
