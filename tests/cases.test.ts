import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { splitBudget } from "../src/lib/cases/ad-budget.ts";
import { solveFacility } from "../src/lib/cases/facility.ts";
import { solveInventory } from "../src/lib/cases/inventory.ts";
import { highestReturn, solvePortfolio } from "../src/lib/cases/portfolio.ts";
import { solveProduction } from "../src/lib/cases/production.ts";

/**
 * The interactives of the case studies open on the data of the Python listings beside them, so both must give the
 * same answers. The listings solve them with CBC and CVXPY, and their output is saved in code/.
 */
const output = (file: string) => fs.readFileSync(new URL(`../code/${file}.py.out`, import.meta.url), "utf8");
const numbers = (text: string) => (text.match(/-?\d+(\.\d*)?/g) ?? []).map(Number);
const after = (text: string, label: string) => numbers(text.slice(text.indexOf(label) + label.length))[0];
const near = (actual: number[], expected: number[], tolerance: number) => {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) <= tolerance, `${actual} is not ${expected}`));
};

test("production: same plan and profit as the listing", () => {
  const saved = output("project-production-and-manufacturing/project_a_production_milp");
  const { units, profit, products } = solveProduction({ cncHours: 120, manifoldSetupFee: 450, valveMargin: 40 });
  assert.equal(profit, after(saved, "Net Profit:"));
  products.forEach(({ name }, i) => assert.equal(units[i], after(saved.slice(saved.indexOf(name)), "qty=")));
});

test("facility: same warehouses and cost as the listing", () => {
  const saved = output("project-warehouse-location-and-vrp/project_b_facility_location");
  const { best } = solveFacility({ demandScale: 1, northLease: 50000, allowOverflow: false });
  assert.equal(best!.total, after(saved, "Cost:"));
  best!.sites.forEach(({ name, open }) => assert.equal(open, saved.includes(`OPEN ${name}`)));
});

test("facility: no plan when demand is above all capacity, unless overflow is allowed", () => {
  const request = { demandScale: 2, northLease: 50000, allowOverflow: false };
  assert.equal(solveFacility(request).best, null);
  assert.equal(solveFacility({ ...request, allowOverflow: true }).best!.overflow, 200);
});

test("inventory: same orders, stock and cost as the listing", () => {
  const saved = output("project-inventory-and-workforce/project_c_inventory_milp");
  const plan = solveInventory({ initialStock: 160, safetyStock: 30, orderFee: 250 })!;
  assert.equal(plan.cost, after(saved, "Total Cost:"));
  const weeks = saved.split("\n").filter((line) => line.includes("Week")).map(numbers);
  assert.deepEqual(plan.orders.map((order, i) => [i + 1, order, plan.stock[i]]), weeks);
});

test("inventory: no plan when the first week cannot be covered", () => {
  assert.equal(solveInventory({ initialStock: 140, safetyStock: 30, orderFee: 250 }), null);
});

test("portfolio: same risk and weights as the listing for each target", () => {
  const lines = output("case-studies-energy-and-portfolio/case_study_efficient_frontier").split("\n").filter((line) => line.startsWith("Target="));
  assert.equal(lines.length, 4);
  for (const [target, deviation, ...weights] of lines.map(numbers)) {
    const mix = solvePortfolio(target, 1)!;
    near([mix.deviation], [deviation], 1e-4);
    near(mix.weights, weights, 1e-3);
  }
});

test("portfolio: the highest return can be reached and nothing above it", () => {
  for (const cap of [0.3, 0.45, 0.6, 1]) {
    near([solvePortfolio(highestReturn(cap), cap)!.expected], [highestReturn(cap)], 1e-6);
    assert.equal(solvePortfolio(highestReturn(cap) + 1e-4, cap), null);
  }
});

test("advertising: same split, conversions and price as the listing", () => {
  const saved = output("case-studies-telecom-pricing-capital/case_study_ad_allocation_nlp");
  const { spend, conversions, price } = splitBudget(200);
  near(spend, numbers(saved.slice(saved.indexOf("["), saved.indexOf("]"))), 0.02);
  near([conversions, price], [after(saved, "Conversions:"), after(saved, "mu*:")], 0.006);
});
