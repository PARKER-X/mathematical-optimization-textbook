import assert from "node:assert/strict";
import { test } from "node:test";
import { costCurve, withCost } from "../../src/lib/or/cost-curve.ts";
import { dot, Fraction, ONE, ZERO } from "../../src/lib/or/fraction.ts";
import { penalized, penaltyCurve } from "../../src/lib/or/penalty.ts";
import { linearProgram, simplex } from "../../src/lib/or/simplex.ts";
import { program, trusted } from "./trusted.ts";

const F = Fraction.of;
const text = (pieces: { from: Fraction; to: Fraction; x: Fraction[] }[] | null) => pieces?.map(({ from, to, x }) => `${from}..${to}: ${x.join(" ")}`);

test("the workshop as the profit of a valve goes from 0 to 120", () => {
  const workshop = linearProgram("max", [0, 50], [[[2, 1], "<=", 100], [[1, 2], "<=", 80]]);
  assert.deepEqual(text(costCurve(workshop, [ONE, ZERO], ZERO, F(120))), ["0..25: 0 40", "25..100: 40 20", "100..120: 50 0"]);
});

test("the clinic as the penalty for a missing nurse goes up", () => {
  const clinic = linearProgram("min", [200, 300], [[[1, 1], ">=", 6], [[1, 0], "<=", 4]]);
  assert.deepEqual(text(penaltyCurve(penalized(clinic), F(1000))), ["0..200: 0 0 6", "200..300: 4 0 2", "300..1000: 4 2 0"]);
});

test("random problems: every piece is best in its middle and at its ends, and the pieces fit together", () => {
  let checked = 0;
  for (const one of trusted("lp")) {
    const problem = program(one);
    const direction = problem.names.map((_, j) => F(j === 0 ? 1 : 0));
    const pieces = costCurve(problem, direction, F(-5), F(20));
    if (!pieces) continue;
    checked++;
    assert.ok(pieces[0].from.equals(-5) && pieces[pieces.length - 1].to.equals(20));
    pieces.forEach(({ from, to, x, slope }, i) => {
      if (i > 0) assert.ok(from.equals(pieces[i - 1].to) && (slope.compare(pieces[i - 1].slope) > 0) === (problem.goal === "max"));
      for (const t of [from, from.plus(to).over(2), to]) {
        const now = problem.objective.map((value, j) => value.plus(direction[j].times(t)));
        assert.ok(withCost(problem, direction, t).value!.equals(dot(now, x)), JSON.stringify(one));
      }
    });
  }
  assert.ok(checked > 30, `${checked} checked`);
});

test("random problems: a large penalty finds the best plan, or the smallest shortage if there is none", () => {
  let [feasible, infeasible] = [0, 0];
  for (const one of trusted("lp")) {
    const problem = program(one);
    const { value, status, steps } = simplex(problem);
    const penalty = penalized(problem);
    const pieces = penaltyCurve(penalty);
    if (!pieces || status === "unbounded") continue;
    const { x, slope } = pieces[pieces.length - 1];
    if (status === "optimal") {
      feasible++;
      assert.ok(slope.sign === 0 && dot(problem.objective, x.slice(0, problem.names.length)).equals(value!), JSON.stringify(one));
    } else {
      infeasible++;
      assert.ok(slope.abs().equals(steps[steps.length - 1].value), "the last slope is what phase one ends with");
    }
  }
  assert.ok(feasible > 20 && infeasible > 5, `${feasible} and ${infeasible}`);
});
