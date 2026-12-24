import assert from "node:assert/strict";
import { test } from "node:test";
import { arriving, cutOf, openRoutes, type Pipe, push, reachable } from "../../src/lib/or/push-flow.ts";

let seed = 7;
const random = (below: number) => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return Math.floor((seed / 2147483648) * below);
};
const NODES = ["S", "A", "B", "C", "T"];

test("pushing until no route is open gives the smallest cut, whatever the order", () => {
  for (let round = 0; round < 200; round++) {
    const pipes: Pipe[] = NODES.flatMap((from) => NODES.filter((to) => to !== from && to !== "S" && from !== "T" && random(10) < 6).map((to) => ({ from, to, capacity: 1 + random(9) })));
    let flow = pipes.map(() => 0);
    for (let open = openRoutes(pipes, flow, "S", "T"); open.length > 0; open = openRoutes(pipes, flow, "S", "T")) {
      flow = push(flow, open[random(open.length)]);
      flow.forEach((f, i) => assert.ok(f >= 0 && f <= pipes[i].capacity && Number.isInteger(f)));
      for (const node of ["A", "B", "C"]) assert.equal(arriving(pipes, flow, node), 0);
    }
    const cuts = Array.from({ length: 8 }, (_, k) => cutOf(pipes, new Set(["S", ...["A", "B", "C"].filter((_, i) => (k >> i) & 1)])).capacity);
    assert.equal(arriving(pipes, flow, "T"), Math.min(...cuts));
    assert.equal(cutOf(pipes, reachable(pipes, flow, "S")).capacity, Math.min(...cuts));
  }
});

test("without taking flow back, the search can get stuck too early", () => {
  const pipes: Pipe[] = [["S", "A", 6], ["S", "B", 8], ["A", "B", 6], ["A", "T", 6], ["B", "T", 8]].map(([from, to, capacity]) => ({ from, to, capacity }) as Pipe);
  const longest = openRoutes(pipes, pipes.map(() => 0), "S", "T", false).at(-1)!;
  assert.deepEqual(longest.nodes, ["S", "A", "B", "T"]);
  let flow = push(pipes.map(() => 0), longest);
  flow = push(flow, openRoutes(pipes, flow, "S", "T", false)[0]);
  assert.equal(openRoutes(pipes, flow, "S", "T", false).length, 0);
  assert.equal(arriving(pipes, flow, "T"), 8);
  const [detour] = openRoutes(pipes, flow, "S", "T");
  assert.deepEqual([detour.nodes, detour.room], [["S", "B", "A", "T"], 6]);
});
