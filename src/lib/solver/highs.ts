import type { Highs, Model as HighsModel } from "highs";
import type { Conflict, Model, Options, Progress, Solution } from "./model.ts";

/**
 * Solves a model with HiGHS, compiled for the browser. The call returns when HiGHS is done, so a page makes it in a
 * worker, through client.ts.
 */
export function solveModel(highs: Highs, model: Model, { seconds, gap, onProgress }: Options = {}): Solution {
  const { modelStatus, callbackType, variableType } = highs.constants;
  const { goal, variables, constraints } = model;
  const whole = variables.some((variable) => variable.whole);
  const started = performance.now();
  const elapsed = () => (performance.now() - started) / 1000;
  const finite = (value: number | undefined) => (value !== undefined && Number.isFinite(value) ? value : null);

  const starts = [0];
  for (const { terms } of constraints) starts.push(starts[starts.length - 1] + terms.length);

  return highs.withModel(
    {
      numCols: variables.length,
      numRows: constraints.length,
      sense: goal === "max" ? highs.constants.objectiveSense.maximize : highs.constants.objectiveSense.minimize,
      offset: model.constant ?? 0,
      colCost: variables.map(({ cost }) => cost),
      colLower: variables.map(({ lower }) => lower),
      colUpper: variables.map(({ upper }) => upper),
      rowLower: constraints.map(({ lower }) => lower),
      rowUpper: constraints.map(({ upper }) => upper),
      matrix: {
        format: "csr",
        numRows: constraints.length,
        numCols: variables.length,
        starts,
        indices: constraints.flatMap(({ terms }) => terms.map(([variable]) => variable)),
        values: constraints.flatMap(({ terms }) => terms.map(([, coefficient]) => coefficient)),
      },
      integrality: whole ? variables.map((variable) => (variable.whole ? variableType.integer : variableType.continuous)) : undefined,
    },
    (solver): Solution => {
      solver.options.set({ output_flag: false });
      if (seconds !== undefined) solver.options.set("time_limit", seconds);
      if (gap !== undefined) solver.options.set("mip_rel_gap", gap);

      const report = (event: { data: { mip_primal_bound?: number; mip_dual_bound?: number; mip_node_count?: bigint; mip_solution?: Float64Array } }) => {
        const { mip_primal_bound, mip_dual_bound, mip_node_count, mip_solution } = event.data;
        const progress: Progress = { value: finite(mip_primal_bound), bound: finite(mip_dual_bound), nodes: Number(mip_node_count ?? 0), seconds: elapsed() };
        onProgress!(mip_solution ? { ...progress, x: [...mip_solution] } : progress);
        return undefined;
      };
      // HiGHS asks very often whether to stop, which is a chance to report. Four times a second is enough to watch.
      let last = 0;
      const now = (event: Parameters<typeof report>[0]) => {
        if (elapsed() - last < 0.25) return undefined;
        last = elapsed();
        return report(event);
      };
      solver.run(whole && onProgress ? { [callbackType.mipInterrupt]: now, [callbackType.mipImprovingSolution]: report } : undefined);

      let status = solver.getModelStatus();
      if (status === modelStatus.unboundedOrInfeasible) {
        // Without the simplifications before the solve, HiGHS can tell the two apart
        solver.options.set("presolve", "off");
        solver.run();
        status = solver.getModelStatus();
      }

      const none: Solution = {
        status: "failed",
        value: null,
        bound: null,
        x: null,
        activity: null,
        prices: null,
        reducedCosts: null,
        conflict: null,
        ray: null,
        iterations: Math.max(0, Number(solver.info.get("simplex_iteration_count"))),
        nodes: whole ? Math.max(0, Number(solver.info.get("mip_node_count"))) : 0,
        seconds: elapsed(),
      };
      if (status === modelStatus.infeasible) {
        // HiGHS also blames limits when only the whole numbers are in the way, so ask about the model without them
        const conflict = whole ? solveModel(highs, withoutWhole(model)).conflict : findConflict(highs, solver);
        return { ...none, status: "infeasible", conflict, seconds: elapsed() };
      }
      if (status === modelStatus.unbounded) return { ...none, status: "unbounded", ray: findRay(highs, model) };

      const stopped = status === modelStatus.timeLimit || status === modelStatus.iterationLimit || status === modelStatus.interrupted;
      // A model without anything to decide or limit counts as empty, and any plan is best
      if (!stopped && status !== modelStatus.optimal && status !== modelStatus.empty) return none;
      const feasible = solver.info.get("primal_solution_status") === highs.constants.solutionStatus.feasible;
      if (stopped && !feasible) return { ...none, status: "stopped", bound: whole ? finite(Number(solver.info.get("mip_dual_bound"))) : null };

      const { colValue, rowValue, colDual, rowDual } = solver.getSolution();
      const value = solver.getObjectiveValue();
      return {
        ...none,
        status: stopped ? "stopped" : "optimal",
        value,
        bound: whole ? finite(Number(solver.info.get("mip_dual_bound"))) : stopped ? null : value,
        x: [...colValue],
        activity: [...rowValue],
        prices: whole || stopped ? null : [...rowDual],
        reducedCosts: whole || stopped ? null : [...colDual],
      };
    }
  );
}

/** The relaxation: the same model with fractions allowed */
function withoutWhole(model: Model): Model {
  return { ...model, variables: model.variables.map((variable) => ({ ...variable, whole: false })) };
}

/** The smallest set of limits HiGHS can find that cannot all hold */
function findConflict(highs: Highs, solver: HighsModel): Conflict | null {
  const { strategyRowPriority, boundLower, boundUpper } = highs.constants.iis;
  try {
    solver.options.set("iis_strategy", strategyRowPriority);
    const { rowIndex, colIndex, colBound } = solver.getIis();
    if (rowIndex.length + colIndex.length === 0) return null;
    return {
      rows: [...rowIndex],
      bounds: [...colIndex]
        .map((variable, i) => ({ variable, code: colBound[i] }))
        .filter(({ code }) => code === boundLower || code === boundUpper)
        .map(({ variable, code }) => ({ variable, side: code === boundLower ? "lower" : "upper" })),
    };
  } catch {
    // The status is right without it
    return null;
  }
}

/**
 * A direction in which the value improves without end. It is found by asking for the best direction with steps of at
 * most one: from any plan, moving along it breaks no limit.
 */
function findRay(highs: Highs, model: Model): number[] | null {
  const side = (limit: number) => (Number.isFinite(limit) ? 0 : limit);
  const { x } = solveModel(highs, {
    goal: model.goal,
    variables: model.variables.map((variable) => ({ ...variable, lower: Math.max(-1, side(variable.lower)), upper: Math.min(1, side(variable.upper)), whole: false })),
    constraints: model.constraints.map((row) => ({ ...row, lower: side(row.lower), upper: side(row.upper) })),
  });
  return x && x.some((step) => Math.abs(step) > 1e-9) ? x : null;
}

/** The same for models and solutions written as JSON, where null stands for no limit. This is how Python calls it. */
export function solveJson(highs: Highs, json: string, seconds: number | null, gap: number | null): string {
  type Limits = { lower: number | null; upper: number | null };
  const open = <Item extends Limits>(item: Item) => ({ ...item, lower: item.lower ?? -Infinity, upper: item.upper ?? Infinity });
  const model = JSON.parse(json);
  const { variables, constraints } = model;
  return JSON.stringify(solveModel(highs, { ...model, variables: variables.map(open), constraints: constraints.map(open) }, { seconds: seconds ?? undefined, gap: gap ?? undefined }));
}
