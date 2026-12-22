"use client";

import React, { useState } from "react";
import { Checkbox } from "@/components/kit/Controls";
import { LpPicture, PlanDot } from "@/components/kit/LpPicture";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { explainProof } from "@/lib/or/explain";
import { dot } from "@/lib/or/fraction";
import { show, showConstraint, showPoint } from "@/lib/or/notation";
import { linearProgram, type LinearProgram, simplex, type Solution } from "@/lib/or/simplex";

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
    <Widget
      title="Optimal, infeasible or unbounded?"
      about="Maximize 40x₁ + 30x₂ with x₁, x₂ ≥ 0. Switch constraints on and off and watch the region."
      result={solution.status === "optimal" ? `Optimal: Z = ${show(solution.value!)}` : solution.status === "infeasible" ? "Infeasible" : "Unbounded"}
      tries={[
        "Switch all three on. The contract asks for more than machining allows, so the region disappears and the text below proves it.",
        "Switch machining and assembly off. Nothing limits the plan any more, so Z can grow for ever.",
        "Switch only assembly off. The best corner moves to where machining alone is used up.",
      ]}
    >
      <Columns>
        <LpPicture problem={problem} view={[12, 12]} label="The region that satisfies the chosen constraints, and the best plan in it." lines={names}>
          {(scale) => solution.status === "optimal" && <PlanDot scale={scale} at={solution.x!} label={showPoint(solution.x!)} />}
        </LpPicture>
        <div className="space-y-2.5">
          {ALL.constraints.map((constraint, i) => (
            <Checkbox key={i} checked={used[i]} onChange={(checked) => setUsed(used.map((value, k) => (k === i ? checked : value)))}>
              {MEANING[i]}: <span className="font-mono">{showConstraint(constraint, ALL.names)}</span>
            </Checkbox>
          ))}
        </div>
      </Columns>
      <Remark>{describe(problem, solution, names)}</Remark>
    </Widget>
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
