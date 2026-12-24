import assert from "node:assert/strict";
import { test } from "node:test";
import { restart } from "../../src/lib/or/dual-simplex.ts";
import { Fraction } from "../../src/lib/or/fraction.ts";
import { linearProgram, simplex } from "../../src/lib/or/simplex.ts";
import { program, trusted } from "./trusted.ts";

test("a restart ends where a new start does, for 120 problems with nine changes each", () => {
  let compared = 0;
  for (const one of trusted("curve")) {
    const problem = program(one);
    const old = simplex(problem);
    for (let k = 0; k < 9; k++) {
      const rhs = problem.constraints.map((c, i) => (i === one.row ? Fraction.of(-10 + 5 * k) : c.rhs));
      const steps = restart(problem, old, rhs);
      if (!steps) continue;
      const fresh = simplex({ ...problem, constraints: problem.constraints.map((c, i) => ({ ...c, rhs: rhs[i] })) });
      const end = steps[steps.length - 1];
      assert.equal(end.move.kind, fresh.status, JSON.stringify(one));
      if (fresh.value) assert.ok(end.value.equals(fresh.value), JSON.stringify(one));
      const better = problem.goal === "max" ? 1 : -1;
      steps.forEach((step, i) => {
        // The reduced costs stay in order all the time, and the value only gets worse
        step.reducedCosts.forEach((cost, j) => assert.ok(cost.sign !== better || old.columns[j].kind === "artificial"));
        if (i > 0) assert.ok(step.value.compare(steps[i - 1].value) * better <= 0);
      });
      compared++;
    }
  }
  assert.ok(compared > 800, `${compared}`);
});

test("the examples of the chapter", () => {
  const apex = linearProgram("max", [40, 50], [[[2, 1], "<=", 100], [[1, 2], "<=", 80], [[0, 1], "<=", 40]]);
  const steps = restart(apex, simplex(apex), [100, 80, 10].map((value) => Fraction.of(value)))!;
  assert.deepEqual(steps.map(({ value }) => String(value)), ["2600", "2300"]);
  const move = steps[0].move;
  assert.ok(move.kind === "pivot");
  assert.equal(String(move.ratios[move.entering]), "30");
  const clinic = linearProgram("min", [200, 300], [[[1, 1], ">=", 6], [[1, 0], "<=", 4], [[1, 1], "<=", 9]]);
  const beds = restart(clinic, simplex(clinic), [6, 4, 4].map((value) => Fraction.of(value)))!;
  assert.equal(beds[beds.length - 1].move.kind, "infeasible");
});
