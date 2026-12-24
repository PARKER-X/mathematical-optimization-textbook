import assert from "node:assert/strict";
import { test } from "node:test";
import { randomNumbers } from "../../src/lib/or/queue.ts";
import { boxTable, traceBox, vanPlan, type Vans, vanTable } from "../../src/lib/or/stages.ts";

test("the table finds the best box, and the way back finds its items", () => {
  const random = randomNumbers(3);
  for (let round = 0; round < 80; round++) {
    const items = Array.from({ length: 5 }, () => ({ weight: 1 + Math.floor(6 * random()), value: 1 + Math.floor(9 * random()) }));
    const room = 4 + Math.floor(10 * random());
    let best = 0;
    for (let set = 0; set < 32; set++) {
      const chosen = items.filter((_, i) => (set >> i) & 1);
      if (chosen.reduce((sum, { weight }) => sum + weight, 0) <= room) best = Math.max(best, chosen.reduce((sum, { value }) => sum + value, 0));
    }
    const table = boxTable(items, room);
    const { taken } = traceBox(items, table);
    assert.equal(table[5][room], best);
    assert.equal(taken.reduce((sum, i) => sum + items[i].value, 0), best);
    assert.ok(taken.reduce((sum, i) => sum + items[i].weight, 0) <= room);
  }
});

test("the van plan is the cheapest of all plans", () => {
  const vans: Vans = { price: 100, care: [15, 25, 45], sold: [60, 35, 15], years: 4 };
  const cells = vanTable(vans);
  assert.equal(cells[0][1].cost, 150);
  assert.deepEqual(vanPlan(cells), [1, 2, 1, 2, 1]);
  for (const price of [60, 80, 100, 140, 200]) {
    const one = { ...vans, price };
    let best = Infinity;
    for (let plan = 0; plan < 16; plan++) {
      let [age, cost] = [1, 0];
      for (let year = 0; year < 4; year++) {
        if ((plan >> year) & 1) [cost, age] = [cost + price - one.sold[age - 1] + 15, 1];
        else if (age < 3) [cost, age] = [cost + one.care[age], age + 1];
        else cost = Infinity;
      }
      best = Math.min(best, cost - one.sold[age - 1]);
    }
    assert.equal(vanTable(one)[0][1].cost, best);
  }
});
