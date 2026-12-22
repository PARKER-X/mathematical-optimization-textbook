import assert from "node:assert/strict";
import { test } from "node:test";
import { dot, Fraction } from "../../src/lib/or/fraction.ts";
import { corners, regionInside } from "../../src/lib/or/plane.ts";
import { isFeasible, linearProgram, simplex } from "../../src/lib/or/simplex.ts";
import { program, trusted } from "./trusted.ts";

const text = (points: Fraction[][]) => points.map((point) => point.join(",")).join(" ");

test("the corners of the workshop, in order around it", () => {
  const problem = linearProgram("max", [40, 30], [[[2, 1], "<=", 10], [[1, 2], "<=", 11]]);
  assert.equal(text(corners(problem)), "0,0 5,0 3,4 0,11/2");
  assert.equal(text(regionInside(problem, Fraction.of(20), Fraction.of(20))), "0,0 5,0 3,4 0,11/2");
  assert.equal(text(regionInside(problem, Fraction.of(4), Fraction.of(20))), "0,0 4,0 4,2 3,4 0,11/2");
});

test("the best corner is the best plan, and the region in a box is exactly the feasible part", () => {
  const flat = trusted("lp").filter((one) => one.c.length === 2);
  assert.ok(flat.length > 50);
  for (const one of flat) {
    const problem = program(one);
    const { status, value } = simplex(problem);
    const found = corners(problem);
    assert.equal(found.length === 0, status === "infeasible");
    const best = (points: Fraction[][]) =>
      points.map((point) => dot(problem.objective, point)).reduce((a, b) => (a.compare(b) * (one.goal === "max" ? 1 : -1) >= 0 ? a : b));
    if (status === "optimal") assert.ok(best(found).equals(value!));

    const size = Fraction.of(7);
    const region = regionInside(problem, size, size);
    const boxed = { ...problem, constraints: [...problem.constraints, ...linearProgram("max", [0, 0], [[[1, 0], "<=", 7], [[0, 1], "<=", 7]]).constraints] };
    assert.ok(region.every((point) => isFeasible(boxed, point)));
    const inBox = simplex(boxed);
    assert.equal(region.length === 0, inBox.status === "infeasible");
    if (region.length > 0) assert.ok(best(region).equals(inBox.value!));
    assert.deepEqual(new Set(corners(boxed).map((p) => p.join())), new Set(region.map((p) => p.join()).filter((p) => corners(boxed).some((c) => c.join() === p))));
  }
});

test("regions without an area", () => {
  const size = Fraction.of(10);
  assert.equal(text(regionInside(linearProgram("max", [1, 1], [[[1, 1], "=", 4]]), size, size)), "4,0 0,4");
  assert.equal(text(regionInside(linearProgram("max", [1, 1], [[[1, 1], "<=", 0]]), size, size)), "0,0");
  assert.equal(text(regionInside(linearProgram("max", [1, 1], [[[1, 1], "<=", -1]]), size, size)), "");
});
