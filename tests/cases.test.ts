import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { splitBudget } from "../src/lib/cases/ad-budget.ts";
import { highestReturn, solvePortfolio } from "../src/lib/cases/portfolio.ts";
import { type StudyName, studyOf } from "../src/lib/cases/studies.ts";
import { solveStudy } from "../src/lib/cases/study.ts";
import { solve } from "./solver/solver.ts";

/**
 * The interactives of the case studies and the Python listings beside them answer the same questions, so both must
 * give the same answers. The output of the listings is saved in code/.
 */
const output = (file: string) => fs.readFileSync(new URL(`../code/${file}.py.out`, import.meta.url), "utf8");
const numbers = (text: string) => (text.match(/-?\d+(\.\d*)?/g) ?? []).map(Number);
const after = (text: string, label: string) => numbers(text.slice(text.indexOf(label) + label.length))[0];
const near = (actual: number[], expected: number[], tolerance: number) => {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) <= tolerance, `${actual} is not ${expected}`));
};

const best = (name: StudyName, change = {}) => solveStudy(solve, studyOf(name), change);
/** The saved lines of a listing, without separators in large numbers */
const linesOf = (file: string) => output(file).replace(/(\d),(?=\d{3})/g, "$1").split("\n").slice(1);

test("the best plans of the linear cases cost what the listings say", () => {
  const saved: [StudyName, file: string, line: number, position: number][] = [
    ["production", "project-production-and-manufacturing/workshop", 0, 3],
    ["facility", "project-warehouse-location-and-vrp/warehouses", 0, 0],
    ["routes", "project-warehouse-location-and-vrp/five_shops", 2, 1],
    ["inventory", "project-inventory-and-workforce/orders", 0, 0],
    ["shifts", "project-inventory-and-workforce/shifts", 0, 3],
    ["energy", "case-studies-energy-and-portfolio/battery", 0, 0],
    ["network", "case-studies-telecom-pricing-capital/traffic", 0, 0],
    ["projects", "case-studies-telecom-pricing-capital/lists", 7, 1],
  ];
  for (const [name, file, line, position] of saved) near([best(name).value!], [numbers(linesOf(file)[line])[position]], 1e-3);
});

test("orders: no plan when the first week cannot be covered, and three orders when a truck is cheap", () => {
  assert.equal(best("inventory", { start: 140 }).x, null);
  const orders = Object.entries(best("inventory", { fee: 100 }).x!).filter(([name, amount]) => /^q\d$/.test(name) && amount > 0.5);
  assert.deepEqual(orders.map(([, amount]) => Math.round(amount)), [170, 150, 200]);
});

test("portfolio: same risk and weights as the listing for each target", () => {
  const rows = linesOf("case-studies-energy-and-portfolio/by_equations").slice(1, 5).map(numbers);
  for (const [target, deviation, ...weights] of rows) {
    const mix = solvePortfolio(target / 100, 1)!;
    near([100 * mix.deviation], [deviation], 0.006);
    near(mix.weights.map((weight) => 100 * weight), weights, 0.06);
  }
});

test("portfolio: the highest return can be reached and nothing above it", () => {
  for (const cap of [0.3, 0.45, 0.6, 1]) {
    near([solvePortfolio(highestReturn(cap), cap)!.expected], [highestReturn(cap)], 1e-6);
    assert.equal(solvePortfolio(highestReturn(cap) + 1e-4, cap), null);
  }
});

test("advertising: same split, orders and price as the listing", () => {
  const lines = linesOf("case-studies-telecom-pricing-capital/split");
  for (const [i, budget] of [50, 200, 400].entries()) {
    const { spend, conversions, price } = splitBudget(budget);
    const [, orders, , slope] = numbers(lines[3 * i]);
    near([conversions, price], [orders, slope], 0.051);
    near(spend, numbers(lines[3 * i + 2]), 0.051);
  }
});
