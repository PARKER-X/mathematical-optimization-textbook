/** A linear model as the solver takes it: any size, in ordinary decimals, with whole-number variables. */
export interface Model {
  goal: "max" | "min";
  /** Added to the objective */
  constant?: number;
  variables: Variable[];
  constraints: Row[];
}

export interface Variable {
  name: string;
  /** Its coefficient in the objective */
  cost: number;
  lower: number;
  upper: number;
  whole: boolean;
}

/** lower <= the sum of the terms <= upper, where either limit may be infinite */
export interface Row {
  name: string;
  /** Variable by its place in the list, and its coefficient */
  terms: [variable: number, coefficient: number][];
  lower: number;
  upper: number;
}

export type Status =
  | "optimal"
  | "infeasible"
  | "unbounded"
  /** Stopped at the time limit or by the reader. `x` holds the best plan so far, if one was found. */
  | "stopped"
  | "failed";

export interface Solution {
  status: Status;
  /** Best value found, or null without a plan */
  value: number | null;
  /** No plan can be better than this */
  bound: number | null;
  /** Value of each variable, or null without a plan */
  x: number[] | null;
  /** Sum of the terms of each constraint */
  activity: number[] | null;
  /** Shadow prices: how much the best value changes when the limit grows by one. Whole numbers have none. */
  prices: number[] | null;
  /** The same for each variable that sits at its limit */
  reducedCosts: number[] | null;
  /**
   * For an infeasible model, limits that cannot all hold, where leaving out any one of them would help. Null if only
   * the whole numbers are in the way.
   */
  conflict: Conflict | null;
  /** For an unbounded model, a direction in which the value improves without end */
  ray: number[] | null;
  iterations: number;
  /** Nodes of the search tree, 0 without whole numbers */
  nodes: number;
  seconds: number;
}

export interface Conflict {
  rows: number[];
  bounds: { variable: number; side: "lower" | "upper" }[];
}

export interface Progress {
  value: number | null;
  bound: number | null;
  nodes: number;
  seconds: number;
  /** Given when a better plan was found */
  x?: number[];
}

export interface Options {
  /** Time limit */
  seconds?: number;
  /** Stop when the best plan is within this share of the bound. HiGHS uses 0.0001 if not given. */
  gap?: number;
  onProgress?: (progress: Progress) => void;
}

/** How far the best plan may be from the best possible one, as a share of its value */
export function gapOf({ value, bound }: Pick<Solution, "value" | "bound">): number | null {
  if (value === null || bound === null) return null;
  return Math.abs(bound - value) / Math.max(1e-9, Math.abs(value));
}
