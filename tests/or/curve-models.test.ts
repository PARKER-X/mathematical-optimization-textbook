import assert from "node:assert/strict";
import { test } from "node:test";
import { branchAndBound } from "../../src/lib/or/branch-and-bound.ts";
import { type Curve, curveModels } from "../../src/lib/or/curve-models.ts";
import { simplex } from "../../src/lib/or/simplex.ts";

const curves: Curve[] = [
  [[0, 0], [2, 8], [4, 12], [6, 14], [8, 15]],
  [[0, 0], [2, 1], [4, 4], [6, 9], [8, 16]],
  [[0, 0], [2, 6], [4, 7], [6, 8], [8, 14]],
];
const cost = (curve: Curve, amount: number) => {
  const k = Math.min(3, curve.findIndex(([a], i) => i > 0 && amount <= a) - 1);
  const [[a, f], [b, g]] = [curve[k], curve[k + 1]];
  return f + ((g - f) * (amount - a)) / (b - a);
};
/** The lowest point of all lines between two points of the curve */
const envelope = (curve: Curve, amount: number) =>
  Math.min(...curve.flatMap(([a, f]) => curve.map(([b, g]) => (a <= amount && amount <= b ? (a === b ? f : f + ((g - f) * (amount - a)) / (b - a)) : Infinity))));

test("all five models give the cost of the curve", () => {
  for (const curve of curves) for (const amount of [0, 1, 2, 3.5, 5, 7, 8]) for (const [name, model] of Object.entries(curveModels)) {
    const { problem, whole } = model(curve, amount);
    const found = branchAndBound(problem, { whole });
    assert.equal(found.status, "optimal", name);
    assert.ok(Math.abs(found.value!.toNumber() - cost(curve, amount)) < 1e-9, `${name} ${amount}`);
  }
});

test("the relaxation of four models is the envelope, and big M lies below", () => {
  let below = 0;
  for (const curve of curves) for (const amount of [1, 3, 5, 7]) for (const [name, model] of Object.entries(curveModels)) {
    const bound = simplex(model(curve, amount).problem).value!.toNumber();
    const best = envelope(curve, amount);
    if (name === "bigM") {
      assert.ok(bound <= best + 1e-9);
      if (bound < best - 1e-9) below++;
    } else assert.ok(Math.abs(bound - best) < 1e-9, `${name} ${amount}: ${bound} and ${best}`);
  }
  assert.ok(below > 0);
});

test("the sizes are those of the program in the chapter", () => {
  const size = Object.values(curveModels).map((model) => { const { problem, limits } = model(curves[0], 1); return [limits, problem.names.length]; });
  assert.deepEqual(size, [[13, 6], [7, 9], [5, 7], [9, 8], [6, 7]]);
});
