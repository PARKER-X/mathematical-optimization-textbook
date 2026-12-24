import { broken, type SignedProgram } from "./dual.ts";
import { dot, Fraction, ONE, sum, ZERO } from "./fraction.ts";
import type { Constraint } from "./simplex.ts";

/**
 * Any linear program as equations in variables that are zero or more. It keeps every step on the way, and
 * how to read the original variables off an answer.
 */

/** An original variable is `start` plus the sum of factor times column. */
export interface Origin {
  start: Fraction;
  parts: { column: number; factor: Fraction }[];
}

export type Rule = "given" | "shift" | "turn" | "split" | "slack";

export interface Conversion {
  rule: Rule;
  /** What was changed: variables for shift, turn and split, constraints for slack */
  changed: { index: number; name: string; into: string[]; by?: Fraction }[];
  program: SignedProgram;
  /** Part of the objective that no longer depends on anything */
  constant: Fraction;
  origins: Origin[];
}

/**
 * The steps that are needed, the first being the problem itself. The program of the last one is in standard form.
 * Without shifting, a lower limit on one variable stays a limit like the others.
 */
export function toStandardForm(problem: SignedProgram, { shifting = true } = {}): Conversion[] {
  const start: Conversion = {
    rule: "given",
    changed: [],
    program: problem,
    constant: ZERO,
    origins: problem.names.map((_, j) => ({ start: ZERO, parts: [{ column: j, factor: ONE }] })),
  };
  return [...(shifting ? [shift] : []), turn, split, slack].reduce((steps, rule) => {
    const next = rule(steps[steps.length - 1]);
    return next.changed.length ? [...steps, next] : steps;
  }, [start]);
}

/** The value of each original variable at a point of the converted problem. */
export function readBack({ origins }: Conversion, point: Fraction[]): Fraction[] {
  return origins.map(({ start, parts }) => start.plus(sum(parts.map(({ column, factor }) => factor.times(point[column])))));
}

/** A lower limit on one variable alone becomes its new zero, and the limit is no longer needed. */
function shift(from: Conversion): Conversion {
  const { program } = from;
  const lowest = new Map<number, Fraction>();
  const constraints = program.constraints.filter(({ coefficients, relation, rhs }) => {
    const used = coefficients.flatMap((value, j) => (value.sign === 0 ? [] : [j]));
    if (used.length !== 1 || relation === "=") return true;
    const [j] = used;
    const from = rhs.over(coefficients[j]);
    if ((relation === ">=") !== coefficients[j].sign > 0) return true; // An upper limit
    if (program.signs[j] === "<=0" || (program.signs[j] === ">=0" && from.sign <= 0)) return true;
    if (!lowest.has(j) || from.compare(lowest.get(j)!) > 0) lowest.set(j, from);
    return false;
  });
  const by = program.names.map((_, j) => lowest.get(j) ?? ZERO);
  const names = program.names.map((name, j) => (lowest.has(j) ? `${name}′` : name));
  return {
    rule: "shift",
    changed: [...lowest].sort(([a], [b]) => a - b).map(([index, by]) => ({ index, name: program.names[index], into: [names[index]], by })),
    program: {
      ...program,
      names,
      signs: program.signs.map((sign, j) => (lowest.has(j) ? ">=0" : sign)),
      constraints: constraints.map((one) => ({ ...one, rhs: one.rhs.minus(dot(one.coefficients, by)) })),
    },
    constant: from.constant.plus(dot(program.objective, by)),
    origins: from.origins.map((origin, j) => ({ ...origin, start: by[j] })),
  };
}

/** Replaces each variable by one or two that are zero or more: `into` says with which names and factors. */
function replace(from: Conversion, rule: Rule, into: (name: string, j: number) => { name: string; factor: Fraction }[] | null): Conversion {
  const { program } = from;
  const changed: Conversion["changed"] = [];
  const parts = program.names.flatMap((name, j) => {
    const found = into(name, j);
    if (found) changed.push({ index: j, name, into: found.map((part) => part.name) });
    return (found ?? [{ name, factor: ONE }]).map((part) => ({ ...part, owner: j }));
  });
  const wide = (row: Fraction[]) => parts.map(({ owner, factor }) => row[owner].times(factor));
  return {
    ...from,
    rule,
    changed,
    program: {
      goal: program.goal,
      objective: wide(program.objective),
      constraints: program.constraints.map((one) => ({ ...one, coefficients: wide(one.coefficients) })),
      names: parts.map(({ name }) => name),
      signs: parts.map(({ owner }) => (changed.some(({ index }) => index === owner) ? ">=0" : program.signs[owner])),
    },
    origins: from.origins.map(({ start, parts: old }) => ({
      start,
      parts: old.flatMap((before) => parts.flatMap(({ owner, factor }, column) => (owner === before.column ? [{ column, factor: before.factor.times(factor) }] : []))),
    })),
  };
}

const turn = (from: Conversion) =>
  replace(from, "turn", (name, j) => (from.program.signs[j] === "<=0" ? [{ name: `${name}⁻`, factor: ONE.negated() }] : null));

const split = (from: Conversion) =>
  replace(from, "split", (name, j) =>
    from.program.signs[j] === "free" ? [{ name: `${name}⁺`, factor: ONE }, { name: `${name}⁻`, factor: ONE.negated() }] : null
  );

/** Each inequality gets a variable for the difference of its two sides. */
function slack(from: Conversion): Conversion {
  const { program } = from;
  const changed = program.constraints.flatMap(({ relation }, index) =>
    relation === "=" ? [] : [{ index, name: `limit ${index + 1}`, into: [`${relation === "<=" ? "s" : "e"}${index + 1}`] }]
  );
  return {
    ...from,
    rule: "slack",
    changed,
    program: {
      ...program,
      objective: [...program.objective, ...changed.map(() => ZERO)],
      constraints: program.constraints.map((one, i): Constraint => ({
        coefficients: [...one.coefficients, ...changed.map(({ index }) => (index !== i ? ZERO : one.relation === "<=" ? ONE : ONE.negated()))],
        relation: "=",
        rhs: one.rhs,
      })),
      names: [...program.names, ...changed.map(({ into }) => into[0])],
      signs: [...program.signs, ...changed.map(() => ">=0" as const)],
    },
  };
}

export interface BasicSolution {
  /** The columns that were chosen, from left to right */
  basis: number[];
  /** Every variable, or null if the columns are not independent */
  x: Fraction[] | null;
  feasible: boolean;
  value: Fraction | null;
}

/** Every way to choose as many columns as there are equations, for a problem in standard form with independent rows. */
export function basicSolutions(program: SignedProgram): BasicSolution[] {
  const { constraints, names, objective } = program;
  return choices(names.length, constraints.length).map((basis) => {
    const values = solve(constraints.map(({ coefficients, rhs }) => [...basis.map((j) => coefficients[j]), rhs]));
    if (!values) return { basis, x: null, feasible: false, value: null };
    const x = names.map((_, j) => (basis.includes(j) ? values[basis.indexOf(j)] : ZERO));
    const { constraints: wrong, signs } = broken(program, x);
    return { basis, x, feasible: wrong.length + signs.length === 0, value: dot(objective, x) };
  });
}

/** How many ways there are to choose k of n things. */
export function countChoices(n: number, k: number): number {
  let count = 1;
  for (let i = 1; i <= k; i++) count = (count * (n - k + i)) / i;
  return Math.round(count);
}

function choices(n: number, k: number, from = 0): number[][] {
  if (k === 0) return [[]];
  return Array.from({ length: Math.max(0, n - k - from + 1) }, (_, i) => from + i).flatMap((first) => choices(n, k - 1, first + 1).map((rest) => [first, ...rest]));
}

/** The one solution of a square system whose last column is the right-hand side, or null. */
function solve(system: Fraction[][]): Fraction[] | null {
  const rows = system.map((row) => [...row]);
  for (let column = 0; column < rows.length; column++) {
    const found = rows.findIndex((row, i) => i >= column && row[column].sign !== 0);
    if (found < 0) return null;
    [rows[column], rows[found]] = [rows[found], rows[column]];
    const pivot = rows[column][column];
    rows[column] = rows[column].map((value) => value.over(pivot));
    rows.forEach((row, i) => {
      if (i !== column && row[column].sign !== 0) rows[i] = row.map((value, j) => value.minus(row[column].times(rows[column][j])));
    });
  }
  return rows.map((row) => row[rows.length]);
}
