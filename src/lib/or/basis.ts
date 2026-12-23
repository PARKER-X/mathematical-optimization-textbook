import { dot, type Fraction, ONE, ZERO } from "./fraction.ts";
import type { LinearProgram, Solution, Step } from "./simplex.ts";

/**
 * Everything a step of the simplex method needs, worked out from the original equations and the list of
 * basic variables alone. The tableau reaches the same numbers by row operations, so each checks the other.
 */

export interface AtBasis {
  basis: number[];
  /** The columns of the basic variables, and the inverse of that matrix */
  B: Fraction[][];
  inverse: Fraction[][];
  /** The values of the basic variables: inverse · b */
  rhs: Fraction[];
  /** What one unit of each right-hand side is worth: basic costs · inverse */
  prices: Fraction[];
  /** inverse · A: how the basic variables answer to every other one */
  rows: Fraction[][];
  reducedCosts: Fraction[];
  value: Fraction;
}

/** The equations A x = b with their slack columns, as the method starts with them, and the cost of every column. */
export function equations(problem: LinearProgram, solution: Solution, phase: 1 | 2 = 2) {
  const { rows, rhs } = solution.steps[0];
  const costs = solution.columns.map(({ kind }, j) =>
    phase === 1 ? (kind === "artificial" ? ONE : ZERO) : (problem.objective[j] ?? ZERO)
  );
  return { A: rows, b: rhs, costs };
}

/** Null if the columns do not form a basis. */
export function atBasis({ A, b, costs }: ReturnType<typeof equations>, basis: number[]): AtBasis | null {
  const B = A.map((row) => basis.map((j) => row[j]));
  const inverse = invert(B);
  if (!inverse) return null;
  const basic = basis.map((j) => costs[j]);
  const prices = inverse.map((_, k) => dot(basic, inverse.map((row) => row[k])));
  const column = (j: number) => A.map((row) => row[j]);
  const rhs = inverse.map((row) => dot(row, b));
  return {
    basis,
    B,
    inverse,
    rhs,
    prices,
    rows: inverse.map((row) => costs.map((_, j) => dot(row, column(j)))),
    reducedCosts: costs.map((c, j) => c.minus(dot(prices, column(j)))),
    value: dot(basic, rhs),
  };
}

/** The same step of the method in matrix form. */
export function matrixForm(problem: LinearProgram, solution: Solution, { phase, basis }: Step): AtBasis {
  return atBasis(equations(problem, solution, phase), basis)!;
}

/** How far a variable can grow from zero before each basic variable runs out. Null where it never does. */
export function ratios({ rows, rhs }: Pick<AtBasis, "rows" | "rhs">, entering: number): (Fraction | null)[] {
  return rows.map((row, i) => (row[entering].sign > 0 ? rhs[i].over(row[entering]) : null));
}

/** The first row to run out. On a tie, the variable that comes first, as in the simplex method. */
export function firstToRunOut(state: Pick<AtBasis, "rows" | "rhs" | "basis">, entering: number): number | null {
  let first: number | null = null;
  const all = ratios(state, entering);
  all.forEach((ratio, i) => {
    if (!ratio) return;
    const order = first === null ? -1 : ratio.compare(all[first]!) || state.basis[i] - state.basis[first];
    if (order < 0) first = i;
  });
  return first;
}

function invert(matrix: Fraction[][]): Fraction[][] | null {
  const size = matrix.length;
  const rows = matrix.map((row, i) => [...row, ...row.map((_, j) => (i === j ? ONE : ZERO))]);
  for (let column = 0; column < size; column++) {
    const found = rows.findIndex((row, i) => i >= column && row[column].sign !== 0);
    if (found < 0) return null;
    [rows[column], rows[found]] = [rows[found], rows[column]];
    const pivot = rows[column][column];
    rows[column] = rows[column].map((value) => value.over(pivot));
    rows.forEach((row, i) => {
      const factor = row[column];
      if (i === column || factor.sign === 0) return;
      rows[i] = row.map((value, j) => value.minus(factor.times(rows[column][j])));
    });
  }
  return rows.map((row) => row.slice(size));
}
