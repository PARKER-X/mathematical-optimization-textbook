import assert from "node:assert/strict";
import { test } from "node:test";
import { branchAndBound, withBounds } from "../../src/lib/or/branch-and-bound.ts";
import { dot } from "../../src/lib/or/fraction.ts";
import { isFeasible, linearProgram, simplex } from "../../src/lib/or/simplex.ts";
import { close, program, trusted } from "./trusted.ts";

test("150 problems: same verdict and value as HiGHS, with a whole and feasible plan", () => {
  for (const one of trusted("whole")) {
    const problem = program(one);
    const { status, x, value, nodes } = branchAndBound(problem, { nodeLimit: 2000 });
    const label = JSON.stringify(one);
    assert.equal(status, one.status, label);
    if (one.value === null) continue;
    assert.ok(close(value!.toNumber(), one.value), label);
    assert.ok(x!.every((v) => v.isInteger) && isFeasible(problem, x!) && dot(problem.objective, x!).equals(value!));
    // The limits close in on the answer: the best plan never gets worse and the bound never looser
    const better = one.goal === "max" ? 1 : -1;
    nodes.forEach((node, k) => {
      assert.ok(node.bound!.compare(value!) * better >= 0);
      if (k > 0) assert.ok(node.bound!.compare(nodes[k - 1].bound!) * better <= 0);
      if (node.relaxation?.status === "optimal" && node.parent !== null) {
        assert.ok(node.relaxation.value!.compare(nodes[node.parent].relaxation!.value!) * better <= 0);
      }
    });
    assert.ok(nodes.at(-1)!.bound!.equals(value!));
    // Always the open node with the best bound, and nothing is solved that cannot beat the best plan
    nodes.slice(1).forEach((node, k) => {
      const promise = nodes[node.parent!].relaxation!.value!;
      const { best, bound } = nodes[k];
      const hopeless = best !== null && promise.compare(best.value) * better <= 0;
      assert.equal(node.relaxation === null, hopeless);
      if (!hopeless) assert.ok(promise.equals(bound!));
    });
  }
});

test("each closed node was closed for a true reason", () => {
  for (const one of trusted("whole").slice(0, 60)) {
    const problem = program(one);
    const { value, nodes } = branchAndBound(problem, { nodeLimit: 2000 });
    for (const node of nodes) {
      if (node.outcome === "branched") {
        assert.equal(nodes.filter((other) => other.parent === node.id).length, 2);
        assert.ok(!node.relaxation!.x![node.variable!].isInteger);
        continue;
      }
      const alone = branchAndBound(withBounds(problem, node.bounds), { nodeLimit: 2000 });
      if (node.outcome === "infeasible") assert.equal(alone.status, "infeasible");
      else if (alone.value) assert.ok(alone.value.compare(value!) * (one.goal === "max" ? 1 : -1) <= 0);
    }
  }
});

test("the example of the integer chapter, where rounding fails", () => {
  const problem = linearProgram("max", [5, 4], [[[1, 1], "<=", 4.5], [[2, 1], "<=", 7.2]]);
  const { nodes, x, value } = branchAndBound(problem);
  assert.equal(nodes[0].relaxation!.x!.join(), "27/10,9/5");
  assert.equal(nodes[0].relaxation!.value!.toDecimal(1), "20.7");
  assert.deepEqual([x!.join(), `${value}`], ["3,1", "19"]);
});

test("mixed problems, no whole plan, no limit", () => {
  const mixed = linearProgram("max", [5, 4], [[[1, 1], "<=", 4.5], [[2, 1], "<=", 7.2]]);
  const { x } = branchAndBound(mixed, { whole: [true, false] });
  assert.equal(x!.join(), "2,5/2");
  assert.ok(simplex(mixed).value!.compare(branchAndBound(mixed, { whole: [true, false] }).value!) > 0);

  assert.equal(branchAndBound(linearProgram("max", [1, 0], [[[2, 0], "=", 1]])).status, "infeasible");
  assert.equal(branchAndBound(linearProgram("max", [1], [])).status, "unbounded");
  // Even numbers never differ by one, and the region goes on for ever, so only the limit ends this search
  assert.equal(branchAndBound(linearProgram("min", [1, 0], [[[2, -2], "=", 1]]), { nodeLimit: 30 }).status, "stopped");
});

test("every order of the search finds the same best value", () => {
  const items: [number, number][] = [[24, 7], [18, 6], [31, 11], [16, 5], [27, 9], [12, 5]];
  const unit = items.map((_, i) => items.map((_, j) => Number(i === j)));
  const problem = linearProgram("max", items.map(([value]) => value), [
    [items.map(([, size]) => size), "<=", 23],
    ...unit.map((row): [number[], "<=", number] => [row, "<=", 1]),
  ]);
  const found = (["bound", "deep"] as const).flatMap((next) => (["half", "first"] as const).map((split) => branchAndBound(problem, { next, split, nodeLimit: 500 })));
  for (const { status, value } of found) {
    assert.equal(status, "optimal");
    assert.ok(value!.equals(found[0].value!));
  }
});
