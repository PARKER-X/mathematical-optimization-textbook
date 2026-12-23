import assert from "node:assert/strict";
import { test } from "node:test";
import { PRESETS } from "../../src/lib/solver/presets.ts";
import { readModel } from "../../src/lib/solver/read.ts";
import { modelOf, solve } from "./solver.ts";

test("names, whole numbers, yes-or-no and free variables", () => {
  const model = modelOf(`max 5x1 + 4 x2 − y + 3
    assembly line: 2x_1 + x₂ ≤ 10 + y
    x1 + 2x2 <= 11
    y >= 1/2
    whole x1, x2
    free y`);
  assert.deepEqual(model.constraints.map(({ name }) => name), ["assembly line", "row 2", "row 3"]);
  assert.deepEqual(model.constraints[0], { name: "assembly line", terms: [[0, 2], [1, 1], [2, -1]], lower: -Infinity, upper: 10 });
  assert.deepEqual(model.variables.map(({ name, cost, lower, upper, whole }) => [name, cost, lower, upper, whole]), [
    ["x1", 5, 0, Infinity, true],
    ["x2", 4, 0, Infinity, true],
    ["y", -1, -Infinity, Infinity, false],
  ]);
  assert.equal(model.constant, 3);
  assert.deepEqual(modelOf("min a; a + b >= 1; yesno a b").variables.map(({ upper, whole }) => [upper, whole]), [[1, true], [1, true]]);
});

test("the constant counts and free variables go below zero", () => {
  const { value, x } = solve(modelOf("min y + 10; y >= -4; free y"));
  assert.deepEqual([value, x], [6, [-4]]);
});

test("variables that start with a word such as int or free are still variables", () => {
  assert.deepEqual(modelOf("max free + intake; free + intake <= 3").variables.map(({ name }) => name), ["free", "intake"]);
  assert.deepEqual(modelOf("max x1; bin: x1 <= 3").constraints[0].name, "bin");
});

test("mistakes are explained", () => {
  const cases: [string, RegExp][] = [
    ["", /Start with the objective/],
    ["2x + y <= 3", /Start with the objective/],
    ["max x; x + y", /exactly one/],
    ["max x; x <= 3; whole z", /"z" is not used/],
    ["max x; x <= 3; whole", /Say which variables/],
    ["max x; a: x <= 3; a: x <= 4", /Two constraints are called "a"/],
    ["max x*y; x <= 3", /multiplied|Only a number/],
    ["max x; 3 <= 4", /no variable/],
  ];
  for (const [text, message] of cases) {
    const result = readModel(text);
    assert.ok("error" in result && message.test(result.error), `${text}: ${JSON.stringify(result)}`);
  }
});

test("the models offered to readers end as their names say", () => {
  const ends = Object.fromEntries(PRESETS.map(({ label, text }) => [label, solve(modelOf(text), { seconds: 2 })]));
  assert.deepEqual([ends["Whole units"].status, ends["Whole units"].x], ["optimal", [3, 1]]);
  assert.deepEqual([ends["No plan possible"].status, ends["No plan possible"].conflict?.rows.length], ["infeasible", 2]);
  assert.equal(ends["Limit forgotten"].status, "unbounded");
  assert.deepEqual([ends["Too hard"].status, ends["Too hard"].value], ["stopped", null]);
  const { status, value, bound } = ends["Good enough"];
  assert.ok(status === "optimal" && value! < 89643480 && bound! > value!, `${status} ${value} ${bound}`);
});
