import assert from "node:assert/strict";
import { test } from "node:test";
import { solveWorkshop } from "../../src/lib/or/workshop.ts";

const solve = (machining_hours: number, assembly_hours: number, profit_valve: number, profit_pump: number, integer_only = false) =>
  solveWorkshop({ machining_hours, assembly_hours, profit_valve, profit_pump, integer_only });

test("the workshop as the book describes it", () => {
  assert.deepEqual(solve(100, 80, 40, 50), {
    status: "Optimal",
    x: { valves: 40, pumps: 20 },
    slack: { machining: 0, assembly: 0 },
    objective: 2600,
    shadow_prices: { machining_usd_per_hr: 10, assembly_usd_per_hr: 20 },
    directional_duals: { machining_plus: 10, machining_minus: 10, assembly_plus: 20, assembly_minus: 20 },
    allowable_rhs: { machining: [40, 160], assembly: [50, 200] },
    degenerate: false,
    alternative_optima: false,
    lp_bound: 2600,
  });
});

test("a degenerate corner has two prices, and a tie is reported", () => {
  const corner = solve(8, 16, 40, 50);
  assert.deepEqual([corner.degenerate, corner.directional_duals?.machining_plus, corner.directional_duals?.machining_minus], [true, 10, 50]);
  assert.deepEqual(corner.allowable_rhs?.machining, [8, 32]);
  assert.equal(solve(100, 80, 40, 20).alternative_optima, true);
  assert.deepEqual(solve(100, 20, 40, 10).allowable_rhs?.machining, [40, null]);
});

test("whole numbers", () => {
  const whole = solve(10.5, 11, 40, 30, true);
  assert.deepEqual([whole.x, whole.objective, whole.lp_bound, whole.integrality_gap], [{ valves: 3, pumps: 4 }, 240, 248.33, 8.33]);
});

test("input that makes no sense does not crash", () => {
  for (const bad of [NaN, -5, 0, Infinity]) assert.equal(solve(bad, 80, bad, 50).status, "Optimal");
});
