import { readModel } from "../solver/read.ts";
import type { Model, Solution } from "../solver/model.ts";

/**
 * A case study as data. The message, the interactives, the printed tables and the tests of one case all read it from
 * the same place, so they cannot disagree.
 */
export interface Study<Data = any> {
  title: string;
  message: { from: string; parts: Part[] };
  /** Things that could stand in the model, for the reader to tell apart */
  names: Part[];
  /** What each variable of the model stands for. A yes-or-no variable is shown as yes or no. */
  labels: Record<string, string>;
  data: Data;
  /** What the objective counts, for example "Money left" */
  value: { label: string; show: (value: number) => string; goal: "max" | "min" };
  /** Models that a reader can type */
  model?: (data: Data) => { goal: string; rules: Rule[]; kinds: string[] };
  /** The objective is long, so the reader finds it already typed */
  longGoal?: boolean;
  /** For the cases with curves, which have their own way to the optimum. Null without a plan. */
  optimum?: (data: Data) => { x: Plan; value: number } | null;
  /** What the reader sets when making a plan by hand, and the rest of the plan that follows from it */
  hand: {
    about: string;
    knobs: (data: Data) => Knob[];
    complete: (knobs: Plan, data: Data) => Plan;
    /** The other way round: the settings that give a plan. Not needed if the settings are variables of the model. */
    settings?: (plan: Plan) => Plan;
    /** Only for the cases without a model that can be typed */
    judge?: (plan: Plan, data: Data) => { value: number; limits: Limit[] };
    /** Anything else worth watching */
    watch?: (plan: Plan, data: Data) => { label: string; value: string; note?: string }[];
    tries: string[];
  };
  challenges: Challenge<Data>[];
  /** Variables shown when two plans are compared. All of them if left out. */
  compare?: string[];
}

export type Plan = Record<string, number>;

/** One sentence of the message or one possible name, what we take it for, and why */
export interface Part {
  text: string;
  role: string;
  why: string;
}

export interface Rule {
  /** What the rule is called in the case */
  name: string;
  /** What to think about before writing it */
  hint: string;
  /** One or more lines of the model, each with a name */
  lines: string[];
  unit?: string;
  /** Says how a plan breaks one of the lines, if the numbers alone do not */
  broken?: (plan: Plan, line: string) => string;
  /** Shown as a bar when planning by hand */
  bar?: boolean;
}

export interface Knob {
  name: string;
  label: string;
  max: number;
  min?: number;
  step?: number;
  unit?: string;
  yesNo?: boolean;
  start?: number;
}

export interface Limit {
  name: string;
  used: number;
  of: number;
  unit?: string;
  /** Said when the plan breaks it */
  broken: string | null;
  bar?: boolean;
}

export interface Challenge<Data = any> {
  name: string;
  /** The news, as someone brings it */
  news: string;
  change: Partial<Data>;
  why: (before: Answer, after: Answer) => string;
}

export interface Answer {
  /** Null if no plan keeps all rules */
  x: Plan | null;
  value: number | null;
  /** Names of rules that cannot all hold, if there is no plan */
  conflict: string[];
}

export type Solve = (model: Model) => Solution;

/** The whole model of a case as text, the way a reader would type it */
export function modelText(study: Study, data = study.data) {
  const { goal, rules, kinds } = study.model!(data);
  return [goal, ...rules.flatMap(({ lines }) => lines), ...kinds].join("\n");
}

export function readOwn(text: string): Model {
  const result = readModel(text);
  if ("error" in result) throw new Error(`${result.error}\n${text}`);
  return result.model;
}

export function solveStudy(solve: Solve, study: Study, change: object = {}): Answer {
  const data = { ...study.data, ...change };
  if (study.optimum) return { conflict: [], ...(study.optimum(data) ?? { x: null, value: null }) };
  const model = readOwn(modelText(study, data));
  const { x, value, conflict } = solve(model);
  return {
    x: x && toPlan(model, x),
    value: value === null ? null : tidy(value),
    conflict: [...new Set((conflict?.rows ?? []).map((row) => study.model!(data).rules.find(({ lines }) => lines.some((line) => nameOf(line) === model.constraints[row].name))!.name))],
  };
}

export const nameOf = (line: string) => line.slice(0, line.indexOf(":"));

export function toPlan(model: Model, x: number[]): Plan {
  return Object.fromEntries(model.variables.map(({ name, whole }, j) => [name, whole ? Math.round(x[j]) + 0 : tidy(x[j])]));
}

/** Removes the dust of floating-point arithmetic */
export const tidy = (value: number) => Number(value.toFixed(6)) + 0;

export const shown = (value: number) => tidy(value).toLocaleString("en-US", { maximumFractionDigits: 2 }).replace("-", "−");

/** The model and its rules are read once for each set of data, since a slider asks for them all the time */
const compiled = new WeakMap<object, { model: Model; rules: Rule[]; at: Map<string, number> }>();
function compile(study: Study, data: object) {
  let known = compiled.get(data);
  if (!known) {
    const model = readOwn(modelText(study, data));
    known = { model, rules: study.model!(data).rules, at: new Map(model.constraints.map(({ name }, i) => [name, i])) };
    compiled.set(data, known);
  }
  return known;
}

/** What a plan is worth and how it stands with every rule */
export function judge(study: Study, plan: Plan, data = study.data): { value: number; limits: Limit[] } {
  if (study.hand.judge) return study.hand.judge(plan, data);
  const { model, rules, at } = compile(study, data);
  const sum = (terms: [number, number][]) => terms.reduce((total, [j, c]) => total + c * plan[model.variables[j].name], 0);
  const limits = rules.flatMap((rule) =>
    rule.lines.map((line): Limit => {
      const row = model.constraints[at.get(nameOf(line))!];
      const used = tidy(sum(row.terms));
      const over = used > row.upper + 1e-6;
      const of = over || !Number.isFinite(row.lower) ? row.upper : row.lower;
      return { name: rule.lines.length > 1 ? nameOf(line) : rule.name, used, of, unit: rule.unit, bar: rule.bar, broken: over || used < row.lower - 1e-6 ? breach(rule, line, plan, used, of, over) : null };
    })
  );
  return { value: tidy(model.variables.reduce((total, { name, cost }) => total + cost * plan[name], model.constant ?? 0)), limits };
}

export function breach(rule: Rule, line: string, plan: Plan, used: number, limit: number, over: boolean) {
  const special = rule.broken?.(plan, nameOf(line));
  if (special) return special;
  const unit = rule.unit ? ` ${rule.unit}` : "";
  const name = rule.lines.length > 1 ? nameOf(line) : rule.name;
  return over ? `${name}: ${shown(used)}${unit} needed, but there are only ${shown(limit)}.` : `${name}: only ${shown(used)}${unit}, but ${shown(limit)} are needed.`;
}

/** "valves: 42, set up for valves: yes" */
export function describe(study: Study, plan: Plan, yesNo: Set<string>) {
  const parts = Object.entries(plan).flatMap(([name, value]) => {
    if (Math.abs(value) < 1e-6) return [];
    const nearlyOne = Math.abs(value - 1) < 1e-6;
    return [`${study.labels[name]}: ${yesNo.has(name) ? (nearlyOne ? "yes" : `${shown(value)} of a yes`) : shown(value)}`];
  });
  return parts.length ? parts.join(", ") : "do nothing at all";
}
