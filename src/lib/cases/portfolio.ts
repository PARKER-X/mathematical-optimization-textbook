import { solveLinearSystem } from "../or/smooth.ts";

/** Case study 7: the least risky mix of four assets that still earns the target return. */

export const ASSETS = [
  { name: "Bonds", mean: 0.07 },
  { name: "Value", mean: 0.11 },
  { name: "Growth", mean: 0.14 },
  { name: "Tech", mean: 0.18 },
];
export const COVARIANCE = [
  [0.015, 0.003, 0.002, 0.001],
  [0.003, 0.035, 0.01, 0.008],
  [0.002, 0.01, 0.06, 0.02],
  [0.001, 0.008, 0.02, 0.095],
];
const TOLERANCE = 1e-7;

export interface Portfolio {
  weights: number[];
  expected: number;
  deviation: number;
}

/**
 * Tries every active set: each weight is 0, at the cap or free, and the target return binds or does not. The KKT
 * conditions of one such set are linear equations. The best solution that keeps all limits is the optimum, because
 * the problem is convex. Null if no mix reaches the target.
 */
export function solvePortfolio(target: number, cap: number): Portfolio | null {
  const means = ASSETS.map(({ mean }) => mean);
  let best: Portfolio | null = null;
  for (let set = 0; set < 3 ** 4; set++) {
    const state = means.map((_, i) => Math.floor(set / 3 ** i) % 3);
    const free = means.map((_, i) => i).filter((i) => state[i] === 2);
    const fixed = state.map((one) => (one === 1 ? cap : 0));
    for (const targetBinds of free.length ? [false, true] : [false]) {
      const weights = [...fixed];
      if (free.length) {
        // One row for each free weight, then the budget and, if it binds, the target
        const limits = targetBinds ? [means.map(() => 1), means] : [means.map(() => 1)];
        const matrix = [
          ...free.map((i) => [...free.map((j) => COVARIANCE[i][j]), ...limits.map((row) => row[i])]),
          ...limits.map((row) => [...free.map((j) => row[j]), ...limits.map(() => 0)]),
        ];
        const rhs = [...free.map((i) => -product(COVARIANCE[i], fixed)), ...limits.map((row, i) => [1, target][i] - product(row, fixed))];
        const solution = solveLinearSystem(matrix, rhs);
        if (!solution) continue;
        free.forEach((i, k) => (weights[i] = Math.abs(solution[k]) < 1e-8 ? 0 : solution[k]));
      }
      const expected = product(means, weights);
      if (Math.abs(weights.reduce((a, b) => a + b) - 1) > TOLERANCE || expected < target - TOLERANCE) continue;
      if (weights.some((weight) => weight < -TOLERANCE || weight > cap + TOLERANCE)) continue;
      const deviation = Math.sqrt(product(weights, COVARIANCE.map((row) => product(row, weights))));
      if (!best || deviation < best.deviation) best = { weights, expected, deviation };
    }
  }
  return best;
}

/** The most that any mix can earn: the best assets, each up to the cap */
export function highestReturn(cap: number) {
  let left = 1;
  return ASSETS.toSorted((a, b) => b.mean - a.mean).reduce((sum, { mean }) => {
    const weight = Math.min(cap, left);
    left -= weight;
    return sum + weight * mean;
  }, 0);
}

/** How much each asset swings when it is held alone */
export function deviationAlone(asset: number) {
  return Math.sqrt(COVARIANCE[asset][asset]);
}

function product(a: number[], b: number[]) {
  return a.reduce((sum, value, i) => sum + value * b[i], 0);
}
