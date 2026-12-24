import assert from "node:assert/strict";
import { test } from "node:test";
import { roundedMix } from "../../src/lib/or/cuts.ts";
import { dot, Fraction } from "../../src/lib/or/fraction.ts";
import { isFeasible, linearProgram, simplex } from "../../src/lib/or/simplex.ts";

const problem = linearProgram("max", [3, 4], [[[3, 5], "<=", 21], [[3, 1], "<=", 18]]);
const twelfths = (...parts: number[]) => parts.map((part) => new Fraction(BigInt(part), 12n));

test("no mix loses a whole plan", () => {
  const plans = Array.from({ length: 49 }, (_, i) => [i % 7, Math.floor(i / 7)].map(Fraction.of)).filter((plan) => isFeasible(problem, plan));
  assert.equal(plans.length, 21);
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
    const { cut } = roundedMix(problem.constraints, twelfths(i, j));
    for (const plan of plans) assert.ok(dot(cut.coefficients, plan).compare(cut.rhs) <= 0, `${i} ${j}`);
  }
});

test("two good cuts make the corner whole", () => {
  const cuts = [twelfths(2, 2), twelfths(7, 1)].map((weights) => roundedMix(problem.constraints, weights).cut);
  assert.deepEqual(cuts.map(({ coefficients, rhs }) => [...coefficients, rhs].map(Number)), [[1, 1, 6], [2, 3, 13]]);
  const best = simplex({ ...problem, constraints: [...problem.constraints, ...cuts] });
  assert.ok(best.value!.equals(19));
});

test("a mix with a negative weight is refused", () => {
  assert.throws(() => roundedMix(problem.constraints, twelfths(-1, 2)));
});
