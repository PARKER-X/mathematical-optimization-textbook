import { Fraction, type Numeric, ONE, ZERO } from "./fraction.ts";
import { type LinearProgram, simplex } from "./simplex.ts";

/**
 * How the best value of a linear program depends on one right-hand side. The curve is made of
 * straight pieces, and the slope of a piece is the shadow price that holds along it.
 */
export interface CurvePoint {
  at: Fraction;
  value: Fraction;
  x: Fraction[];
}

/** The ends and corners of the curve. Empty if nothing in the range is feasible, null if the problem is unbounded. */
export function valueCurve(problem: LinearProgram, row: number, from: Numeric, to: Numeric): CurvePoint[] | null {
  const range = feasibleRange(problem, row, Fraction.of(from), Fraction.of(to));
  if (!range) return [];
  const [low, high] = range.map((at) => ({ at, ...solveAt(problem, row, at) }));
  if (low.status === "unbounded") return null;

  // At any point the price gives a line that touches the curve there and is on its outer side
  // everywhere. Where two such lines meet, either the curve has a corner, or it is still
  // inside and its own line there splits the range in two.
  type Touch = typeof low;
  const lineAt = (touch: Touch, at: Fraction) => touch.value!.plus(touch.prices![row].times(at.minus(touch.at)));
  const between = (left: Touch, right: Touch): Touch[] => {
    if (lineAt(left, right.at).equals(right.value!) || lineAt(right, left.at).equals(left.value!)) return [];
    const rise = lineAt(right, left.at).minus(left.value!);
    const at = left.at.plus(rise.over(left.prices![row].minus(right.prices![row])));
    const middle = { at, ...solveAt(problem, row, at) };
    if (middle.value!.equals(lineAt(left, at))) return [middle];
    return [...between(left, middle), middle, ...between(middle, right)];
  };

  const touches = low.at.equals(high.at) ? [low] : [low, ...between(low, high), high];
  const points = touches.map(({ at, value, x }) => ({ at, value: value!, x: x! }));
  // A split can land in the middle of a straight piece. Keep only the corners.
  return points.filter((_, i) => i === 0 || i === points.length - 1 || !slope(points, i - 1).equals(slope(points, i)));
}

/** The slope of the piece that starts at point i. */
export function slope(points: CurvePoint[], i: number): Fraction {
  return points[i + 1].value.minus(points[i].value).over(points[i + 1].at.minus(points[i].at));
}

/** What the next unit of a right-hand side adds, and how far that price holds. */
export interface Piece {
  price: Fraction;
  /** Null when the price holds for ever. */
  until: Fraction | null;
}

/**
 * The price of having more and of having less of one right-hand side. At a corner of the curve
 * they differ. A price is null if going that way makes the problem infeasible at once.
 */
export function shadowPrices(problem: LinearProgram, row: number): { more: Piece | null; less: Piece | null } | null {
  if (simplex(problem).status !== "optimal") return null;
  const here = problem.constraints[row].rhs;

  function look(way: 1 | -1): Piece | null {
    const last = priceFarAway(problem, row, way);
    for (let distance = here.abs().plus(1); ; distance = distance.times(2)) {
      const far = here.plus(distance.times(way));
      const points = way > 0 ? valueCurve(problem, row, here, far)! : valueCurve(problem, row, far, here)!;
      if (points.length === 1) return null;
      const next = way > 0 ? points[1] : points[points.length - 2];
      const price = slope(points, way > 0 ? 0 : points.length - 2);
      // The slope only ever changes in one direction, so once it is the last one it stays
      if (last?.equals(price)) return { price, until: null };
      if (!next.at.equals(far)) return { price, until: next.at };
    }
  }

  return { more: look(1), less: look(-1) };
}

/**
 * The slope of the curve far away from here, or null if the problem becomes infeasible. When one
 * right-hand side is huge the others hardly matter, so set them to zero and this one to one unit.
 */
function priceFarAway(problem: LinearProgram, row: number, way: 1 | -1): Fraction | null {
  const constraints = problem.constraints.map((c, i) => ({ ...c, rhs: i === row ? ONE.times(way) : ZERO }));
  return simplex({ ...problem, constraints }).value?.times(way) ?? null;
}

function solveAt(problem: LinearProgram, row: number, rhs: Fraction) {
  return simplex({ ...problem, constraints: problem.constraints.map((c, i) => (i === row ? { ...c, rhs } : c)) });
}

/** The part of a range of right-hand sides that has a feasible plan, or null if there is none. */
function feasibleRange(problem: LinearProgram, row: number, from: Fraction, to: Fraction): [Fraction, Fraction] | null {
  // One more variable: how far the right-hand side is above `from`
  const moving = (goal: "min" | "max"): LinearProgram => ({
    goal,
    objective: [...problem.objective.map(() => ZERO), ONE],
    constraints: [
      ...problem.constraints.map(({ coefficients, relation, rhs }, i) => ({
        coefficients: [...coefficients, i === row ? ONE.negated() : ZERO],
        relation,
        rhs: i === row ? from : rhs,
      })),
      { coefficients: [...problem.objective.map(() => ZERO), ONE], relation: "<=", rhs: to.minus(from) },
    ],
    names: [...problem.names, "moved"],
  });
  const lowest = simplex(moving("min"));
  if (lowest.status !== "optimal") return null;
  return [from.plus(lowest.value!), from.plus(simplex(moving("max")).value!)];
}
