import assert from "node:assert/strict";
import { test } from "node:test";
import { bestPattern, firstPatterns, guesses, later, lengthOf, type Mill, planRolls, type Plant, worth } from "../../src/lib/or/decompose.ts";
import { randomNumbers } from "../../src/lib/or/queue.ts";

const mill: Mill = { roll: 100, widths: [45, 36, 31, 14], needs: [97, 610, 395, 211] };

test("the paper mill needs two new patterns", () => {
  const patterns = firstPatterns(mill);
  assert.deepEqual(patterns, [[2, 0, 0, 0], [0, 2, 0, 0], [0, 0, 3, 0], [0, 0, 0, 7]]);
  const totals = [];
  for (;;) {
    const { total, prices, rolls } = planRolls(mill, patterns);
    totals.push(Number(total.toFixed(2)));
    // What is made covers the needs, and the prices prove the total
    mill.needs.forEach((need, i) => assert.ok(patterns.reduce((sum, pattern, j) => sum + pattern[i] * rolls[j], 0) >= need - 1e-6));
    assert.ok(Math.abs(worth(prices, mill.needs) - total) < 1e-6);
    const next = bestPattern(mill, prices);
    assert.ok(lengthOf(mill, next) <= mill.roll);
    if (worth(prices, next) <= 1 + 1e-9) break;
    patterns.push(next);
  }
  assert.deepEqual(totals, [515.31, 485.17, 452.25]);
  assert.equal(patterns.length, 6);
});

test("the guesses end at the cheapest size", () => {
  const plant: Plant = { build: 2, make: 1, buy: 6, futures: [3, 5, 9], most: 10 };
  const steps = guesses(plant);
  assert.deepEqual(steps.map(({ x }) => Number(x.toFixed(2))), [0, 6.8, 4, 5]);
  assert.deepEqual(steps.map(({ atLeast }) => Number(atLeast.toFixed(2))), [0, 13.6, 22, 22.33]);
  const random = randomNumbers(2);
  for (let round = 0; round < 50; round++) {
    const one: Plant = { build: 1 + Math.floor(4 * random()), make: 1, buy: 6, futures: Array.from({ length: 4 }, () => 1 + Math.floor(9 * random())), most: 10 };
    const best = Math.min(...Array.from({ length: 101 }, (_, i) => one.build * (i / 10) + later(one, i / 10).cost));
    const all = guesses(one);
    assert.ok(Math.abs(all.at(-1)!.cost - best) < 1e-6);
    for (const { atLeast } of all) assert.ok(atLeast <= best + 1e-9);
  }
});
