import assert from "node:assert/strict";
import { test } from "node:test";
import { approach, goalOf, limitOf, type Method, type WalledBowl } from "../../src/lib/or/walls.ts";

const problems: WalledBowl[] = [
  { wish: [3, 2], weights: [1, 2], radius: 2 },
  { wish: [-2, 3], weights: [3, 1], radius: 1.5 },
  { wish: [1, 0.5], weights: [1, 2], radius: 2 },
];

/** The best point by looking everywhere on the wall, or the wish if it is inside */
function best(problem: WalledBowl): [number, number] {
  if (limitOf(problem)(problem.wish) <= 0) return problem.wish;
  const goal = goalOf(problem);
  let [middle, width] = [0, Math.PI];
  for (let k = 0; k < 12; k++) {
    const tries = Array.from({ length: 401 }, (_, i) => middle + ((i - 200) / 200) * width);
    const at = (angle: number): [number, number] => [problem.radius * Math.cos(angle), problem.radius * Math.sin(angle)];
    middle = tries.reduce((a, b) => (goal(at(b)) < goal(at(a)) ? b : a));
    width /= 20;
  }
  return [problem.radius * Math.cos(middle), problem.radius * Math.sin(middle)];
}

test("all four methods end at the best point, with the price in balance", () => {
  for (const problem of problems) {
    const target = best(problem);
    for (const method of ["penalty", "price", "barrier", "models"] as Method[]) {
      const { at, price } = approach(problem, method, [0.2, -0.5], 10, 12).at(-1)!;
      assert.ok(Math.hypot(at[0] - target[0], at[1] - target[1]) < 1e-3, `${method}: ${at} is not ${target}`);
      at.forEach((x, i) => assert.ok(Math.abs(2 * problem.weights[i] * (x - problem.wish[i]) + 2 * price * x) < 1e-2, method));
    }
  }
});

test("a penalty stays outside and a barrier stays inside, in every round", () => {
  const [problem] = problems;
  const limit = limitOf(problem);
  for (const rate of [2, 10, 100]) {
    approach(problem, "penalty", [0, 0], rate).slice(1).forEach(({ at }) => assert.ok(limit(at) > 0));
    approach(problem, "barrier", [0, 0], rate).forEach(({ at }) => assert.ok(limit(at) < 0));
  }
});
