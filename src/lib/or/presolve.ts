import { Fraction, ONE, ZERO } from "./fraction.ts";
import type { Constraint, LinearProgram } from "./simplex.ts";

/**
 * What a solver does to a model before the first step. Every reduction keeps the best value, and
 * the ones here also keep the variables, so the plan of the small model is a plan of the large one.
 */

/** A model on the way. `upper` is null where there is no bound, and `fixed` variables have left the rows. */
export interface Reduced {
  rows: (Constraint | null)[];
  lower: Fraction[];
  upper: (Fraction | null)[];
  fixed: boolean[];
}

export type Reduction =
  | { kind: "bound"; row: number; column: number }
  | { kind: "redundant"; row: number; most: Fraction | null; least: Fraction | null }
  | { kind: "tighter"; row: number; column: number; side: "lower" | "upper" }
  | { kind: "fixed"; column: number }
  | { kind: "at lower"; column: number }
  | { kind: "at upper"; column: number }
  | { kind: "infeasible"; row: number; most: Fraction | null; least: Fraction | null }
  | { kind: "unbounded"; column: number };

export interface Presolved {
  start: Reduced;
  steps: { move: Reduction; after: Reduced }[];
  status: "smaller" | "solved" | "infeasible" | "unbounded";
}

export function presolve(problem: LinearProgram): Presolved {
  const start: Reduced = {
    rows: problem.constraints,
    lower: problem.objective.map(() => ZERO),
    upper: problem.objective.map(() => null),
    fixed: problem.objective.map(() => false),
  };
  const steps: Presolved["steps"] = [];
  // Better bounds are worth telling only if they lead to something, so they wait here
  let waiting: Presolved["steps"] = [];
  const told = new Set<string>();
  let now = start;
  for (;;) {
    const move = reduction(problem, now) ?? tighter(now, told);
    if (!move) break;
    now = apply(now, move);
    if (move.kind === "tighter") {
      waiting.push({ move, after: now });
      continue;
    }
    steps.push(...waiting, { move, after: now });
    waiting = [];
    if (move.kind === "infeasible" || move.kind === "unbounded") return { start, steps, status: move.kind };
  }
  const end = steps.length > 0 ? steps[steps.length - 1].after : start;
  return { start, steps, status: end.fixed.every(Boolean) ? "solved" : "smaller" };
}

/** The smallest and the largest value that the left side can have within the bounds. Null means without limit. */
export function activity({ coefficients }: Constraint, { lower, upper }: Pick<Reduced, "lower" | "upper">) {
  let least: Fraction | null = ZERO;
  let most: Fraction | null = ZERO;
  coefficients.forEach((a, j) => {
    if (a.sign === 0) return;
    const ends = [a.times(lower[j]), upper[j] && a.times(upper[j]!)];
    const [low, high] = a.sign > 0 ? ends : [ends[1], ends[0]];
    least = least && low && least.plus(low);
    most = most && high && most.plus(high);
  });
  return { least: least as Fraction | null, most: most as Fraction | null };
}

function reduction(problem: LinearProgram, model: Reduced): Reduction | null {
  for (const [i, row] of model.rows.entries()) {
    if (!row) continue;
    const { least, most } = activity(row, model);
    const above = least !== null && least.compare(row.rhs) > 0;
    const below = most !== null && most.compare(row.rhs) < 0;
    if ((row.relation !== ">=" && above) || (row.relation !== "<=" && below)) return { kind: "infeasible", row: i, least, most };
    const neverAbove = most !== null && most.compare(row.rhs) <= 0;
    const neverBelow = least !== null && least.compare(row.rhs) >= 0;
    if ((row.relation === ">=" || neverAbove) && (row.relation === "<=" || neverBelow)) return { kind: "redundant", row: i, least, most };
    const used = row.coefficients.flatMap((a, j) => (a.sign !== 0 ? [j] : []));
    if (used.length === 1) return { kind: "bound", row: i, column: used[0] };
  }
  for (const [j, cost] of problem.objective.entries()) {
    if (model.fixed[j]) continue;
    if (model.upper[j]?.equals(model.lower[j])) return { kind: "fixed", column: j };
    const good = problem.goal === "max" ? cost.sign : -cost.sign;
    // Whether some row could stop the variable on its way up, or on its way down
    const stops = (way: 1 | -1) =>
      model.rows.some((row) => row && row.coefficients[j].sign !== 0 && (row.relation === "=" || (row.relation === "<=") === (row.coefficients[j].sign === way)));
    if (good <= 0 && !stops(-1)) return { kind: "at lower", column: j };
    if (good > 0 && !stops(1)) return { kind: model.upper[j] ? "at upper" : "unbounded", column: j };
  }
  return null;
}

/** The first bound that a row makes tighter. Each row may do this once for each side of a variable, so it ends. */
function tighter(model: Reduced, told: Set<string>): Reduction | null {
  for (const [i, row] of model.rows.entries()) {
    if (!row) continue;
    for (const [j, a] of row.coefficients.entries()) {
      for (const side of a.sign === 0 ? [] : (["upper", "lower"] as const)) {
        if (told.has(`${i} ${j} ${side}`)) continue;
        const better = implied(row, j, side, model);
        const old = model[side][j];
        if (!better || (old && better.compare(old) * (side === "upper" ? -1 : 1) <= 0)) continue;
        told.add(`${i} ${j} ${side}`);
        return { kind: "tighter", row: i, column: j, side };
      }
    }
  }
  return null;
}

/** The bound that a row puts on one variable when all others help as much as they can. */
export function implied(row: Constraint, j: number, side: "lower" | "upper", model: Pick<Reduced, "lower" | "upper">): Fraction | null {
  const a = row.coefficients[j];
  const rest = { ...row, coefficients: row.coefficients.map((one, k) => (k === j ? ZERO : one)) };
  const { least, most } = activity(rest, model);
  // a·x ≤ b − least, and a·x ≥ b − most
  const fromAbove = (side === "upper") === a.sign > 0;
  if (row.relation === (fromAbove ? ">=" : "<=")) return null;
  const others = fromAbove ? least : most;
  return others && row.rhs.minus(others).over(a);
}

function apply(model: Reduced, move: Reduction): Reduced {
  if (move.kind === "infeasible" || move.kind === "unbounded") return model;
  if (move.kind === "redundant") return { ...model, rows: model.rows.with(move.row, null) };
  const { column: j } = move;
  if (move.kind === "tighter") {
    const better = implied(model.rows[move.row]!, j, move.side, model)!;
    return { ...model, [move.side]: (model[move.side] as (Fraction | null)[]).with(j, better) };
  }
  if (move.kind === "bound") {
    const row = model.rows[move.row]!;
    const [low, high] = (["lower", "upper"] as const).map((side) => implied(row, j, side, model));
    return {
      ...model,
      rows: model.rows.with(move.row, null),
      lower: low && low.compare(model.lower[j]) > 0 ? model.lower.with(j, low) : model.lower,
      upper: high && (!model.upper[j] || high.compare(model.upper[j]!) < 0) ? model.upper.with(j, high) : model.upper,
    };
  }
  // The variable has one value left, which goes to the right-hand sides
  const value = move.kind === "at upper" ? model.upper[j]! : model.lower[j];
  return {
    rows: model.rows.map((row) => row && { ...row, coefficients: row.coefficients.with(j, ZERO), rhs: row.rhs.minus(row.coefficients[j].times(value)) }),
    lower: model.lower.with(j, value),
    upper: model.upper.with(j, value),
    fixed: model.fixed.with(j, true),
  };
}

/** The small model as an ordinary problem, in all variables of the large one. */
export function asProblem(problem: LinearProgram, { rows, lower, upper }: Reduced): LinearProgram {
  const only = (j: number) => problem.objective.map((_, k) => (k === j ? ONE : ZERO));
  const bounds = problem.objective.flatMap((_, j): Constraint[] => [
    ...(lower[j].sign !== 0 ? [{ coefficients: only(j), relation: ">=" as const, rhs: lower[j] }] : []),
    ...(upper[j] ? [{ coefficients: only(j), relation: "<=" as const, rhs: upper[j]! }] : []),
  ]);
  return { ...problem, constraints: [...rows.filter((row) => row !== null), ...bounds] };
}
