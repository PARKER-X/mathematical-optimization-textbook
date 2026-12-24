import { dot, Fraction } from "./fraction.ts";
import { type LinearProgram, simplex } from "./simplex.ts";

/**
 * How the best value and the best plan change when the objective changes along a line: objective + t × direction.
 * Between two values of t the best plan stays the same, so the value is made of straight pieces.
 */

export interface CostPiece {
  from: Fraction;
  to: Fraction;
  /** A plan that is best on the whole piece */
  x: Fraction[];
  /** How much the value changes for each unit of t */
  slope: Fraction;
}

/** The best value when t is as given, and a plan that reaches it. */
export function withCost(problem: LinearProgram, direction: Fraction[], t: Fraction) {
  return simplex({ ...problem, objective: problem.objective.map((value, j) => value.plus(direction[j].times(t))) });
}

/** The pieces from left to right, or null if there is no best plan at one of the two ends. */
export function costCurve(problem: LinearProgram, direction: Fraction[], from: Fraction, to: Fraction): CostPiece[] | null {
  const best = (t: Fraction) => {
    const { status, x } = withCost(problem, direction, t);
    return status === "optimal" ? { t, x: x! } : null;
  };
  type Best = NonNullable<ReturnType<typeof best>>;
  const value = ({ x }: Best, t: Fraction) => dot(problem.objective, x).plus(dot(direction, x).times(t));

  /** The plans on the way from one best plan to another, with the value of t where each one starts. */
  const between = (a: Best, b: Best): Best[] => {
    if (value(a, b.t).equals(value(b, b.t))) return [a];
    if (value(b, a.t).equals(value(a, a.t))) return [{ ...b, t: a.t }];
    // Where the two plans are equally good. If no third plan is better there, the best plan changes only once.
    const slopes = dot(direction, a.x).minus(dot(direction, b.x));
    const t = dot(problem.objective, b.x).minus(dot(problem.objective, a.x)).over(slopes);
    const middle = best(t)!;
    if (value(middle, t).equals(value(a, t))) return [a, { ...b, t }];
    return [...between(a, middle), ...between(middle, b)];
  };

  const ends = [best(from), best(to)];
  if (!ends[0] || !ends[1]) return null;
  const pieces: CostPiece[] = [];
  for (const { t, x } of between(ends[0], ends[1])) {
    const slope = dot(direction, x);
    const last = pieces[pieces.length - 1];
    if (last?.slope.equals(slope)) continue;
    if (last) last.to = t;
    pieces.push({ from: t, to, x, slope });
  }
  return pieces;
}
