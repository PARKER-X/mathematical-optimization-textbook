import assert from "node:assert/strict";
import { test } from "node:test";
import { randomNumbers } from "../../src/lib/or/queue.ts";
import { byLimit, byWeight, front, type Plan, safestMix, type Two, winnings } from "../../src/lib/or/rivals.ts";

test("the safest mix is at least as safe as every other mix, and the other player can hold it there", () => {
  const random = randomNumbers(8);
  const entry = () => Math.floor(11 * random()) - 3;
  for (let round = 0; round < 200; round++) {
    const game: [Two, Two] = [[entry(), entry()], [entry(), entry()]];
    const { value } = safestMix(game);
    for (let i = 0; i <= 100; i++) assert.ok(Math.min(...winnings(game, i / 100)) <= value + 1e-9);
    // The same game from the other side: rows and columns change places, and so do the signs
    const other = safestMix([[-game[0][0], -game[1][0]], [-game[0][1], -game[1][1]]]);
    assert.ok(Math.abs(other.value + value) < 1e-9);
  }
  assert.deepEqual(safestMix([[4, 1], [2, 5]]), { p: 0.5, value: 3 });
});

test("limits find every plan of the front, weights only some", () => {
  const plans: Plan[] = [[10, 100], [18, 82], [30, 40], [22, 90], [45, 28], [60, 22], [38, 60], [26, 70]];
  assert.deepEqual(front(plans), [0, 1, 2, 4, 5, 7]);
  const limits = new Set(Array.from({ length: 61 }, (_, i) => byLimit(plans, i)).filter((i) => i !== null));
  const weights = new Set(Array.from({ length: 1001 }, (_, i) => byWeight(plans, i / 1000)));
  assert.deepEqual([...limits].sort(), [0, 1, 2, 4, 5, 7]);
  assert.deepEqual([...weights].sort(), [0, 2, 4, 5]);
});
