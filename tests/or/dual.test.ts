import assert from "node:assert/strict";
import { test } from "node:test";
import { broken, dualOf, gapOf, type Sign, signed, solveSigned } from "../../src/lib/or/dual.ts";
import { type Fraction, sum } from "../../src/lib/or/fraction.ts";
import { linearProgram } from "../../src/lib/or/simplex.ts";
import { close, program, trusted } from "./trusted.ts";

const text = (values: Fraction[]) => values.map(String).join(" ");
const none = { constraints: [], signs: [] };

test("the dual of the workshop asks for the cheapest prices", () => {
  const workshop = signed(linearProgram("max", [40, 50], [[[2, 1], "<=", 100], [[1, 2], "<=", 80]]));
  assert.deepEqual(dualOf(workshop), signed(linearProgram("min", [100, 80], [[[2, 1], ">=", 40], [[1, 2], ">=", 50]], ["y1", "y2"])));
  assert.equal(text(solveSigned(dualOf(workshop)).x!), "10 20");
});

test("every sign rule, on one minimization", () => {
  const mixed = signed(linearProgram("min", [2, 3], [[[1, 1], ">=", 4], [[2, -1], "=", 1]]), [">=0", "free"]);
  const dual = dualOf(mixed);
  assert.deepEqual(dual, signed(linearProgram("max", [4, 1], [[[1, 2], "<=", 2], [[1, -1], "=", 3]], ["y1", "y2"]), [">=0", "free"]));
  assert.equal(String(solveSigned(mixed).value), String(solveSigned(dual).value));
});

test("150 problems with any signs: the same answers as HiGHS, and the dual tells the same story", () => {
  const seen = new Set<string>();
  for (const one of trusted("signed")) {
    const problem = signed(program(one), one.signs as Sign[]);
    const dual = dualOf(problem);
    const label = JSON.stringify(one);
    const back = dualOf(dual);
    assert.deepEqual({ ...back, names: problem.names }, problem, "the dual of the dual is the problem itself");

    const [a, b] = [solveSigned(problem), solveSigned(dual)];
    seen.add(`${a.status} ${b.status}`);
    assert.equal(a.status, one.status, label);
    if (a.status === "optimal") {
      assert.ok(close(a.value!.toNumber(), one.value!), label);
      assert.equal(b.status, "optimal", label);
      assert.ok(a.value!.equals(b.value!), label);
      // The prices that come with the plan are allowed in the dual, and together they leave no gap
      assert.deepEqual([broken(problem, a.x!), broken(dual, a.prices!)], [none, none], label);
      const gap = gapOf(problem, a.x!, a.prices!);
      assert.equal(gap.total.sign, 0);
      [...gap.constraints, ...gap.variables].forEach(({ part }) => assert.equal(part.sign, 0, label));
    } else {
      assert.ok(b.status === "infeasible" || (a.status === "infeasible" && b.status === "unbounded"), label);
    }
  }
  assert.deepEqual([...seen].sort(), ["infeasible infeasible", "infeasible unbounded", "optimal optimal", "unbounded infeasible"]);
});

test("the parts of the gap add up, and none is negative for an allowed plan with allowed prices", () => {
  let checked = 0;
  for (const one of trusted("signed").filter(({ status }) => status === "optimal")) {
    const problem = signed(program(one), one.signs as Sign[]);
    const dual = dualOf(problem);
    // Any plan and any prices that are allowed, not the best ones: solve for another objective
    const other = (what: typeof problem) => solveSigned({ ...what, goal: "min", objective: what.signs.map((sign) => problem.objective[0].times(0).plus(sign === ">=0" ? 1 : sign === "<=0" ? -1 : 0)) }).x;
    const [plan, prices] = [other(problem), other(dual)];
    if (!plan || !prices) continue;
    const { total, constraints, variables } = gapOf(problem, plan, prices);
    const parts = [...constraints, ...variables].map(({ part }) => part);
    assert.ok(sum(parts).equals(total));
    parts.forEach((part) => assert.ok(part.sign >= 0));
    if (total.sign > 0) checked++;
  }
  assert.ok(checked > 30, `${checked} with a gap`);
});
