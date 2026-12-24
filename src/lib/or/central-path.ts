import { solveLinearSystem, type Vector } from "./smooth.ts";
import { corners } from "./plane.ts";
import type { LinearProgram } from "./simplex.ts";

/**
 * The central path of a problem with inequalities: for each barrier parameter mu, the point where the objective plus
 * mu times the logarithm of every distance to a limit is best. Numbers are ordinary floating-point numbers here.
 */

interface Limit {
  normal: Vector;
  offset: number;
}

/** Every limit as normal · x + offset ≥ 0, the ones for the signs of the variables last. */
function limitsOf({ constraints, names }: LinearProgram): Limit[] {
  return [
    ...constraints.map(({ coefficients, relation, rhs }) => {
      const sign = relation === "<=" ? -1 : 1;
      return { normal: coefficients.map((value) => sign * value.toNumber()), offset: -sign * rhs.toNumber() };
    }),
    ...names.map((_, j) => ({ normal: names.map((_, k) => (k === j ? 1 : 0)), offset: 0 })),
  ];
}

const inner = (a: Vector, b: Vector) => a.reduce((total, value, j) => total + value * b[j], 0);

/** One point for each mu, which must fall from one to the next. Null if there is an equation or the region has no inside. */
export function centralPath(problem: LinearProgram, mus: number[]): Vector[] | null {
  if (problem.constraints.some(({ relation }) => relation === "=")) return null;
  const limits = limitsOf(problem);
  const sign = problem.goal === "max" ? -1 : 1;
  const cost = problem.objective.map((value) => sign * value.toNumber());
  const found = corners(problem).map((point) => point.map((value) => value.toNumber()));
  if (found.length === 0) return null;
  // Between the corners, and a little further out in case the region is open or has a single corner
  const middle = found[0].map((_, j) => found.reduce((total, point) => total + point[j], 0) / found.length);
  const size = Math.max(1, ...middle);
  const tries = [middle, ...[0.1, 1].flatMap((far) => [[far, far], [far, 0], [0, far]].map(([a, b]) => [middle[0] + a * size, middle[1] + b * size]))];
  const distances = (x: Vector) => limits.map(({ normal, offset }) => inner(normal, x) + offset);
  let x = tries.find((point) => distances(point).every((distance) => distance > 1e-9 * size));
  if (!x) return null;

  const value = (point: Vector, mu: number) => {
    const all = distances(point);
    return all.some((distance) => distance <= 0) ? Infinity : inner(cost, point) - mu * all.reduce((total, distance) => total + Math.log(distance), 0);
  };
  const path: Vector[] = [];
  for (const mu of mus) {
    for (let round = 0; round < 60; round++) {
      const all = distances(x);
      const gradient = cost.map((c, j) => c - mu * limits.reduce((total, { normal }, i) => total + normal[j] / all[i], 0));
      const curvature = cost.map((_, j) => cost.map((_, k) => mu * limits.reduce((total, { normal }, i) => total + (normal[j] * normal[k]) / all[i] ** 2, 0)));
      const step = solveLinearSystem(curvature, gradient.map((one) => -one));
      if (!step) break;
      const gain = -inner(gradient, step);
      if (gain < 1e-12 * Math.max(1, mu)) break;
      let length = 1;
      const here = value(x, mu);
      const from: Vector = x;
      while (length > 1e-12 && value(from.map((one, j) => one + length * step[j]), mu) > here - 0.25 * length * gain) length /= 2;
      x = from.map((one, j) => one + length * step[j]);
    }
    path.push(x);
  }
  return path;
}
