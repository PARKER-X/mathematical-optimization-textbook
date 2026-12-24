import assert from "node:assert/strict";
import test from "node:test";
import { contour } from "../../src/lib/or/contour.ts";

test("the pieces lie on the line of equal value and close a circle", () => {
  const f = (x: number, y: number) => x * x + y * y;
  const pieces = contour(f, 4, [-3, 3], [-3, 3], 60);
  for (const piece of pieces) for (const [x, y] of piece) assert.ok(Math.abs(Math.hypot(x, y) - 2) < 0.01);
  const length = pieces.reduce((sum, [a, b]) => sum + Math.hypot(a[0] - b[0], a[1] - b[1]), 0);
  assert.ok(Math.abs(length - 4 * Math.PI) < 0.02);
});

test("no pieces for a value that the function does not take", () => {
  assert.deepEqual(contour((x, y) => x * x + y * y, -1, [-3, 3], [-3, 3]), []);
});
