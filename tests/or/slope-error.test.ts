import assert from "node:assert/strict";
import { test } from "node:test";
import { CURVES, type CurveName, digitsLost, difference, sharedDigits } from "../../src/lib/or/slope-error.ts";

test("two values on both sides are closer, and a very small step is worse than a middle one", () => {
  for (const name of Object.keys(CURVES) as CurveName[]) {
    assert.ok(Math.abs(difference(CURVES[name].f, 1, 1e-4, 2) / CURVES[name].slope(1) - 1) < 1e-4);
    assert.ok(digitsLost(name, 1, -2, 2) < digitsLost(name, 1, -2, 1));
    assert.ok(digitsLost(name, 1, -7, 1) < digitsLost(name, 1, -13, 1));
    assert.ok(digitsLost(name, 1, -7, 1) < digitsLost(name, 1, -1, 1));
  }
  assert.ok(digitsLost("big", 1, -8, 1) > digitsLost("growth", 1, -8, 1));
});

test("shared digits are cut at the first difference", () => {
  const { same, one, two } = sharedDigits(2.5, 2.75);
  assert.equal(same, "2.");
  assert.ok(one.startsWith("50") && two.startsWith("75"));
});
