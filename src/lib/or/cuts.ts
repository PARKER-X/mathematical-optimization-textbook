import { type Fraction, ZERO } from "./fraction.ts";
import type { Constraint } from "./simplex.ts";

/**
 * A cut for whole numbers that are not negative, from limits of the form ≤: take each limit as often
 * as `weights` says, add them up, and round down, first the left side and then the right side.
 */
export function roundedMix(limits: Constraint[], weights: Fraction[]): { mix: Constraint; cut: Constraint } {
  if (limits.some(({ relation }) => relation !== "<=") || weights.some((weight) => weight.sign < 0)) {
    throw new Error("A mix needs limits with ≤ and weights that are not negative");
  }
  const sum = (part: (limit: Constraint) => Fraction) =>
    limits.reduce((total, limit, i) => total.plus(part(limit).times(weights[i])), ZERO);
  const coefficients = limits[0].coefficients.map((_, j) => sum((limit) => limit.coefficients[j]));
  const rhs = sum((limit) => limit.rhs);
  return {
    mix: { coefficients, relation: "<=", rhs },
    cut: { coefficients: coefficients.map((value) => value.floor()), relation: "<=", rhs: rhs.floor() },
  };
}
