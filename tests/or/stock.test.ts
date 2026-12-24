import assert from "node:assert/strict";
import { test } from "node:test";
import { bestAmount, runShop, type Shop } from "../../src/lib/or/stock.ts";

const steady: Shop = { demand: 50, spread: 0, wait: 4, waitSpread: 0, days: 24000, perOrder: 150, perUnitDay: 4 / 240, perMissing: 5 };

test("without chance, the cost is the one of the formula, and nothing is missing", () => {
  for (const amount of [400, 950, 1500, 2000]) {
    const { cost, missing, orders, rounds, goodRounds } = runShop(steady, amount, 200);
    const years = 100;
    const formula = (150 * 12000) / amount + (4 * amount) / 2;
    assert.ok(Math.abs(cost.total / years - formula) / formula < 0.01, `${amount}: ${cost.total / years} is not ${formula}`);
    assert.equal(missing, 0);
    assert.ok(goodRounds === rounds && Math.abs(orders - (steady.days * 50) / amount) <= 1);
  }
  assert.ok(Math.abs(bestAmount(steady) - 948.683) < 1e-3);
});

test("with chance, the share of good rounds and of missing units is near the theory", () => {
  const shop: Shop = { ...steady, spread: 12, waitSpread: 0, days: 1_000_000 };
  // Demand during 4 days: mean 200, standard deviation 24. The level is checked once a day, so it is undershot by 25 on average.
  const { rounds, goodRounds, missing, sold, stock } = runShop(shop, 950, 250);
  assert.ok(goodRounds / rounds > 0.75 && goodRounds / rounds < 0.95);
  assert.ok(missing / sold < 0.01);
  assert.equal(stock.length, shop.days + 1);
});

test("the customers do not depend on the policy", () => {
  const shop: Shop = { ...steady, spread: 12, waitSpread: 1.5, days: 240 };
  assert.equal(runShop(shop, 500, 200, 3).sold, runShop(shop, 1500, 400, 3).sold);
  assert.notEqual(runShop(shop, 500, 200, 3).sold, runShop(shop, 500, 200, 4).sold);
});
