import assert from "node:assert/strict";
import { test } from "node:test";
import { trusted } from "../or/trusted.ts";
import { follow, TROUBLES, type Trouble } from "../../src/lib/service/follow.ts";
import { JobTable } from "../../src/lib/service/job-table.ts";
import { ARRIVING, QUICK_EVERY, rush } from "../../src/lib/service/rush.ts";

test("the job table does what jobs.py does", () => {
  for (const { events } of trusted("jobs")) {
    const table = new JobTable();
    for (const [kind, details, result, rows] of events) {
      const call = table[kind].bind(table) as (...details: unknown[]) => unknown;
      const got = call(...details);
      assert.equal(kind === "submit" || kind === "claim" ? ((got as { id: number } | null)?.id ?? 0) : got, result, kind);
      assert.deepEqual(table.jobs.map(({ state, attempt, leaseUntil }) => [state, attempt, leaseUntil]), rows, kind);
    }
  }
});

test("every trouble ends well with its rule, and badly without it", () => {
  for (const trouble of Object.keys(TROUBLES) as Trouble[]) {
    const { steps, good } = follow(trouble, true);
    assert.ok(good, trouble);
    assert.ok(steps.at(-1)!.jobs.every(({ state }) => state === "done" || state === "failed"), trouble);
    assert.ok(steps.every(({ at }, i) => i === 0 || at >= steps[i - 1].at), trouble);
    if (TROUBLES[trouble].rule) assert.ok(!follow(trouble, false).good, trouble);
  }
  assert.equal(follow("reply", false).steps.at(-1)!.jobs.length, 2);
  assert.equal(follow("reply", true).steps.at(-1)!.jobs.length, 1);
  assert.equal(follow("freeze", false).steps.at(-1)!.jobs[0].answer, "plan of attempt 1");
  assert.equal(follow("freeze", true).steps.at(-1)!.jobs[0].answer, "plan of attempt 2");
  assert.equal(follow("database", false).steps.at(-1)!.jobs.length, 0);
});

test("a rush does the same work with and without a queue", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const setup = { orders: 1 + (seed % 30), solve: 10 + seed * 5, processes: 1 + (seed % 6), patience: 60 };
    const [inside, queued] = [rush(setup, seed, "in the request"), rush(setup, seed, "with a queue")];
    for (const { solves } of [inside, queued]) {
      assert.equal(solves.length, setup.orders);
      for (const a of solves) for (const b of solves) assert.ok(a === b || a.process !== b.process || a.to <= b.from + 1e-9 || b.to <= a.from + 1e-9);
    }
    assert.ok(queued.solves.every(({ received }) => received) && queued.quick.every(({ wait }) => wait === 0));
    assert.equal(inside.quick.length, ARRIVING / QUICK_EVERY);
    const work = (solves: { from: number; to: number }[]) => solves.reduce((sum, { from, to }) => sum + to - from, 0);
    assert.ok(Math.abs(work(inside.solves) - work(queued.solves)) < 1e-6);
  }
});

test("the Monday that the page opens on", () => {
  const { solves, quick } = rush({ orders: 12, solve: 90, processes: 4, patience: 60 }, 1, "in the request");
  assert.equal(solves.filter(({ received }) => received).length, 6);
  assert.equal(quick.filter(({ wait }) => wait > 1).length, 20);
});
