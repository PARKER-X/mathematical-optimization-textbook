import assert from "node:assert/strict";
import test from "node:test";
import { closestInPolygon } from "../../src/lib/or/closest.ts";

const SQUARE: [number, number][] = [[0, 0], [4, 0], [4, 4], [0, 4]];

test("sides, corners and the inside of a square", () => {
  assert.deepEqual(closestInPolygon(SQUARE, [6, 2]), { point: [4, 2], inside: false });
  assert.deepEqual(closestInPolygon(SQUARE, [7, 8]), { point: [4, 4], inside: false });
  assert.equal(closestInPolygon(SQUARE, [1, 3]).inside, true);
  assert.equal(closestInPolygon(SQUARE, [4, 2]).inside, true);
});

test("a point in a dent is outside", () => {
  const dent: [number, number][] = [[1, 1], [6, 1], [6, 6], [1, 6], [3.5, 3.5]];
  assert.equal(closestInPolygon(dent, [1.5, 3.5]).inside, false);
  assert.equal(closestInPolygon(dent, [4, 3.5]).inside, true);
});
