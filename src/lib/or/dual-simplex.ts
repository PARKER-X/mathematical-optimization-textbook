import { atBasis, type AtBasis, equations } from "./basis.ts";
import { type Fraction } from "./fraction.ts";
import { isTurned, type LinearProgram, type Solution } from "./simplex.ts";

/**
 * The dual simplex method. It starts from the best basis of a problem whose right-hand sides have changed since.
 * The reduced costs do not notice such a change, so only basic variables below zero have to be repaired.
 */

export interface Repair extends AtBasis {
  /** `leaving` is a row and `entering` a column. The ratios are the costs of raising the leaving variable by one, for each column that can. */
  move: { kind: "pivot"; leaving: number; entering: number; ratios: (Fraction | null)[] } | { kind: "optimal" } | { kind: "infeasible"; row: number };
}

/** The steps from the old best basis to the new one, or null if the old problem has none or a constraint that repeats others. */
export function restart(old: LinearProgram, solution: Solution, rhs: Fraction[]): Repair[] | null {
  if (solution.status !== "optimal") return null;
  const usable = solution.columns.map(({ kind }) => kind !== "artificial");
  let basis = solution.steps[solution.steps.length - 1].basis;
  if (basis.some((j) => !usable[j])) return null;
  // If the simplex method turned a row around, the new right-hand side is turned too
  const b = rhs.map((value, i) => (isTurned(old.constraints[i]) ? value.negated() : value));
  const system = { ...equations(old, solution), b };

  const steps: Repair[] = [];
  for (;;) {
    const now = atBasis(system, basis)!;
    // The first variable in both choices, as in Bland's rule, so that the method always ends
    const low = basis.filter((_, i) => now.rhs[i].sign < 0);
    if (low.length === 0) return [...steps, { ...now, move: { kind: "optimal" } }];
    const leaving = basis.indexOf(Math.min(...low));
    const ratios = now.rows[leaving].map((value, j) => (usable[j] && value.sign < 0 ? now.reducedCosts[j].over(value).abs() : null));
    let entering = -1;
    ratios.forEach((ratio, j) => {
      if (ratio && (entering < 0 || ratio.compare(ratios[entering]!) < 0)) entering = j;
    });
    if (entering < 0) return [...steps, { ...now, move: { kind: "infeasible", row: leaving } }];
    steps.push({ ...now, move: { kind: "pivot", leaving, entering, ratios } });
    basis = basis.map((j, i) => (i === leaving ? entering : j));
  }
}

/** The values of the problem's own variables. */
export function planAt({ basis, rhs }: Pick<AtBasis, "basis" | "rhs">, zero: Fraction, variables: number): Fraction[] {
  return Array.from({ length: variables }, (_, j) => (basis.includes(j) ? rhs[basis.indexOf(j)] : zero));
}
