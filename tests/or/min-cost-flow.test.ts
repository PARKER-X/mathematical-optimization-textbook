import assert from "node:assert/strict";
import { test } from "node:test";
import { minCostFlow } from "../../src/lib/or/min-cost-flow.ts";
import { trusted } from "./trusted.ts";

test("120 networks: same amount and cost as OR-Tools, within every capacity", () => {
  for (const { arcs, supplies, sent, cost } of trusted("flow")) {
    const list = arcs.map(([from, to, price, capacity]) => ({ from: `${from}`, to: `${to}`, cost: price, capacity }));
    const result = minCostFlow(list, Object.fromEntries(supplies.map((amount, node) => [`${node}`, amount])));
    const supply = supplies.reduce((total, amount) => total + Math.max(0, amount), 0);
    assert.deepEqual([supply - result.unsent, result.cost], [sent, cost], JSON.stringify({ arcs, supplies }));

    const out = supplies.map(() => 0);
    result.flow.forEach((amount, i) => {
      assert.ok(Number.isInteger(amount) && amount >= 0 && amount <= arcs[i][3]);
      out[arcs[i][0]] += amount;
      out[arcs[i][1]] -= amount;
    });
    // Nothing appears or vanishes on the way: a node sends out at most its supply, or takes in at most its demand
    out.forEach((net, node) => assert.ok(net * Math.sign(supplies[node]) >= 0 && Math.abs(net) <= Math.abs(supplies[node])));
  }
});

test("flow is taken back when that is cheaper", () => {
  const arcs = [
    { from: "s", to: "a", cost: 1, capacity: 1 }, { from: "s", to: "b", cost: 4, capacity: 1 },
    { from: "a", to: "b", cost: 1, capacity: 1 }, { from: "a", to: "t", cost: 6, capacity: 1 }, { from: "b", to: "t", cost: 1, capacity: 1 },
  ];
  assert.deepEqual(minCostFlow(arcs, { s: 1, t: -1 }).flow, [1, 0, 1, 0, 1]);
  assert.deepEqual(minCostFlow(arcs, { s: 2, t: -2 }), { flow: [1, 1, 0, 1, 1], cost: 12, unsent: 0 });
  assert.equal(minCostFlow(arcs, { s: 5, t: -5 }).unsent, 3);
});

test("arcs without a limit, nothing to send, and costs that are not allowed", () => {
  assert.equal(minCostFlow([{ from: "s", to: "t", cost: 2 }], { s: 7, t: -7 }).cost, 14);
  assert.deepEqual(minCostFlow([{ from: "s", to: "t", cost: 2 }], {}), { flow: [0], cost: 0, unsent: 0 });
  assert.throws(() => minCostFlow([{ from: "s", to: "t", cost: -1 }], {}), RangeError);
});
