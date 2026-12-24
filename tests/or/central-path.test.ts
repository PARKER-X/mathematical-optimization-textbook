import assert from "node:assert/strict";
import { test } from "node:test";
import { centralPath } from "../../src/lib/or/central-path.ts";
import { linearProgram, simplex } from "../../src/lib/or/simplex.ts";

const MUS = Array.from({ length: 40 }, (_, k) => 1000 * 0.7 ** k);
const PROBLEMS = [
  linearProgram("max", [40, 50], [[[2, 1], "<=", 100], [[1, 2], "<=", 80]]),
  linearProgram("max", [40, 50], [[[2, 1], "<=", 100], [[1, 2], "<=", 80], [[0, 1], "<=", 10]]),
  linearProgram("min", [200, 300], [[[1, 1], ">=", 6], [[1, 0], "<=", 4]]),
];

test("the path leads to the best value, and the gap is mu for each limit", () => {
  for (const problem of PROBLEMS) {
    const best = simplex(problem).value!.toNumber();
    const limits = problem.constraints.length + 2;
    centralPath(problem, MUS)!.forEach((x, k) => {
      const [value, mu] = [problem.objective.reduce((total, c, j) => total + c.toNumber() * x[j], 0), MUS[k]];
      const gap = problem.goal === "max" ? best - value : value - best;
      assert.ok(gap > -1e-6 && gap <= limits * mu * 1.0001, `${gap} for mu = ${mu}`);
      // On the path, mu divided by the distance to a limit is its price, and the prices balance the objective
      const distances = problem.constraints.map(({ coefficients, relation, rhs }) => (coefficients[0].toNumber() * x[0] + coefficients[1].toNumber() * x[1] - rhs.toNumber()) * (relation === "<=" ? -1 : 1));
      for (const j of [0, 1]) {
        const push = problem.constraints.reduce((total, { coefficients, relation }, i) => total + ((relation === "<=" ? -1 : 1) * coefficients[j].toNumber() * mu) / distances[i], mu / x[j]);
        const pull = (problem.goal === "max" ? 1 : -1) * problem.objective[j].toNumber();
        assert.ok(Math.abs(push + pull) < 1e-3 * Math.abs(pull), `${push} against ${pull} for mu = ${mu}`);
      }
    });
  }
});

test("no path without an inside", () => {
  assert.equal(centralPath(linearProgram("max", [1, 1], [[[1, 1], "=", 4]]), MUS), null);
  assert.equal(centralPath(linearProgram("max", [1, 1], [[[1, 1], "<=", 4], [[1, 1], ">=", 5]]), MUS), null);
  assert.equal(centralPath(linearProgram("max", [1, 1], [[[1, 1], "<=", 4], [[1, 1], ">=", 4]]), MUS), null);
});
