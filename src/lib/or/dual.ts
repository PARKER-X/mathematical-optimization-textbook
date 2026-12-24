import { dot, Fraction, sum, ZERO } from "./fraction.ts";
import { type Constraint, type LinearProgram, type Relation, simplex, type Solution } from "./simplex.ts";

/** The dual of a linear program, and what a plan and prices prove about each other. */

/** Which values a variable may take. */
export type Sign = ">=0" | "<=0" | "free";

/** A linear program whose variables need not be zero or more. */
export interface SignedProgram extends LinearProgram {
  signs: Sign[];
}

export function signed(problem: LinearProgram, signs: Sign[] = problem.names.map(() => ">=0")): SignedProgram {
  return { ...problem, signs };
}

/**
 * One price per constraint and one constraint per variable. In a maximization the prices must give a ceiling:
 * a limit <= may only be added to it with a price of zero or more, a limit >= with zero or less, and an
 * equation with any price. What a variable costs at these prices must be at least what it brings if the variable is
 * zero or more, at most that if it is zero or less, and the same if it may be anything. A minimization
 * needs a floor, so every one of these signs turns around.
 */
export function dualOf({ goal, objective, constraints, names, signs }: SignedProgram): SignedProgram {
  const letter = names.every((name) => /^y\d*$/.test(name)) ? "x" : "y";
  const natural: Relation = goal === "max" ? "<=" : ">=";
  return {
    goal: goal === "max" ? "min" : "max",
    objective: constraints.map(({ rhs }) => rhs),
    names: constraints.map((_, i) => `${letter}${i + 1}`),
    signs: constraints.map(({ relation }) => (relation === "=" ? "free" : relation === natural ? ">=0" : "<=0")),
    constraints: names.map((_, j): Constraint => ({
      coefficients: constraints.map(({ coefficients }) => coefficients[j]),
      relation: signs[j] === "free" ? "=" : (signs[j] === ">=0") === (goal === "max") ? ">=" : "<=",
      rhs: objective[j],
    })),
  };
}

/** Solves by writing a variable that may be negative as the difference of two that may not. */
export function solveSigned(problem: SignedProgram): Omit<Solution, "columns" | "steps"> {
  const parts = problem.signs.flatMap((sign, j) => (sign === "free" ? [[j, 1], [j, -1]] : [[j, sign === ">=0" ? 1 : -1]]));
  const split = (row: Fraction[]) => parts.map(([j, factor]) => row[j].times(factor));
  const join = (values: Fraction[] | null) =>
    values && problem.names.map((_, j) => sum(parts.map(([owner, factor], k) => (owner === j ? values[k].times(factor) : ZERO))));

  const { status, x, value, prices, direction, proof } = simplex({
    goal: problem.goal,
    objective: split(problem.objective),
    names: parts.map((_, k) => `v${k}`),
    constraints: problem.constraints.map((constraint) => ({ ...constraint, coefficients: split(constraint.coefficients) })),
  });
  return { status, x: join(x), value, prices, direction: join(direction), proof };
}

export function hasSign(value: Fraction, sign: Sign) {
  return sign === "free" || value.sign === 0 || (value.sign > 0) === (sign === ">=0");
}

/** Which constraints and which signs a point breaks. */
export function broken({ constraints, signs }: SignedProgram, point: Fraction[]) {
  return {
    constraints: constraints.flatMap(({ coefficients, relation, rhs }, i) => {
      const order = dot(coefficients, point).compare(rhs);
      return (relation === "=" ? order === 0 : relation === "<=" ? order <= 0 : order >= 0) ? [] : [i];
    }),
    signs: point.flatMap((value, j) => (hasSign(value, signs[j]) ? [] : [j])),
  };
}

export interface Gap {
  /** What the prices say minus what the plan reaches, turned so that it is zero or more if both are allowed */
  total: Fraction;
  /** For each constraint, what is left of it times its price */
  constraints: { left: Fraction; price: Fraction; part: Fraction }[];
  /** For each variable, what it costs at these prices beyond what it brings, times its amount */
  variables: { loss: Fraction; amount: Fraction; part: Fraction }[];
}

/** Splits the distance between a plan and prices into one part per constraint and one per variable. The parts always add up to it. */
export function gapOf({ goal, objective, constraints }: LinearProgram, plan: Fraction[], prices: Fraction[]): Gap {
  const turn = (value: Fraction) => (goal === "max" ? value : value.negated());
  const rows = constraints.map(({ coefficients, rhs }, i) => {
    const left = rhs.minus(dot(coefficients, plan));
    return { left, price: prices[i], part: turn(left.times(prices[i])) };
  });
  const columns = objective.map((c, j) => {
    const loss = dot(constraints.map(({ coefficients }) => coefficients[j]), prices).minus(c);
    return { loss, amount: plan[j], part: turn(loss.times(plan[j])) };
  });
  return {
    total: turn(dot(constraints.map(({ rhs }) => rhs), prices).minus(dot(objective, plan))),
    constraints: rows,
    variables: columns,
  };
}
