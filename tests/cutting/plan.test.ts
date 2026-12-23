import assert from "node:assert/strict";
import { test } from "node:test";
import loadHighs from "highs";
import type { Job } from "../../code/four-shippable-or-micro-saas-blueprints/cutopt/frontend/src/api.ts";
import { SIX_GATES } from "../../code/four-shippable-or-micro-saas-blueprints/cutopt/frontend/src/example.ts";
import { byHand, fullCuts, modelOf, planFrom } from "../../src/lib/cutting/plan.ts";
import { solveModel } from "../../src/lib/solver/highs.ts";

const highs = await loadHighs();
function plan(job: Job) {
  const cuts = fullCuts(job)!;
  return planFrom(job, cuts, solveModel(highs, modelOf(job, cuts), { gap: 0 }));
}

test("the six gates, as planned by the Python optimizer", () => {
  const { cuts, cost, by_hand, best } = plan(SIX_GATES);
  assert.deepEqual(cuts, [{ bar: 0, counts: [1, 1, 1, 1, 2], times: 6 }, { bar: 1, counts: [0, 0, 0, 2, 0], times: 3 }]);
  assert.deepEqual([cost, by_hand, best], [38400, 44800, true]);
});

test("missing pieces are named", () => {
  const few = { ...SIX_GATES, bars: [{ ...SIX_GATES.bars[0], available: 5 }] };
  const { missing, best } = plan(few);
  assert.ok(missing.some(Boolean) && !best);
});

test("too many ways to cut are refused", () => {
  const pieces = Array.from({ length: 12 }, (_, i) => ({ name: `${i}`, length: 640 + i, quantity: 20 }));
  assert.equal(fullCuts({ ...SIX_GATES, pieces }), null);
});

test("random orders: everything is cut, nothing is too long, and by hand is never cheaper", () => {
  let seed = 1;
  const next = (from: number, to: number) => from + ((seed = (seed * 48271) % 2147483647) % (to - from + 1));
  for (let round = 0; round < 60; round++) {
    const job: Job = {
      unit: "in",
      blade: next(0, 16),
      pieces: Array.from({ length: next(1, 4) }, (_, i) => ({ name: `${i}`, length: next(1000, 6000), quantity: next(1, 9) })),
      bars: [{ name: "a", length: 15360, price: 6400, available: null }, { name: "b", length: 6400, price: 0, available: next(0, 4) }],
    };
    const { cuts, cost, best, by_hand } = plan(job);
    assert.ok(best);
    job.pieces.forEach(({ quantity }, i) => assert.equal(cuts.reduce((sum, { counts, times }) => sum + counts[i] * times, 0), quantity));
    for (const { bar, counts } of cuts) {
      const number = counts.reduce((sum, n) => sum + n);
      assert.ok(counts.reduce((sum, n, i) => sum + n * job.pieces[i].length, (number - 1) * job.blade) <= job.bars[bar].length);
    }
    assert.equal(by_hand, byHand(job).cost);
    assert.ok(cost <= by_hand!);
  }
});
