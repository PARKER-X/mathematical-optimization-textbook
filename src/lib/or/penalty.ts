import { costCurve, type CostPiece } from "./cost-curve.ts";
import { Fraction, ONE, ZERO } from "./fraction.ts";
import type { LinearProgram } from "./simplex.ts";

/**
 * The big-M method: what is missing in a limit may stay missing, but every missing unit costs M.
 */

export interface Penalized {
  /** The problem with one more variable for each limit that gets one in phase one. Their cost is still zero. */
  problem: LinearProgram;
  /** The limits that have such a variable */
  rows: number[];
  /** What one unit of M adds to the cost of each variable */
  direction: Fraction[];
}

export function penalized(problem: LinearProgram): Penalized {
  const rows = problem.constraints.flatMap(({ relation, rhs }, i) => (relation === "=" || (relation === ">=" && rhs.sign > 0) || (relation === "<=" && rhs.sign < 0) ? [i] : []));
  return {
    rows,
    direction: [...problem.names.map(() => ZERO), ...rows.map(() => (problem.goal === "min" ? ONE : ONE.negated()))],
    problem: {
      goal: problem.goal,
      names: [...problem.names, ...rows.map((i) => `a${i + 1}`)],
      objective: [...problem.objective, ...rows.map(() => ZERO)],
      constraints: problem.constraints.map((one, i) => ({
        ...one,
        coefficients: [...one.coefficients, ...rows.map((row) => (row !== i ? ZERO : one.rhs.sign < 0 ? ONE.negated() : ONE))],
      })),
    },
  };
}

/** The best plans from M = 0 to a very large M, or null if there is no best plan at one of the two ends. */
export function penaltyCurve({ problem, direction }: Penalized, largest: Fraction = Fraction.of(1_000_000)): CostPiece[] | null {
  return costCurve(problem, direction, ZERO, largest);
}
