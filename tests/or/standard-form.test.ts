import assert from "node:assert/strict";
import { test } from "node:test";
import { broken, type Sign, signed, solveSigned } from "../../src/lib/or/dual.ts";
import { dot, type Fraction } from "../../src/lib/or/fraction.ts";
import { linearProgram } from "../../src/lib/or/simplex.ts";
import { basicSolutions, countChoices, readBack, toStandardForm } from "../../src/lib/or/standard-form.ts";
import { program, trusted } from "./trusted.ts";

const text = (values: Fraction[]) => values.map(String).join(" ");
const last = <T>(list: T[]) => list[list.length - 1];

/** Valves, pumps, and machining hours bought or sold at 8 USD */
const rental = signed(
  linearProgram("max", [40, 50, -8], [[[2, 1, -1], "=", 100], [[1, 2, 0], "<=", 80], [[0, 1, 0], ">=", 10]], ["x1", "x2", "z"]),
  [">=0", ">=0", "free"]
);

test("the workshop that rents hours, step by step", () => {
  const steps = toStandardForm(rental);
  assert.deepEqual(steps.map(({ rule }) => rule), ["given", "shift", "split", "slack"]);
  const { program: standard, constant } = last(steps);
  assert.deepEqual(standard.names, ["x1", "x2′", "z⁺", "z⁻", "s2"]);
  assert.equal(String(constant), "500");
  assert.deepEqual(standard.constraints.map(({ coefficients, rhs }) => `${text(coefficients)} = ${rhs}`), ["2 1 -1 1 0 = 90", "1 2 0 0 1 = 60"]);

  const all = basicSolutions(standard);
  assert.equal(all.length, 10);
  assert.deepEqual(all.filter(({ x }) => !x).map(({ basis }) => basis), [[2, 3]], "z⁺ and z⁻ have opposite columns");
  const best = all.filter(({ feasible }) => feasible).reduce((a, b) => (b.value!.compare(a.value!) > 0 ? b : a));
  assert.equal(String(best.value!.plus(constant)), "2660");
  assert.equal(text(readBack(last(steps), best.x!)), "60 10 30");
});

test("150 problems with any signs: the same status and value, and the plan can be read back", () => {
  const rules = new Set<string>();
  for (const one of trusted("signed")) {
    const problem = signed(program(one), one.signs as Sign[]);
    const steps = toStandardForm(problem);
    steps.forEach(({ rule }) => rules.add(rule));
    const end = last(steps);
    const label = JSON.stringify(one);
    assert.ok(end.program.constraints.every(({ relation }) => relation === "=") && end.program.signs.every((sign) => sign === ">=0"), label);

    const [before, after] = [solveSigned(problem), solveSigned(end.program)];
    assert.equal(after.status, before.status, label);
    if (after.status !== "optimal") continue;
    assert.ok(after.value!.plus(end.constant).equals(before.value!), label);
    const plan = readBack(end, after.x!);
    assert.deepEqual(broken(problem, plan), { constraints: [], signs: [] }, label);
    assert.ok(dot(problem.objective, plan).equals(before.value!), label);
  }
  assert.deepEqual([...rules].sort(), ["given", "shift", "slack", "split", "turn"]);
});

test("a problem with an optimum and independent rows has a best basic solution", () => {
  let checked = 0;
  for (const one of trusted("lp").filter(({ status, rows }) => status === "optimal" && rows.length <= 4)) {
    const end = last(toStandardForm(signed(program(one))));
    if (end.program.constraints.length === 0) continue;
    const all = basicSolutions(end.program);
    assert.equal(all.length, countChoices(end.program.names.length, end.program.constraints.length));
    if (!all.some(({ x }) => x)) continue; // Rows that repeat each other
    const values = all.filter(({ feasible }) => feasible).map(({ value }) => value!);
    const best = values.reduce((a, b) => ((b.compare(a) > 0) === (one.goal === "max") ? b : a));
    assert.ok(best.equals(solveSigned(end.program).value!), JSON.stringify(one));
    checked++;
  }
  assert.ok(checked > 20, `${checked} checked`);
});
