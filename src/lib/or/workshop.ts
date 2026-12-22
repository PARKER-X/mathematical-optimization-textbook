import { branchAndBound } from "./branch-and-bound.ts";
import { dot, Fraction } from "./fraction.ts";
import { corners } from "./plane.ts";
import { type LinearProgram, linearProgram, simplex } from "./simplex.ts";
import { shadowPrices } from "./value-curve.ts";

export interface WorkshopRequest {
  machining_hours: number;
  assembly_hours: number;
  profit_valve: number;
  profit_pump: number;
  integer_only?: boolean;
}

/** max c1 x1 + c2 x2 with 2 x1 + x2 <= machining hours and x1 + 2 x2 <= assembly hours. */
export function workshop({ machining_hours, assembly_hours, profit_valve, profit_pump }: WorkshopRequest): LinearProgram {
  const hours = (value: number) => (Number.isFinite(value) && value > 0 ? value : 1e-9);
  const profit = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0);
  return linearProgram(
    "max",
    [profit(profit_valve), profit(profit_pump)],
    [
      [[2, 1], "<=", hours(machining_hours)],
      [[1, 2], "<=", hours(assembly_hours)],
    ]
  );
}

/** The Apex workshop, answered in the shape that the API of the opt_saas project returns. */
export function solveWorkshop(request: WorkshopRequest) {
  const problem = workshop(request);
  const plan = simplex(problem, "largest");
  const lp_bound = rounded(plan.value!, 2);

  if (request.integer_only) {
    const whole = branchAndBound(problem);
    const objective = rounded(whole.value!, 2);
    return {
      status: "Optimal (Integer)",
      x: planFields(whole.x!),
      slack: slackFields(problem, whole.x!),
      objective,
      shadow_prices: null,
      directional_duals: null,
      allowable_rhs: null,
      degenerate: false,
      alternative_optima: false,
      lp_bound,
      integrality_gap: rounded(Fraction.of(lp_bound).minus(objective), 2),
    };
  }

  const [machining, assembly] = problem.constraints.map(({ rhs }, row) => {
    const { more, less } = shadowPrices(problem, row)!;
    const corner = !more!.price.equals(less!.price);
    const from = rounded(corner ? rhs : less!.until!, 2);
    return {
      plus: rounded(more!.price, 4),
      minus: rounded(less!.price, 4),
      corner,
      range: [from, more!.until && rounded(more!.until, 2)] as [number, number | null],
    };
  });
  return {
    status: "Optimal",
    x: planFields(plan.x!),
    slack: slackFields(problem, plan.x!),
    objective: lp_bound,
    shadow_prices: { machining_usd_per_hr: machining.plus, assembly_usd_per_hr: assembly.plus },
    directional_duals: {
      machining_plus: machining.plus,
      machining_minus: machining.minus,
      assembly_plus: assembly.plus,
      assembly_minus: assembly.minus,
    },
    allowable_rhs: { machining: machining.range, assembly: assembly.range },
    degenerate: machining.corner || assembly.corner,
    alternative_optima: corners(problem).filter((point) => dot(problem.objective, point).equals(plan.value!)).length > 1,
    lp_bound,
  };
}

function planFields(x: Fraction[]) {
  return { valves: rounded(x[0], 4), pumps: rounded(x[1], 4) };
}

function slackFields({ constraints }: LinearProgram, x: Fraction[]) {
  const [machining, assembly] = constraints.map(({ coefficients, rhs }) => rounded(rhs.minus(dot(coefficients, x)), 4));
  return { machining, assembly };
}

function rounded(value: Fraction, places: number) {
  return Number(value.toDecimal(places));
}
