import type { TreeSearch } from "./branch-and-bound.ts";
import { dot, type Fraction, sum } from "./fraction.ts";
import { show, showConstraint, showName, showPoint } from "./notation.ts";
import type { LinearProgram, Solution } from "./simplex.ts";

/** Says in words what a step of the simplex method does and why. */
export function explainStep(problem: LinearProgram, solution: Solution, index: number): string {
  const step = solution.steps[index];
  const { move, phase } = step;
  const name = (column: number) => showName(solution.columns[column].name);
  const goal = phase === 1 ? "the sum of the artificial variables" : "Z";

  switch (move.kind) {
    case "pivot": {
      const cost = step.reducedCosts[move.entering];
      const ratio = move.ratios[move.leaving]!;
      const allowed = move.ratios.filter((value) => value !== null).length;
      const enters = `${name(move.entering)} enters: each unit ${cost.sign > 0 ? "adds" : "takes"} ${show(cost.abs())} ${cost.sign > 0 ? "to" : "off"} ${goal}.`;
      const leaving = name(step.basis[move.leaving]);
      const leaves =
        allowed === 1
          ? `Only ${leaving} shrinks as it grows, and reaches zero at ${show(ratio)}, so ${leaving} leaves.`
          : `The smallest ratio is ${show(ratio)}: there ${leaving} reaches zero first, so ${leaving} leaves.`;
      const stuck = ratio.sign === 0 ? " The step has length zero: the basis changes but the point stays where it is." : "";
      return `${enters} ${leaves}${stuck}`;
    }
    case "swap":
      return `The artificial variable ${name(step.basis[move.leaving])} is zero but still in the basis. ${name(move.entering)} takes its place, and the point does not move.`;
    case "phase two":
      return "All artificial variables are zero, so this is a corner of the real region. From here on the real objective counts.";
    case "optimal": {
      const direction = problem.goal === "max" ? "add to" : "lower";
      const tied = step.reducedCosts.some(
        (cost, j) => cost.sign === 0 && !step.basis.includes(j) && solution.columns[j].kind !== "artificial"
      );
      return `No column would ${direction} Z, so this plan is optimal.${tied ? " A column outside the basis has reduced cost zero, so there may be other plans that are just as good." : ""}`;
    }
    case "unbounded":
      return `${name(move.entering)} improves Z, and no basic variable shrinks as it grows. Nothing ever stops it: the problem is unbounded.`;
    case "infeasible":
      return `The sum of the artificial variables cannot go below ${show(step.value)}, so no plan satisfies all constraints. ${explainProof(problem, solution.proof!)}`;
    case "cycling":
      return "This basis has been here before, so the method would go round for ever. Bland's rule, which always takes the first column that improves, cannot cycle.";
  }
}

/** Adds up multiples of the constraints until they say something impossible. */
export function explainProof(problem: LinearProgram, proof: Fraction[]): string {
  const { constraints, names } = problem;
  const parts = proof.flatMap((factor, i) =>
    factor.sign === 0 ? [] : [`${show(factor.abs())} × (${showConstraint(constraints[i], names)})`]
  );
  const coefficients = names.map((_, j) => sum(constraints.map((c, i) => c.coefficients[j].times(proof[i]))));
  const total = { coefficients, relation: ">=" as const, rhs: dot(proof, constraints.map((c) => c.rhs)) };
  const written = showConstraint(total, names);
  return `Proof: ${parts.join(" and ")} together give ${written}, but the left side can never be above zero.`;
}

/** Says in words what happened at one node of a branch-and-bound search. */
export function explainNode({ goal, names }: LinearProgram, { nodes }: TreeSearch, index: number): string {
  const { relaxation, outcome, variable, parent } = nodes[index];
  const found = parent === null ? null : nodes[index - 1].best;
  if (!relaxation) {
    const promise = show(nodes[parent!].relaxation!.value!);
    return `The problem above it could reach ${promise} at best, and a whole plan with Z = ${show(found!.value)} is already known. This branch cannot do better, so it is closed without solving it.`;
  }
  if (outcome === "infeasible") return "No plan satisfies all constraints and bounds here, so this branch ends.";

  const here = `The best plan here is ${showPoint(relaxation.x!)} with Z = ${show(relaxation.value!)}.`;
  if (outcome === "whole") {
    return `${here} It is already whole, so this branch is finished. ${found ? "It beats the best plan so far." : "It is the first whole plan."}`;
  }
  if (outcome === "no better") {
    return `${here} Whole numbers can only make that worse, and a plan with Z = ${show(found!.value)} is already known, so this branch ends.`;
  }
  const value = relaxation.x![variable!];
  const name = showName(names[variable!]);
  const limit = goal === "max" ? "above" : "below";
  return `${here} No whole plan here can go ${limit} that. ${name} = ${show(value)} is not whole, so split: either ${name} ≤ ${show(value.floor())} or ${name} ≥ ${show(value.ceil())}. Only plans that are not whole are lost.`;
}
