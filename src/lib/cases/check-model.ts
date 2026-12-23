import type { Model, Row } from "../solver/model.ts";
import { readModel } from "../solver/read.ts";
import { breach, describe, modelText, nameOf, readOwn, shown, type Solve, type Study } from "./study.ts";

/**
 * Tests a model that a reader has typed against the model of the case, exactly.
 *
 * For each limit of the case it asks: how far can a plan that the reader's model allows go beyond it? For each line of
 * the reader: how far can a plan that the case allows go beyond it? If the answer is "not at all" every time, both
 * models allow the same plans, however differently they are written.
 */
export interface Report {
  /** The model says the same as the case */
  same: boolean;
  /** What to know first */
  headline: string;
  findings: string[];
  /** Rules of the case that the model does not keep yet, in the order of the case */
  missing: string[];
  /** Remarks that are not mistakes */
  notes: string[];
  /** The best plan of the reader's model */
  own: { text: string; value: string } | null;
}

const only = (headline: string, findings: string[] = []): Report => ({ same: false, headline, findings, missing: [], notes: [], own: null });

export function checkModel(solve: Solve, study: Study, text: string): Report {
  const read = readModel(text);
  if ("error" in read) return only("This cannot be read yet.", [read.error]);
  const ours = readOwn(modelText(study));
  const names = ours.variables.map(({ name }) => name);
  const unknown = read.model.variables.filter(({ name }) => !names.includes(name)).map(({ name }) => name);
  if (unknown.length) return only("There are names here that the case does not know.", [`Unknown: ${unknown.join(", ")}. The names are ${names.join(", ")}.`]);

  const theirs = align(read.model, ours);
  // A line without a name is quoted as it stands
  const typed = text.split("\n").filter((line) => line.trim() && !/^\s*(max|min|whole|yesno|free)/i.test(line));
  if (typed.length === theirs.constraints.length) theirs.constraints.forEach((row, i) => (row.name = typed[i].includes(":") ? row.name : typed[i].trim()));
  const used = new Set(read.model.variables.map(({ name }) => name));
  const yesNo = new Set(ours.variables.filter(({ upper }) => upper === 1).map(({ name }) => name));
  const tell = (x: number[]) => describe(study, Object.fromEntries(names.map((name, j) => [name, x[j]])), yesNo);
  const { rules } = study.model!(study.data);
  const findings: string[] = [];
  const notes: string[] = [];
  const spare: string[] = [];

  // The goal
  const flipped = theirs.goal !== ours.goal;
  const sign = flipped ? -1 : 1;
  const difference = theirs.variables.map(({ cost }, j) => sign * cost - ours.variables[j].cost);
  const most = extreme(solve, ours, difference, "max");
  const least = extreme(solve, ours, difference, "min");
  if (flipped && theirs.variables.some(({ cost }, j) => Math.abs(cost + ours.variables[j].cost) > 1e-9)) {
    findings.push(`The goal of the case is to ${ours.goal === "max" ? "maximize" : "minimize"}. Your model does the opposite.`);
  } else {
    const fixed = most && least && most.value - least.value < 1e-6 ? most.value + sign * (theirs.constant ?? 0) - (ours.constant ?? 0) : null;
    if (fixed !== null) {
      if (Math.abs(fixed) > 1e-6) notes.push(`Your objective differs from ours by the same ${shown(fixed)} for every plan, so the best plan does not change.`);
    } else {
      const worst = difference.reduce((best, value, j) => (Math.abs(value) > Math.abs(difference[best]) ? j : best), 0);
      const { name } = ours.variables[worst];
      const what = yesNo.has(name) ? `Saying yes to “${study.labels[name]}”` : `One more of “${study.labels[name]}”`;
      findings.push(`${what} changes your objective by ${shown(sign * theirs.variables[worst].cost)}. In the case it changes it by ${shown(ours.variables[worst].cost)}.`);
    }
  }

  // Whole numbers
  const fractions = ours.variables.filter(({ name, whole }, j) => whole && used.has(name) && !theirs.variables[j].whole).map(({ name }) => name);
  const kindMissing = fractions.length > 0;
  if (kindMissing) findings.push(`${fractions.join(", ")} may be a fraction in your model. In the case ${fractions.length > 1 ? "they are whole numbers" : "it is a whole number"}${fractions.some((name) => yesNo.has(name)) ? " or a yes or no" : ""}.`);
  const tooWhole = ours.variables.filter(({ whole }, j) => !whole && theirs.variables[j].whole).map(({ name }) => name);
  if (tooWhole.length) findings.push(`Your model asks for whole numbers for ${tooWhole.join(", ")}. The case does not, and it allows parts.`);

  // The best plan of this model, if there is one
  const best = solve(theirs);
  if (best.status === "infeasible") {
    const lines = best.conflict?.rows.map((row) => `“${theirs.constraints[row].name}”`) ?? [];
    findings.unshift(`No plan fits your model${lines.length ? `. These lines cannot hold together: ${lines.join(", ")}` : ""}. The case has plans.`);
    return { ...only("Your model allows nothing.", findings), missing: [] };
  }
  const own = best.x && { text: tell(best.x), value: study.value.show(best.value!) };

  // What it lets through
  const missing: string[] = [];
  for (const rule of rules) {
    const breaches: { text: string; own: boolean }[] = [];
    for (const line of rule.lines) {
      const row = ours.constraints.find(({ name }) => name === nameOf(line))!;
      for (const over of [true, false]) {
        const limit = over ? row.upper : row.lower;
        if (!Number.isFinite(limit)) continue;
        const x = beyond(solve, theirs, row, over, best.x);
        if (x) breaches.push({ own: x === best.x, text: `${breach(rule, line, plain(names, x), activity(row, x), limit, over)} The plan: ${tell(x)}.` });
      }
    }
    if (breaches.length === 0) {
      const written = rule.lines.some((line) => theirs.constraints.some((row) => sameRow(row, ours.constraints.find(({ name }) => name === nameOf(line))!)));
      if (!written) spare.push(`You have no line for “${rule.name}”, and it is not missed: your other lines already keep every plan within it. With other data that can change, so in practice write it anyway.`);
      continue;
    }
    missing.push(rule.name);
    // One example is enough, best the plan that the model likes most
    if (missing.length === 1) {
      const worst = breaches.find(({ own }) => own) ?? breaches[0];
      findings.push(`${worst.own ? "The best plan of your model breaks a rule of the case" : "Your model lets a plan through that breaks a rule of the case"}. ${worst.text}`);
    }
  }
  const boundless = ours.variables.filter(({ upper }, j) => upper === 1 && theirs.variables[j].upper > 1 && used.has(names[j]));
  if (boundless.length && !kindMissing) findings.push(`${boundless.map(({ name }) => name).join(", ")} may be 2 or more in your model, but the case knows only yes and no.`);

  // What it forbids
  for (const row of theirs.constraints) {
    for (const over of [true, false]) {
      if (!Number.isFinite(over ? row.upper : row.lower)) continue;
      const x = beyond(solve, ours, row, over, null);
      if (x) {
        findings.push(`Your line “${row.name}” forbids a plan that the case allows: ${tell(x)}.`);
        break;
      }
    }
  }

  const same = findings.length === 0;
  if (same) notes.push(...spare);
  if (same && ours.variables.some(({ whole }) => whole)) {
    const [yours, book] = [theirs, ours].map((model) => solve(relaxed(model)).value);
    if (yours !== null && book !== null) {
      const exact = solve(ours).value!;
      notes.push(
        `If the whole numbers are dropped, your model promises ${study.value.show(yours)}${Math.abs(yours - book) < 1e-6 * Math.max(1, Math.abs(book)) ? ", like ours" : `, and ours ${study.value.show(book)}`}. The best real plan has ${study.value.show(exact)}. ${
          Math.abs(yours - book) < 1e-6 * Math.max(1, Math.abs(book)) ? "" : Math.abs(yours - exact) < Math.abs(book - exact) ? "Yours is closer to it, so a solver has less to search. " : "Ours is closer to it, so a solver has less to search. "
        }`.trim()
      );
    }
  }
  const headline = same
    ? "Your model says exactly what the case says."
    : best.status === "unbounded"
      ? "Nothing stops your model from promising more and more."
      : missing.length
        ? `${missing.length === 1 ? "One rule of the case is" : `${missing.length} rules of the case are`} not in your model yet.`
        : "Your model keeps all rules, but something else is different.";
  return { same, headline, findings, missing: kindMissing ? [...missing, "Whole numbers"] : missing, notes, own };
}

/** The same model with the variables of the case, in its order. A variable that the reader left out is not limited. */
function align(theirs: Model, ours: Model): Model {
  const at = new Map(ours.variables.map(({ name }, j) => [name, j]));
  return {
    goal: theirs.goal,
    constant: theirs.constant,
    variables: ours.variables.map(({ name }) => theirs.variables.find((one) => one.name === name) ?? { name, cost: 0, lower: 0, upper: Infinity, whole: false }),
    constraints: theirs.constraints.map((row) => ({ ...row, terms: row.terms.map(([j, value]) => [at.get(theirs.variables[j].name)!, value]) })),
  };
}

const plain = (names: string[], x: number[]) => Object.fromEntries(names.map((name, j) => [name, x[j]]));
const activity = ({ terms }: Row, x: number[]) => Number(terms.reduce((sum, [j, value]) => sum + value * x[j], 0).toFixed(6));
const relaxed = (model: Model): Model => ({ ...model, variables: model.variables.map((variable) => ({ ...variable, whole: false })) });

/** Whether two lines are multiples of each other */
function sameRow(one: Row, other: Row) {
  const terms = new Map(one.terms.filter(([, value]) => value !== 0));
  if (terms.size !== other.terms.length) return false;
  const factor = (terms.get(other.terms[0][0]) ?? 0) / other.terms[0][1];
  if (factor === 0 || other.terms.some(([j, value]) => Math.abs((terms.get(j) ?? 0) - factor * value) > 1e-9)) return false;
  const limits = [other.lower * factor, other.upper * factor].sort((a, b) => a - b);
  return [one.lower, one.upper].every((limit, i) => limit === limits[i] || Math.abs(limit - limits[i]) < 1e-9 * Math.max(1, Math.abs(limit)));
}

/** Largest or smallest value of a sum over all plans of a model, or null if it has no end */
function extreme(solve: Solve, model: Model, costs: number[], goal: "max" | "min") {
  if (costs.every((cost) => cost === 0)) return { value: 0 };
  const { status, value } = solve({ ...model, goal, constant: 0, variables: model.variables.map((variable, j) => ({ ...variable, cost: costs[j] })) });
  return status === "optimal" ? { value: value! } : null;
}

/** A plan of the model that goes beyond the limit of the row, or null if there is none. Prefers the plan given. */
function beyond(solve: Solve, model: Model, row: Row, over: boolean, first: number[] | null): number[] | null {
  const limit = over ? row.upper : row.lower;
  const tolerance = 1e-5 * Math.max(1, Math.abs(limit));
  const breaks = (x: number[]) => (over ? activity(row, x) > limit + tolerance : activity(row, x) < limit - tolerance);
  if (first && breaks(first)) return first;
  const costs = new Map(row.terms);
  // Going far beyond the limit shows nothing more, and it keeps the question from having no end
  const far = Math.max(10, Math.abs(limit));
  const { status, x } = solve({
    goal: over ? "max" : "min",
    variables: model.variables.map((variable, j) => ({ ...variable, cost: costs.get(j) ?? 0 })),
    constraints: [...model.constraints, { name: "far enough", terms: row.terms, lower: over ? -Infinity : limit - far, upper: over ? limit + far : Infinity }],
  });
  if (status === "infeasible") return first ?? solve(model).x;
  return x && breaks(x) ? x : null;
}
