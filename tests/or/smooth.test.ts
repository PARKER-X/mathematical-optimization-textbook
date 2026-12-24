import assert from "node:assert/strict";
import { test } from "node:test";
import { closestPoint, gradientDescent, halving, momentum, newton, solveLinearSystem } from "../../src/lib/or/smooth.ts";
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

test("momentum with the best settings shrinks every direction by the same factor in the long run", () => {
  // Bends 1 and 25: the factor should be (5 - 1) / (5 + 1)
  const path = momentum(([x, y]) => [x, 25 * y], [4, 1], 4 / 36, (4 / 6) ** 2, 200);
  const size = (k: number) => Math.hypot(...path[k]);
  assert.ok(Math.abs((size(200) / size(100)) ** (1 / 100) - 4 / 6) < 0.02);
});

test("halving accepts a step only if the function falls enough", () => {
  const f = ([x, y]: number[]) => 0.5 * x * x + 5 * y * y;
  const path = gradientDescent(([x, y]) => [x, 10 * y], [4, 1], halving(f), 30);
  for (let k = 1; k < path.length; k++) assert.ok(f(path[k]) < f(path[k - 1]));
  // From (4, 1) the slope is (4, 10). A step twice as long as the accepted one must fail
  const size = (4 - path[1][0]) / 4;
  assert.ok(f([4 - 8 * size, 1 - 20 * size]) > f([4, 1]) - 1e-4 * 2 * size * 116);
});
