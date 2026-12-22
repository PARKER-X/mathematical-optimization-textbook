import assert from "node:assert/strict";
import { test } from "node:test";
import { branchAndBound } from "../../src/lib/or/branch-and-bound.ts";
import { explainNode, explainProof, explainStep } from "../../src/lib/or/explain.ts";
import { Fraction } from "../../src/lib/or/fraction.ts";
import { parseProblem, show, showConstraint, showPoint, showSum } from "../../src/lib/or/notation.ts";
import { type LinearProgram, linearProgram, simplex } from "../../src/lib/or/simplex.ts";
import { program, trusted } from "./trusted.ts";

function read(text: string): LinearProgram {
  const result = parseProblem(text);
  assert.ok("problem" in result, "error" in result ? result.error : "");
  return result.problem;
}

const write = ({ goal, objective, constraints, names }: LinearProgram) =>
  [`${goal} ${showSum(objective, names)}`, ...constraints.map((c) => showConstraint(c, names))].join("; ");

test("what people type", () => {
  const same: [string, string][] = [
    ["max 40x1 + 30x2\n2x1 + x2 <= 10\nx1 + 2x2 <= 11", "max 40x₁ + 30x₂; 2x₁ + x₂ ≤ 10; x₁ + 2x₂ ≤ 11"],
    ["Maximize Z = 40*x_1 + 30·x₂ ; s.t. 2x1+x2≤10; subject to: x1 + 2 x2 < 11; x1 >= 0; x2 ≥ 0", "max 40x₁ + 30x₂; 2x₁ + x₂ ≤ 10; x₁ + 2x₂ ≤ 11"],
    ["minimise: x - y/2\n2/3x − .5y >= -1.5", "min x − 0.5y; (2/3)x − 0.5y ≥ −1.5"],
    ["max x1\n10 >= 2x1 + 3\nx1 + 4 = x2 - 1", "max x₁; −2x₁ ≥ −7; x₁ − x₂ = −5"],
    ["max x10 + x9 + x2; x2 + (1/3)x9 + x10 => 3", "max x₂ + x₉ + x₁₀; x₂ + (1/3)x₉ + x₁₀ ≥ 3"],
    ["max valves + 2pumps; pumps <= 3; valves + valves <= 3", "max valves + 2pumps; pumps ≤ 3; 2valves ≤ 3"],
    ["min 0x1 + x2; x1 >= 1; -x2 <= 0", "min x₂; x₁ ≥ 1"],
  ];
  for (const [typed, expected] of same) assert.equal(write(read(typed)), expected);
});

test("what cannot be read says what to change", () => {
  const wrong: [string, RegExp][] = [
    ["", /Start with the objective/], ["2x1 <= 3", /Start with the objective/], ["maxx1", /Start with the objective/],
    ["max", /missing/], ["max 3", /constant/], ["max x1 + 5; x1 <= 2", /constant/],
    ["max x1; x1 + 2", /exactly one/], ["max x1; 1 <= x1 <= 2", /exactly one/], ["max x1; x1 <=", /missing/],
    ["max x1*x2; x1 <= 2", /linear/], ["max x1^2; x1 <= 2", /linear/], ["max 2x1 3x2; x1 <= 2", /Write \+ or -/],
    ["max x1; 0 <= 2", /no variable/], ["max x1; x1 - x1 <= 2", /no variable/], ["max x1/0; x1 <= 2", /zero/],
    ["max x1; s1 <= 2", /needs for itself/], ["max x1; x1 <= 1e5", /in full/], ["max 3(x1 + x2); x1 <= 2", /linear/], ["max x1; x1 <= two + !", /not a number/],
  ];
  for (const [typed, expected] of wrong) {
    const result = parseProblem(typed);
    assert.ok("error" in result, typed);
    assert.match(result.error, expected, typed);
  }
});

test("a written problem is read back unchanged", () => {
  for (const one of trusted("lp")) {
    const problem = program(one);
    if (problem.names.some((_, j) => problem.objective[j].sign === 0 && problem.constraints.every((c) => c.coefficients[j].sign === 0))) continue;
    if (problem.objective.every((value) => value.sign === 0)) continue;
    const again = read(write(problem));
    assert.equal(String(again.objective), String(problem.objective));
    assert.equal(simplex(again).status, one.status);
    assert.equal(String(simplex(again).value), String(simplex(problem).value));
  }
});

test("numbers for people", () => {
  const shown: [string, string][] = [
    ["5", "5"], ["-1/2", "−0.5"], ["2.7", "2.7"], ["100", "100"], ["0", "0"], ["20/3", "20/3"], ["-1/3", "−1/3"],
    ["1/8", "1/8"], ["123456789/1000001", "≈123.4567"],
  ];
  for (const [value, expected] of shown) assert.equal(show(Fraction.of(value)), expected);
  assert.equal(showPoint([Fraction.of(3), Fraction.of("5/3")]), "(3, 5/3)");
});

test("every step has an explanation", () => {
  const workshop = linearProgram("max", [40, 30], [[[2, 1], "<=", 10], [[1, 2], "<=", 11]]);
  const solution = simplex(workshop, "largest");
  assert.equal(explainStep(workshop, solution, 0), "x₁ enters: each unit adds 40 to Z. The smallest ratio is 5: there s₁ reaches zero first, so s₁ leaves.");
  assert.equal(explainStep(workshop, solution, 2), "No column would add to Z, so this plan is optimal.");
  for (const one of trusted("lp")) {
    const solved = simplex(program(one), "largest");
    solved.steps.forEach((_, k) => assert.doesNotMatch(explainStep(program(one), solved, k), /undefined|NaN|null|\/1\b/));
  }
});

test("every node of a search has an explanation", () => {
  const problem = linearProgram("max", [5, 4], [[[1, 1], "<=", 4.5], [[2, 1], "<=", 7.2]]);
  assert.equal(
    explainNode(problem, branchAndBound(problem), 0),
    "The best plan here is (2.7, 1.8) with Z = 20.7. No whole plan here can go above that. x₁ = 2.7 is not whole, so split: either x₁ ≤ 2 or x₁ ≥ 3. Only plans that are not whole are lost."
  );
  for (const one of trusted("whole")) {
    const search = branchAndBound(program(one));
    search.nodes.forEach((_, k) => assert.doesNotMatch(explainNode(program(one), search, k), /undefined|NaN|null/));
  }
});

test("an impossible problem shows why", () => {
  const problem = linearProgram("max", [40, 30], [[[2, 1], "<=", 10], [[1, 0], ">=", 6]]);
  const { proof } = simplex(problem);
  assert.equal(
    explainProof(problem, proof!),
    "Proof: 0.5 × (2x₁ + x₂ ≤ 10) and 1 × (x₁ ≥ 6) together give −0.5x₂ ≥ 1, but the left side can never be above zero."
  );
});
