import assert from "node:assert/strict";
import { test } from "node:test";
import { morning, plan, type TurnRule, waits } from "../../src/lib/or/turns.ts";

test("every job runs once, after it arrives, and no worker does two at a time", () => {
  for (const rule of ["first", "turns", "cap"] as TurnRule[]) for (const workers of [1, 2, 4]) {
    const jobs = morning(12, 4);
    const shifts = plan(jobs, workers, rule);
    assert.equal(shifts.length, jobs.length);
    for (const a of shifts) {
      assert.ok(a.starts >= a.arrives);
      assert.ok(shifts.every((b) => a === b || a.worker !== b.worker || a.starts >= b.starts + b.minutes || b.starts >= a.starts + a.minutes));
    }
    if (rule === "cap" && workers > 1) for (const { starts } of shifts) assert.ok(shifts.filter((s) => s.customer === 0 && s.starts <= starts && s.starts + s.minutes > starts).length < workers);
  }
});

test("turns shorten the wait of the small customers, and a free worker shortens it further", () => {
  const longest = (rule: TurnRule) => Math.max(...waits(plan(morning(12, 6), 3, rule)).slice(1).map((w) => w.longest));
  assert.ok(longest("turns") < longest("first"));
  assert.ok(longest("cap") <= longest("turns"));
});
