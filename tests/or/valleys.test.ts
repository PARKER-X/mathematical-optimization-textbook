import assert from "node:assert/strict";
import { test } from "node:test";
import { bowl, searchValleys, type Wave } from "../../src/lib/or/valleys.ts";

const wave = (bend: number, tilt: number, height: number, speed: number): Wave => ({
  f: (x) => bend * x * x + tilt * x + height * Math.cos(speed * x),
  slope: (x) => 2 * bend * x + tilt - height * speed * Math.sin(speed * x),
  most: Math.max(0, height * speed * speed - 2 * bend),
  from: -3.5,
  to: 3.5,
});
const waves = [wave(0.12, 0.15, 1.1, 1.6), wave(0.05, 0.1, 0.8, 3), wave(0.3, -0.2, 0.5, 5), wave(1, 0, 0.1, 1)];

test("a bowl bends up, touches the curve at its ends and lies below it", () => {
  for (const one of waves) {
    for (const [low, high] of [[-3.5, 3.5], [-1, 0.4]]) {
      const under = bowl(one, low, high);
      const at = (k: number) => low + (k / 100) * (high - low);
      for (let k = 0; k <= 100; k++) assert.ok(under(at(k)) <= one.f(at(k)) + 1e-9);
      for (let k = 1; k < 100; k++) assert.ok(under(at(k - 1)) + under(at(k + 1)) - 2 * under(at(k)) > -1e-9);
      assert.ok(Math.abs(under(low) - one.f(low)) < 1e-9 && Math.abs(under(high) - one.f(high)) < 1e-9);
    }
  }
});

test("the search ends at the lowest point of a fine grid, and the floors never lie", () => {
  for (const one of waves) {
    const lowest = Math.min(...Array.from({ length: 70001 }, (_, k) => one.f(-3.5 + k * 1e-4)));
    const steps = searchValleys(one);
    for (const { floor, best } of steps) assert.ok(floor <= lowest + 1e-9 && best.value >= lowest - 1e-6);
    const last = steps.at(-1)!;
    assert.equal(last.open.length, 0);
    assert.ok(last.best.value - lowest < 1.1e-3);
    steps.slice(1).forEach(({ floor }, k) => assert.ok(floor >= steps[k].floor - 1e-9));
  }
});
