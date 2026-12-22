import assert from "node:assert/strict";
import { test } from "node:test";
import { dot, type Fraction } from "../../src/lib/or/fraction.ts";
import { isFeasible, type LinearProgram, linearProgram, planOf, simplex, type Solution } from "../../src/lib/or/simplex.ts";
import { close, program, trusted } from "./trusted.ts";

const column = (problem: LinearProgram, j: number) => problem.constraints.map((c) => c.coefficients[j]);
const text = (values: Fraction[]) => values.map(String).join(" ");

/** Checks the proof that comes with a verdict, in exact arithmetic and without trusting the solver. */
function checkProof(problem: LinearProgram, { status, x, value, prices, direction, proof }: Solution) {
  const { goal, objective, constraints } = problem;
  const better = goal === "max" ? 1 : -1;
  const rhs = constraints.map((c) => c.rhs);

  if (status === "optimal") {
    // A plan and prices with the same total. No plan can beat such prices, so both are optimal.
    assert.ok(isFeasible(problem, x!));
    assert.ok(dot(objective, x!).equals(value!));
    assert.ok(dot(prices!, rhs).equals(value!));
    constraints.forEach(({ relation }, i) => {
      if (relation !== "=") assert.ok(prices![i].sign * better * (relation === "<=" ? 1 : -1) >= 0);
    });
    objective.forEach((c, j) => assert.ok(dot(prices!, column(problem, j)).compare(c) * better >= 0));
  } else if (status === "unbounded") {
    assert.ok(isFeasible(problem, x!));
    assert.ok(direction!.every((d) => d.sign >= 0));
    assert.equal(dot(objective, direction!).sign, better);
    for (const { coefficients, relation } of constraints) {
      const change = dot(coefficients, direction!).sign;
      assert.ok(relation === "=" ? change === 0 : relation === "<=" ? change <= 0 : change >= 0);
    }
  } else {
    // The multiples add up to: something never positive must be at least something positive
    assert.equal(status, "infeasible");
    constraints.forEach(({ relation }, i) => {
      if (relation !== "=") assert.ok(proof![i].sign * (relation === ">=" ? 1 : -1) >= 0);
    });
    problem.names.forEach((_, j) => assert.ok(dot(proof!, column(problem, j)).sign <= 0));
    assert.equal(dot(proof!, rhs).sign, 1);
  }
}

test("500 problems: same verdict and value as HiGHS, each with an exact proof", () => {
  for (const one of trusted("lp")) {
    const problem = program(one);
    const solution = simplex(problem);
    const label = JSON.stringify(one);
    assert.equal(solution.status, one.status, label);
    if (one.value !== null) assert.ok(close(solution.value!.toNumber(), one.value), label);
    checkProof(problem, solution);
  }
});

test("the largest-coefficient rule reaches the same answers unless it cycles", () => {
  for (const one of trusted("lp")) {
    const solution = simplex(program(one), "largest");
    if (solution.status === "cycling") continue;
    assert.equal(solution.status, one.status);
    checkProof(program(one), solution);
  }
});

test("every step is a feasible basic solution, and none makes the objective worse", () => {
  for (const one of trusted("lp")) {
    const problem = program(one);
    const { steps, columns } = simplex(problem);
    steps.forEach((step, k) => {
      assert.ok(step.rhs.every((value) => value.sign >= 0));
      step.basis.forEach((j, i) => {
        assert.equal(text(step.rows.map((row) => row[j])), step.rows.map((_, r) => Number(r === i)).join(" "));
        assert.equal(step.reducedCosts[j].sign, 0);
      });
      if (step.phase === 2) {
        const x = planOf(step, problem.names.length);
        assert.ok(isFeasible(problem, x));
        assert.ok(dot(problem.objective, x).equals(step.value));
      }
      const before = steps[k - 1];
      if (before?.phase === step.phase) {
        const change = step.value.compare(before.value);
        assert.ok(step.phase === 1 || one.goal === "min" ? change <= 0 : change >= 0);
        assert.ok(before.move.kind === "pivot" || before.move.kind === "swap");
      }
    });
    assert.ok(columns.length >= problem.names.length);
  }
});

test("the workshop of the simplex chapter, tableau by tableau", () => {
  const { steps, x, value, prices } = simplex(linearProgram("max", [40, 30], [[[2, 1], "<=", 10], [[1, 2], "<=", 11]]), "largest");
  assert.deepEqual(steps.map((step) => [step.basis.join(" "), text(step.rhs), String(step.value)]), [
    ["2 3", "10 11", "0"],
    ["0 3", "5 6", "200"],
    ["0 1", "3 4", "240"],
  ]);
  assert.equal(text(steps[1].rows[1]), "0 3/2 -1/2 1");
  assert.equal(text(steps[1].reducedCosts), "0 10 -20 0");
  assert.equal(text(steps[2].rows[0]), "1 0 2/3 -1/3");
  assert.equal(text(steps[2].rows[1]), "0 1 -1/3 2/3");
  assert.deepEqual([text(x!), String(value), text(prices!)], ["3 4", "240", "50/3 20/3"]);
  const [first, second] = steps.map((step) => step.move);
  assert.ok(first.kind === "pivot" && second.kind === "pivot");
  assert.deepEqual([first.entering, first.leaving, first.ratios.map(String)], [0, 0, ["5", "11"]]);
  assert.deepEqual([second.entering, second.leaving, second.ratios.map(String)], [1, 1, ["10", "4"]]);
});

test("a known problem cycles under the largest-coefficient rule and not under Bland's", () => {
  // Chvátal, Linear Programming (1983), chapter 3: back to the first basis after six pivots
  const problem = linearProgram("max", [10, -57, -9, -24], [
    [[0.5, -5.5, -2.5, 9], "<=", 0],
    [[0.5, -1.5, -0.5, 1], "<=", 0],
    [[1, 0, 0, 0], "<=", 1],
  ]);
  const cycling = simplex(problem, "largest");
  assert.equal(cycling.status, "cycling");
  assert.equal(cycling.steps.length, 7);
  assert.deepEqual([...cycling.steps[6].basis].sort(), [...cycling.steps[0].basis].sort());
  const { status, value } = simplex(problem);
  assert.deepEqual([status, String(value)], ["optimal", "1"]);
});

test("special cases", () => {
  const none = simplex(linearProgram("max", [-1, 0], []));
  assert.deepEqual([none.status, text(none.x!)], ["optimal", "0 0"]);
  assert.equal(simplex(linearProgram("max", [1], [])).status, "unbounded");

  // Nothing to do in phase one when the origin already satisfies x1 - x2 >= 0
  const origin = simplex(linearProgram("max", [1, 1], [[[1, -1], ">=", 0], [[1, 1], "<=", 4]]));
  assert.ok(origin.status === "optimal" && origin.steps.every((step) => step.phase === 2));

  // The same equation twice: the second one stays behind as a row of zeros
  const twice = simplex(linearProgram("max", [1, 0], [[[1, 1], "=", 2], [[2, 2], "=", 4]]));
  assert.deepEqual([twice.status, text(twice.x!)], ["optimal", "2 0"]);

  // An artificial variable left at zero gives its place to a real one
  const swapped = simplex(linearProgram("min", [1, 1], [[[1, -1], "=", 0], [[1, 1], ">=", 2]]));
  assert.deepEqual([swapped.status, text(swapped.x!)], ["optimal", "1 1"]);

  assert.throws(() => linearProgram("max", [1, 2], [[[1], "<=", 3]]), RangeError);
});
