import assert from "node:assert/strict";
import { test } from "node:test";
import { average, bestPlan, type Demand, type Factory, type Machines, withCrystalBall } from "../../src/lib/or/futures.ts";
import { randomNumbers } from "../../src/lib/or/queue.ts";

const factory: Factory = { prices: [10, 10, 13], earn: 30, futures: [[100, 20], [60, 60], [20, 100]] };

test("the machine for both is bought only when the future is open", () => {
  assert.deepEqual(bestPlan(factory), [20, 20, 80]);
  assert.equal(average(factory, [20, 20, 80]), 2160);
  assert.equal(average(factory, [60, 60, 0]), 1600);
  assert.equal(withCrystalBall(factory), 2400);
  for (const demand of factory.futures) assert.deepEqual(bestPlan({ ...factory, futures: [demand] }), [...demand, 0]);
});

test("no plan between the steps is better", () => {
  const random = randomNumbers(8);
  const pick = (most: number) => Math.floor(random() * (most + 1));
  for (let round = 0; round < 20; round++) {
    const futures = Array.from({ length: 3 }, (): Demand => [10 * pick(8), 10 * pick(8)]);
    const one: Factory = { prices: [10, 10, 10 + pick(12)], earn: 30, futures };
    const value = average(one, bestPlan(one));
    for (let k = 0; k < 3000; k++) {
      const machines: Machines = [random() * 90, random() * 90, random() * 120];
      assert.ok(average(one, machines) <= value + 1e-9);
    }
    // Downhill in no direction from the best plan either, which is enough, because the average is concave
    const best = bestPlan(one);
    for (const change of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, -1], [0, 1, -1], [1, 1, -1], [1, -1, 0]])
      for (const sign of [0.5, -0.5]) {
        const near = best.map((size, i) => size + sign * change[i]) as Machines;
        if (near.every((size) => size >= 0)) assert.ok(average(one, near) <= value + 1e-9);
      }
  }
});
