import assert from "node:assert/strict";
import test from "node:test";
import { facilities, knapsack, lotSizing, sets, solveClassic } from "../../src/lib/or/classic-models.ts";

test("a knapsack where the best ratio misleads", () => {
  const found = solveClassic(knapsack([["a", 60, 10], ["b", 100, 20], ["c", 120, 30]], 50));
  assert.deepEqual(found.on, [false, true, true]);
  assert.equal(found.value, 220);
  assert.equal(found.bound.toNumber(), 240);
});

test("three pairs of three places: the relaxation takes a half of each", () => {
  const pairs: [string, number, string][] = [["x", 1, "AB"], ["y", 1, "BC"], ["z", 1, "AC"]];
  const cover = solveClassic(sets("cover", pairs, ["A", "B", "C"]));
  assert.equal(cover.value, 2);
  assert.equal(cover.bound.toNumber(), 1.5);
  const pack = solveClassic(sets("pack", pairs, ["A", "B", "C"]));
  assert.equal(pack.value, 1);
  assert.equal(pack.bound.toNumber(), 1.5);
});

test("facilities serve each customer from the cheapest open site", () => {
  const model = facilities([["north", 5, [1, 9]], ["south", 6, [9, 1]]], ["Ann", "Bob"]);
  assert.equal(model.evaluate([true, false]).value, 15);
  assert.equal(model.evaluate([true, true]).value, 13);
  assert.equal(model.evaluate([false, false]).needs[0].ok, false);
  assert.equal(solveClassic(model).value, 13);
});

test("lot sizing: the relaxation has no gap", () => {
  const model = lotSizing([20, 50, 10, 50, 50], 100, 1);
  const { value, bound } = solveClassic(model);
  assert.equal(value, bound.toNumber());
  assert.equal(model.evaluate([false, true, true, true, true]).needs[0].ok, false);
});
