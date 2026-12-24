import assert from "node:assert/strict";
import { test } from "node:test";
import { randomNumbers } from "../../src/lib/or/queue.ts";
import { byRule, type Goal, type Job, swapped, turns, value } from "../../src/lib/or/schedule.ts";

const every = (jobs: Job[]): Job[][] => (jobs.length < 2 ? [jobs] : jobs.flatMap((job) => every(jobs.filter((one) => one !== job)).map((rest) => [job, ...rest])));

test("each rule finds the best of all orders", () => {
  const random = randomNumbers(5);
  const pick = (most: number) => 1 + Math.floor(random() * most);
  for (let round = 0; round < 60; round++) {
    const jobs = ["A", "B", "C", "D", "E"].map((name): Job => ({ name, length: pick(9), weight: pick(9), due: 2 + pick(23) }));
    const orders = every(jobs);
    assert.equal(orders.length, 120);
    for (const goal of ["ends", "weighted", "delay", "late"] as Goal[]) {
      const rule = byRule(jobs, goal);
      assert.equal(new Set(rule).size, 5);
      assert.equal(value(rule, goal), Math.min(...orders.map((order) => value(order, goal))), goal);
    }
  }
});

test("a swap changes only the ends of the two jobs", () => {
  const jobs: Job[] = [4, 2, 6].map((length, i) => ({ name: String(i), length, weight: 1, due: 9 }));
  assert.deepEqual(turns(jobs).map(({ end }) => end), [4, 6, 12]);
  assert.deepEqual(turns(swapped(jobs, 0)).map(({ end }) => end), [2, 6, 12]);
});
