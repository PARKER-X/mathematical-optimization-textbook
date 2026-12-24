import assert from "node:assert/strict";
import { test } from "node:test";
import { CASES, type CaseName, PRODUCTS, smallestConflict, soften, solve, WALL, WORDS } from "../../src/lib/or/detective.ts";

const limits = (name: CaseName) => CASES[name].limits;

test("each day shows its own sign", () => {
  assert.deepEqual((Object.keys(CASES) as CaseName[]).map((name) => solve(limits(name)).status), ["infeasible", "infeasible", "unbounded", "optimal", "optimal"]);
  assert.deepEqual(smallestConflict(limits("monday")), ["oven minutes", "order for bread", "order for cakes"]);
  assert.deepEqual(soften(limits("monday")), [{ name: "order for cakes", by: 5 }]);
  assert.deepEqual(soften(limits("tuesday")), [{ name: "order for bread", by: 380 }, { name: "order for cakes", by: 25 }]);
  assert.deepEqual(solve(limits("wednesday"), true).x!.flatMap((amount, j) => (amount === WALL ? [PRODUCTS[j]] : [])), ["pies"]);
  assert.deepEqual(WORDS.map(({ holds }) => holds(solve(limits("thursday")).x!, limits("thursday"))), [true, false, true, true]);
  assert.ok(WORDS.every(({ holds }) => holds(solve(limits("friday")).x!, limits("friday"))));
});

test("a conflict is impossible, and every smaller part of it is possible", () => {
  for (const name of ["monday", "tuesday"] as CaseName[]) {
    const conflict = limits(name).filter((limit) => smallestConflict(limits(name)).includes(limit.name));
    assert.equal(solve(conflict).status, "infeasible");
    for (const limit of conflict) assert.notEqual(solve(conflict.filter((other) => other !== limit)).status, "infeasible");
  }
});
