import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import type { Model, Row } from "../../src/lib/solver/model.ts";
import { close, trusted } from "../or/trusted.ts";
import { modelOf, solve, version } from "./solver.ts";

type Case = ReturnType<typeof trusted<"lp">>[number];

function toModel({ goal, c, rows }: Case, whole = false): Model {
  return {
    goal,
    variables: c.map((cost, j) => ({ name: `x${j + 1}`, cost, lower: 0, upper: Infinity, whole })),
    constraints: rows.map(([a, relation, rhs], i) => ({
      name: `row ${i + 1}`,
      terms: a.flatMap((value, j): Row["terms"] => (value ? [[j, value]] : [])),
      lower: relation === "<=" ? -Infinity : rhs,
      upper: relation === ">=" ? Infinity : rhs,
    })),
  };
}

const total = (terms: Row["terms"], x: number[]) => terms.reduce((sum, [j, value]) => sum + value * x[j], 0);
const keeps = (model: Model, x: number[]) =>
  model.constraints.every(({ terms, lower, upper }) => total(terms, x) >= lower - 1e-6 && total(terms, x) <= upper + 1e-6) &&
  model.variables.every(({ lower, upper, whole }, j) => x[j] >= lower - 1e-6 && x[j] <= upper + 1e-6 && (!whole || Math.abs(x[j] - Math.round(x[j])) < 1e-6));

test("readers and Python listings use the same version of HiGHS", () => {
  const python = /^highspy==(\S+)/m.exec(fs.readFileSync("code/requirements.txt", "utf8"))![1];
  assert.equal(version, python);
});

test("500 linear programs: same status and value as the saved answers", () => {
  for (const one of trusted("lp")) {
    const model = toModel(one);
    const result = solve(model);
    assert.equal(result.status, one.status, JSON.stringify(one));
    if (one.value !== null) assert.ok(close(result.value!, one.value) && keeps(model, result.x!), JSON.stringify(one));
  }
});

test("150 whole-number problems: same status and value as the saved answers", () => {
  for (const one of trusted("whole")) {
    const model = toModel(one, true);
    const result = solve(model, { gap: 0 });
    assert.equal(result.status, one.status, JSON.stringify(one));
    if (one.value !== null) assert.ok(close(result.value!, one.value) && keeps(model, result.x!), JSON.stringify(one));
  }
});

test("shadow prices: their sum over the limits is the best value, and a small change confirms each one", () => {
  let confirmed = 0;
  for (const one of trusted("lp").filter(({ status }) => status === "optimal")) {
    const model = toModel(one);
    const { value, prices, reducedCosts } = solve(model);
    const worth = one.rows.reduce((sum, [, , rhs], i) => sum + rhs * prices![i], 0);
    assert.ok(close(worth, value!, 1e-5), JSON.stringify(one));
    assert.equal(reducedCosts!.length, one.c.length);
    one.rows.forEach((_, i) => {
      const moved = (by: number) => solve(toModel({ ...one, rows: one.rows.map((row, k) => (k === i ? [row[0], row[1], row[2] + by] : row)) })).value;
      const [less, more] = [moved(-1e-3), moved(1e-3)];
      if (less === null || more === null) return;
      const slopes = [(value! - less) / 1e-3, (more - value!) / 1e-3];
      // At a corner with ties the two sides differ and the price lies between them
      assert.ok(prices![i] >= Math.min(...slopes) - 1e-4 && prices![i] <= Math.max(...slopes) + 1e-4, `${JSON.stringify(one)} row ${i}: ${prices![i]} is not between ${slopes}`);
      confirmed++;
    });
  }
  assert.ok(confirmed > 300, `${confirmed}`);
});

test("infeasible models: the conflict is a real one, and leaving out any part of it helps", () => {
  let checked = 0;
  for (const one of trusted("lp").filter(({ status }) => status === "infeasible")) {
    const model = toModel(one);
    const { conflict } = solve(model);
    assert.ok(conflict, JSON.stringify(one));
    const only = (rows: number[], bounds: number[]) =>
      solve({
        goal: "max",
        variables: model.variables.map((variable, j) => ({ ...variable, cost: 0, lower: bounds.includes(j) ? 0 : -Infinity })),
        constraints: model.constraints.filter((_, i) => rows.includes(i)),
      }).status;
    const bounds = conflict.bounds.map(({ variable }) => variable);
    assert.equal(only(conflict.rows, bounds), "infeasible", JSON.stringify(one));
    for (const row of conflict.rows) assert.equal(only(conflict.rows.filter((other) => other !== row), bounds), "optimal", JSON.stringify(one));
    for (const bound of bounds) assert.equal(only(conflict.rows, bounds.filter((other) => other !== bound)), "optimal", JSON.stringify(one));
    checked++;
  }
  assert.ok(checked > 20, `${checked}`);
});

test("unbounded models: the direction improves the value and breaks no limit", () => {
  let checked = 0;
  for (const one of trusted("lp").filter(({ status }) => status === "unbounded")) {
    const model = toModel(one);
    const { ray, x } = solve(model);
    assert.equal(x, null);
    const start = solve({ ...model, variables: model.variables.map((variable) => ({ ...variable, cost: 0 })) }).x!;
    const far = start.map((value, j) => value + 1000 * ray![j]);
    const gain = one.c.reduce((sum, cost, j) => sum + cost * ray![j], 0) * (one.goal === "max" ? 1 : -1);
    assert.ok(gain > 1e-9 && keeps(model, far), JSON.stringify(one));
    checked++;
  }
  assert.ok(checked > 20, `${checked}`);
});

test("only whole numbers in the way: infeasible, and no limits to blame", () => {
  const { status, conflict } = solve(modelOf("max x; 2x = 3; whole x"));
  assert.deepEqual([status, conflict], ["infeasible", null]);
});

test("a hard problem stops at its time limit with a plan, a bound and progress on the way", () => {
  // Market split (Cornuéjols and Dawande): tiny, and very hard for branch and bound
  let seed = 7;
  const next = () => (seed = (seed * 48271) % 2147483647) % 100;
  const rows = Array.from({ length: 4 }, () => Array.from({ length: 30 }, next));
  const model: Model = {
    goal: "min",
    variables: [
      ...rows[0].map((_, j) => ({ name: `x${j + 1}`, cost: 0, lower: 0, upper: 1, whole: true })),
      ...rows.flatMap((_, i) => ["over", "under"].map((name) => ({ name: `${name}${i + 1}`, cost: 1, lower: 0, upper: Infinity, whole: false }))),
    ],
    constraints: rows.map((row, i) => {
      const half = Math.floor(row.reduce((sum, value) => sum + value, 0) / 2);
      return { name: `row ${i + 1}`, terms: [...row.map((value, j): [number, number] => [j, value]), [30 + 2 * i, -1], [31 + 2 * i, 1]], lower: half, upper: half };
    }),
  };
  const seen: number[] = [];
  const result = solve(model, { seconds: 2, onProgress: ({ value, x }) => x && seen.push(value!) });
  assert.equal(result.status, "stopped");
  assert.ok(keeps(model, result.x!) && result.bound! <= result.value! && result.nodes > 0 && result.seconds < 6);
  assert.ok(seen.length > 0 && seen.every((value, i) => i === 0 || value <= seen[i - 1] + 1e-6), `${seen}`);
});
