import assert from "node:assert/strict";
import { test } from "node:test";
import { type Method, nearestStops, searchTour, SHORTEST, STOPS, tourLength } from "../../src/lib/or/tours.ts";

const isTour = (tour: number[]) => assert.deepEqual([...tour].sort((a, b) => a - b), [...STOPS.keys()]);

test("every moment is a full tour with the right length, and never below the proved shortest one", () => {
  STOPS.forEach((_, start) => isTour(nearestStops(start)));
  for (const method of ["better", "anneal", "rebuild"] as Method[])
    for (let seed = 1; seed < 6; seed++) {
      const moments = searchTour(method, seed, 4000);
      assert.equal(moments.length, 101);
      for (const { tour, length } of moments) {
        isTour(tour);
        assert.ok(Math.abs(tourLength(tour) - length) < 1e-6);
        assert.ok(length > SHORTEST - 0.01);
      }
      if (method !== "anneal") moments.slice(1).forEach(({ length }, i) => assert.ok(length <= moments[i].length + 1e-9));
    }
});

test("with many tries, the shortest tour is found, and annealing beats going downhill on average", () => {
  const ends = (method: Method) => Array.from({ length: 20 }, (_, seed) => searchTour(method, seed + 1, 20000).at(-1)!.length);
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const [better, anneal, rebuild] = [ends("better"), ends("anneal"), ends("rebuild")];
  assert.ok(Math.min(...rebuild) < SHORTEST + 0.01);
  assert.ok(mean(anneal) < mean(better));
  assert.ok(mean(rebuild) < mean(better));
});
