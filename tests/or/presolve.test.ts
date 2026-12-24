import assert from "node:assert/strict";
import { test } from "node:test";
import { eliminate, entriesOf, fewestFirst, type Pattern } from "../../src/lib/or/elimination.ts";
import { asProblem, presolve } from "../../src/lib/or/presolve.ts";
import { linearProgram, type Relation, simplex } from "../../src/lib/or/simplex.ts";

/** The same numbers in every run. */
function random(seed: number) {
  let state = seed;
  return (below: number) => (state = (state * 48271) % 2147483647) % below;
}

test("presolve keeps the verdict and the best value of 3,000 problems", () => {
  const next = random(11);
  const seen = { smaller: 0, solved: 0, infeasible: 0, unbounded: 0 };
  for (let k = 0; k < 3000; k++) {
    const n = 1 + next(4);
    const row = (): [number[], Relation, number] => [
      Array.from({ length: n }, () => (next(2) ? next(9) - 3 : 0)),
      (["<=", "<=", ">=", "="] as const)[next(4)],
      next(24) - 4,
    ];
    const problem = linearProgram(next(2) ? "max" : "min", Array.from({ length: n }, () => next(9) - 4), Array.from({ length: 1 + next(5) }, row));
    const { start, steps, status } = presolve(problem);
    seen[status]++;
    const truth = simplex(problem);
    const end = steps.at(-1)?.after ?? start;
    if (status === "infeasible") assert.equal(truth.status, "infeasible");
    // A variable that can grow without limit says so only if there is a plan at all
    else if (status === "unbounded") assert.notEqual(truth.status, "optimal");
    else {
      const small = simplex(asProblem(problem, end));
      assert.equal(small.status, truth.status, `problem ${k}: ${steps.map((one) => one.move.kind).join(", ")}`);
      if (truth.value) assert.ok(small.value!.equals(truth.value));
    }
  }
  assert.ok(Math.min(...Object.values(seen)) > 100, JSON.stringify(seen));
});

test("the order decides how full a basis with one full row and column becomes", () => {
  for (const n of [5, 50]) {
    const arrow: Pattern = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j || i === 0 || j === 0));
    const added = (order: number[]) => eliminate(arrow, order).fill.flat().length;
    const given = [...arrow.keys()];
    assert.equal(entriesOf(arrow) + added(given), n * n);
    assert.equal(added([...given].reverse()), 0);
    assert.equal(added(fewestFirst(arrow)), 0);
  }
});

test("the places of the entries agree with an elimination in numbers", () => {
  const next = random(5);
  for (let k = 0; k < 200; k++) {
    const n = 2 + next(8);
    const numbers = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 50 + next(50) : next(3) ? 0 : 1 + next(1000) / 1000)));
    const pattern = numbers.map((row) => row.map((v) => v !== 0));
    const { fill } = eliminate(pattern, [...pattern.keys()]);
    for (let p = 0; p < n; p++) for (let i = p + 1; i < n; i++) {
      const factor = numbers[i][p] / numbers[p][p];
      for (let j = p + 1; j < n; j++) numbers[i][j] -= factor * numbers[p][j];
    }
    const full = numbers.flat().filter((v) => v !== 0).length;
    assert.equal(full, entriesOf(pattern) + fill.flat().length);
  }
});
