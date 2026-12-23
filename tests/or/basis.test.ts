import assert from "node:assert/strict";
import { test } from "node:test";
import { atBasis, equations, firstToRunOut, matrixForm, ratios } from "../../src/lib/or/basis.ts";
import type { Fraction } from "../../src/lib/or/fraction.ts";
import { linearProgram, simplex } from "../../src/lib/or/simplex.ts";
import { program, trusted } from "./trusted.ts";

const text = (values: (Fraction | null)[]) => values.map(String).join(" ");
const table = (rows: Fraction[][]) => rows.map(text).join("; ");

test("the matrix formulas give the numbers that the row operations gave", () => {
  for (const one of trusted("lp")) {
    const problem = program(one);
    const solution = simplex(problem);
    for (const step of solution.steps) {
      const matrix = matrixForm(problem, solution, step);
      assert.equal(table(matrix.rows), table(step.rows));
      assert.equal(text(matrix.rhs), text(step.rhs));
      assert.equal(text(matrix.reducedCosts), text(step.reducedCosts));
      assert.ok(matrix.value.equals(step.value));
      if (step.move.kind === "pivot") {
        assert.equal(text(ratios(matrix, step.move.entering)), text(step.move.ratios));
        assert.equal(firstToRunOut(matrix, step.move.entering), step.move.leaving);
      }
    }
  }
});

test("the workshop at the corner where only pumps are made", () => {
  const problem = linearProgram("max", [40, 50], [[[2, 1], "<=", 100], [[1, 2], "<=", 80]]);
  const all = equations(problem, simplex(problem));
  const corner = atBasis(all, [2, 1])!;
  assert.equal(table(corner.B), "1 1; 0 2");
  assert.equal(table(corner.inverse), "1 -1/2; 0 1/2");
  assert.deepEqual([text(corner.rhs), text(corner.prices), text(corner.reducedCosts), String(corner.value)], ["60 40", "0 25", "15 0 0 -25", "2000"]);
  // Too far along an edge: a basis whose corner lies outside the region
  assert.equal(text(atBasis(all, [1, 3])!.rhs), "100 -120");
});

test("columns that depend on each other are no basis", () => {
  const problem = linearProgram("max", [1, 1], [[[1, 2], "<=", 4], [[2, 4], "<=", 9]]);
  assert.equal(atBasis(equations(problem, simplex(problem)), [0, 1]), null);
});
