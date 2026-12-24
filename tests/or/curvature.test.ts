import assert from "node:assert/strict";
import { test } from "node:test";
import { looksLike, readFormula } from "../../src/lib/or/curvature.ts";
import { trusted } from "./trusted.ts";

test("the rules agree with CVXPY", () => {
  for (const { text, bend, sign } of trusted("formula")) {
    const found = readFormula(text);
    assert.equal(found.bend, bend, `${text}: ${found.why}`);
    if (bend !== "unknown") assert.equal(found.sign, sign, text);
  }
});

test("what the rules call convex or concave never looks otherwise", () => {
  for (const { text } of trusted("formula")) {
    const { bend, value } = readFormula(text);
    if (bend === "unknown") continue;
    const looks = looksLike((x) => value({ x, p: 1 }), 0.1, 2);
    assert.ok(looks === bend || looks === "straight", `${text} is ${bend} and looks ${looks}`);
  }
});

test("values, order of operations and mistakes", () => {
  assert.equal(readFormula("2 + 3 * x - 4 / 2").value({ x: 5 }), 15);
  assert.equal(readFormula("-square(x) + max(x, 1)").value({ x: 3 }), -6);
  assert.equal(readFormula("x * x").bend, "unknown");
  for (const wrong of ["", "2 +", "sin(x)", "square(x", "square(x, 1)", "x 2", "norm(x)"]) assert.throws(() => readFormula(wrong));
});
