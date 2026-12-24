import assert from "node:assert/strict";
import { test } from "node:test";
import { costOf, runUntil, SITES } from "../../src/lib/or/stop-rules.ts";

const all = Array.from({ length: 2 ** SITES - 1 }, (_, k) => Array.from({ length: SITES }, (_, w) => w).filter((w) => ((k + 1) >> w) & 1));
const best = Math.min(...all.map(costOf));

test("the search finds the best plan of all 4,095 choices, for a small and a large M", () => {
  for (const bigM of [16, 50, 1000]) {
    const { steps, why, open } = runUntil({ bigM, gap: 0, limit: 5000 });
    assert.equal(why, "proof");
    assert.equal(steps.at(-1)!.plan, best);
    assert.equal(costOf(open), best);
    steps.forEach(({ plan, bound }, i) => {
      assert.ok(plan >= best && bound <= best + 1e-6);
      if (i) assert.ok(plan <= steps[i - 1].plan && bound >= steps[i - 1].bound - 1e-9);
    });
  }
});

test("a larger M needs more steps, and an early stop keeps its promise", () => {
  const length = (bigM: number) => runUntil({ bigM, gap: 0, limit: 5000 }).steps.length;
  assert.ok(length(16) < length(100));
  const { steps } = runUntil({ bigM: 16, gap: 0.1, limit: 5000 });
  assert.ok(steps.at(-1)!.plan <= best / 0.9);
  assert.equal(runUntil({ bigM: 16, gap: 0, limit: 5 }).steps.length, 5);
});
