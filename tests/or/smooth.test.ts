import assert from "node:assert/strict";
import { test } from "node:test";
import { closestPoint, gradientDescent, newton, solveLinearSystem } from "../../src/lib/or/smooth.ts";
import { close, trusted } from "./trusted.ts";

test("the closest point and its multiplier agree with a cone solver", () => {
  for (const { target, normal, limit, ...expected } of trusted("closest")) {
    const { x, multiplier } = closestPoint(target, normal, limit);
    const label = JSON.stringify({ target, normal, limit });
    x.forEach((value, i) => assert.ok(close(value, expected.x[i], 1e-3), label));
    assert.ok(close(multiplier, expected.multiplier, 1e-3), label);
  }
});

test("linear systems agree with NumPy", () => {
  for (const { matrix, rhs, x } of trusted("system")) {
    solveLinearSystem(matrix, rhs)!.forEach((value, i) => assert.ok(close(value, x[i])));
  }
  assert.equal(solveLinearSystem([[1, 2], [2, 4]], [1, 2]), null);
});

test("gradient descent on a parabola shrinks the distance by the same factor each time", () => {
  // f(x) = 0.45 (x - 0.5)², so each step multiplies the distance to 0.5 by 1 - 0.9 η
  for (const step of [0.05, 0.45, 1.3, 2.4]) {
    const path = gradientDescent(([x]) => [0.9 * (x - 0.5)], [-3.2], step, 8);
    assert.equal(path.length, 9);
    path.forEach(([x], k) => assert.ok(close(x, 0.5 - 3.7 * (1 - 0.9 * step) ** k, 1e-9)));
  }
});

test("Newton's method needs one step on a parabola and few on a smooth curve", () => {
  const bowl = newton(([x, y]) => [x, 10 * y], () => [[1, 0], [0, 10]], [4, 1.5], 1);
  assert.deepEqual(bowl, [[4, 1.5], [0, 0]]);
  // f(x) = x - ln x has its lowest point at 1
  const path = newton(([x]) => [1 - 1 / x], ([x]) => [[1 / (x * x)]], [0.5], 6);
  assert.ok(close(path.at(-1)![0], 1, 1e-12));
  assert.equal(newton(([x]) => [x], () => [[0]], [1], 5).length, 1);
});
