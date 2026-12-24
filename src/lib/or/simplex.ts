import { dot, Fraction, type Numeric, ONE, ZERO } from "./fraction.ts";

/**
 * The simplex method in exact fractions. It keeps every tableau, so a page can show each step,
 * and it proves each verdict: prices for an optimum, a direction for an unbounded problem and a
 * combination of the constraints for an infeasible one.
 */

export type Relation = "<=" | ">=" | "=";

export interface Constraint {
  coefficients: Fraction[];
  relation: Relation;
  rhs: Fraction;
}

/** Every variable is at least zero. */
export interface LinearProgram {
  goal: "max" | "min";
  objective: Fraction[];
  constraints: Constraint[];
  names: string[];
}

/** linearProgram("max", [40, 30], [[[2, 1], "<=", 10], [[1, 2], "<=", 11]]) */
export function linearProgram(
  goal: "max" | "min",
  objective: Numeric[],
  constraints: [Numeric[], Relation, Numeric][],
  names = objective.map((_, j) => `x${j + 1}`)
): LinearProgram {
  return {
    goal,
    objective: objective.map(Fraction.of),
    constraints: constraints.map(([coefficients, relation, rhs]) => {
      if (coefficients.length !== objective.length) throw new RangeError("A constraint needs one coefficient per variable");
      return { coefficients: coefficients.map(Fraction.of), relation, rhs: Fraction.of(rhs) };
    }),
    names,
  };
}

export interface Column {
  name: string;
  kind: "variable" | "slack" | "surplus" | "artificial";
}

/** What the method does next, from the tableau it is part of. */
export type Move =
  | { kind: "pivot"; entering: number; leaving: number; ratios: (Fraction | null)[] }
  /** An artificial variable at zero makes room for a real one. */
  | { kind: "swap"; entering: number; leaving: number }
  /** Phase one is over: the artificial variables are zero. */
  | { kind: "phase two" }
  | { kind: "optimal" }
  | { kind: "infeasible" }
  | { kind: "unbounded"; entering: number }
  /** This basis has been here before, so the method would go round for ever. */
  | { kind: "cycling" };

/** `leaving` is a row and `entering` a column. Phase one minimizes the sum of the artificial variables. */
export interface Step {
  phase: 1 | 2;
  /** The column that is basic in each row, and its value. */
  basis: number[];
  rhs: Fraction[];
  rows: Fraction[][];
  /** How much the objective of this phase changes for each unit of a column. */
  reducedCosts: Fraction[];
  value: Fraction;
  move: Move;
}

export interface Solution {
  status: "optimal" | "infeasible" | "unbounded" | "cycling";
  columns: Column[];
  steps: Step[];
  /** The best plan, or the plan where the unbounded direction starts. */
  x: Fraction[] | null;
  value: Fraction | null;
  /** Optimal: what one more unit of each right-hand side would add to the objective. */
  prices: Fraction[] | null;
  /** Unbounded: moving this way from x stays feasible and improves the objective for ever. */
  direction: Fraction[] | null;
  /** Infeasible: these multiples of the constraints add up to something impossible. */
  proof: Fraction[] | null;
}

/**
 * "largest" enters the column with the largest reduced cost (Dantzig's rule), which can cycle.
 * "first" enters the first column that improves (Bland's rule), which cannot. Among tied rows,
 * both take out the variable that comes first.
 */
export type Rule = "largest" | "first";

export function simplex(problem: LinearProgram, rule: Rule = "first"): Solution {
  const { columns, rows, rhs, basis, unit, flipped } = standardForm(problem);
  const usable = columns.map((column) => column.kind !== "artificial");
  const steps: Step[] = [];
  const seen = new Set<string>();

  const costs = (phase: 1 | 2) =>
    columns.map((column, j) => (phase === 1 ? (column.kind === "artificial" ? ONE : ZERO) : (problem.objective[j] ?? ZERO)));

  function record(phase: 1 | 2, choose: (step: Omit<Step, "move">) => Move): Step {
    const cost = costs(phase);
    const basic = basis.map((j) => cost[j]);
    const now = {
      phase,
      basis: [...basis],
      rhs: [...rhs],
      rows: rows.map((row) => [...row]),
      reducedCosts: cost.map((c, j) => c.minus(dot(basic, rows.map((row) => row[j])))),
      value: dot(basic, rhs),
    };
    const step = { ...now, move: choose(now) };
    steps.push(step);
    return step;
  }

  function pivot(row: number, column: number) {
    const divisor = rows[row][column];
    rows[row] = rows[row].map((value) => value.over(divisor));
    rhs[row] = rhs[row].over(divisor);
    for (let i = 0; i < rows.length; i++) {
      const factor = rows[i][column];
      if (i === row || factor.sign === 0) continue;
      rows[i] = rows[i].map((value, j) => value.minus(factor.times(rows[row][j])));
      rhs[i] = rhs[i].minus(factor.times(rhs[row]));
    }
    basis[row] = column;
  }

  /** Pivots until this phase cannot go on, and returns the last step. */
  function run(phase: 1 | 2, whenOptimal: (value: Fraction) => Move): Step {
    const better = phase === 2 && problem.goal === "max" ? 1 : -1;
    for (;;) {
      const step = record(phase, ({ reducedCosts, value }) => {
        const improving = columns.map((_, j) => j).filter((j) => usable[j] && reducedCosts[j].sign === better);
        if (improving.length === 0) return whenOptimal(value);

        const key = `${phase}: ${[...basis].sort((a, b) => a - b)}`;
        if (seen.has(key)) return { kind: "cycling" };
        seen.add(key);

        const entering =
          rule === "first"
            ? improving[0]
            : improving.reduce((best, j) => (reducedCosts[j].abs().compare(reducedCosts[best].abs()) > 0 ? j : best));
        const ratios = rows.map((row, i) => (row[entering].sign > 0 ? rhs[i].over(row[entering]) : null));
        let leaving = -1;
        ratios.forEach((ratio, i) => {
          if (!ratio) return;
          const order = leaving < 0 ? -1 : ratio.compare(ratios[leaving]!) || basis[i] - basis[leaving];
          if (order < 0) leaving = i;
        });
        return leaving < 0 ? { kind: "unbounded", entering } : { kind: "pivot", entering, leaving, ratios };
      });
      if (step.move.kind !== "pivot") return step;
      pivot(step.move.leaving, step.move.entering);
    }
  }

  const finish = (status: Solution["status"], more: Partial<Solution> = {}): Solution => ({
    status, columns, steps, x: null, value: null, prices: null, direction: null, proof: null, ...more,
  });

  /** What each constraint is worth in this step, read from the column that began as its unit column. */
  const worth = ({ phase, reducedCosts }: Step) =>
    unit.map((j, i) => {
      const y = costs(phase)[j].minus(reducedCosts[j]);
      return flipped[i] ? y.negated() : y;
    });

  if (usable.includes(false)) {
    const end = run(1, (value) => ({ kind: value.sign > 0 ? "infeasible" : "phase two" }));
    if (end.move.kind === "infeasible") return finish("infeasible", { proof: worth(end) });
    if (end.move.kind === "cycling") return finish("cycling");
    // An artificial variable can still be basic at zero. If its whole row is zero, the
    // constraint repeats the others and the row does no harm.
    for (let row = 0; row < rows.length; row++) {
      if (usable[basis[row]]) continue;
      const entering = rows[row].findIndex((value, j) => usable[j] && value.sign !== 0);
      if (entering < 0) continue;
      steps.pop();
      record(1, () => ({ kind: "swap", entering, leaving: row }));
      pivot(row, entering);
      record(1, () => ({ kind: "phase two" }));
    }
  }

  const end = run(2, () => ({ kind: "optimal" }));
  if (end.move.kind === "cycling") return finish("cycling");
  const x = planOf(end, problem.names.length);
  if (end.move.kind === "unbounded") {
    const { entering } = end.move;
    const direction = problem.names.map((_, j) => {
      if (j === entering) return ONE;
      const row = basis.indexOf(j);
      return row < 0 ? ZERO : rows[row][entering].negated();
    });
    return finish("unbounded", { x, direction });
  }
  return finish("optimal", { x, value: end.value, prices: worth(end) });
}

/** The value of each of the problem's own variables in a step. */
export function planOf(step: Step, variables: number): Fraction[] {
  return Array.from({ length: variables }, (_, j) => {
    const row = step.basis.indexOf(j);
    return row < 0 ? ZERO : step.rhs[row];
  });
}

/** Whether a plan satisfies every constraint. */
export function isFeasible(problem: LinearProgram, x: Fraction[]) {
  return (
    x.every((value) => value.sign >= 0) &&
    problem.constraints.every(({ coefficients, relation, rhs }) => {
      const order = dot(coefficients, x).compare(rhs);
      return relation === "=" ? order === 0 : relation === "<=" ? order <= 0 : order >= 0;
    })
  );
}

/** Equations with right-hand sides of at least zero, and a unit column in every row to start from. */
/** Whether the method multiplies a constraint by −1 at the start, so that its slack or artificial variable is not negative. */
export function isTurned({ relation, rhs }: Constraint) {
  return rhs.sign < 0 || (rhs.sign === 0 && relation === ">=");
}

function standardForm({ constraints, names }: LinearProgram) {
  const columns: Column[] = names.map((name) => ({ name, kind: "variable" }));
  const flip = constraints.map(isTurned);
  const equations = constraints.map(({ coefficients, relation, rhs }, i) => ({
    relation: flip[i] ? ({ "<=": ">=", ">=": "<=", "=": "=" } as const)[relation] : relation,
    rhs: flip[i] ? rhs.negated() : rhs,
    row: flip[i] ? coefficients.map((value) => value.negated()) : [...coefficients],
  }));

  function add(name: string, kind: Column["kind"], row: number, value: Fraction) {
    equations.forEach((equation, i) => equation.row.push(i === row ? value : ZERO));
    return columns.push({ name, kind }) - 1;
  }

  const unit: number[] = [];
  equations.forEach(({ relation }, i) => {
    if (relation === "<=") unit[i] = add(`s${i + 1}`, "slack", i, ONE);
    if (relation === ">=") add(`e${i + 1}`, "surplus", i, ONE.negated());
  });
  equations.forEach(({ relation }, i) => {
    if (relation !== "<=") unit[i] = add(`a${i + 1}`, "artificial", i, ONE);
  });

  return {
    columns,
    rows: equations.map(({ row }) => row),
    rhs: equations.map(({ rhs }) => rhs),
    basis: [...unit],
    /** The column that starts as row i of the identity matrix. */
    unit,
    flipped: flip,
  };
}
