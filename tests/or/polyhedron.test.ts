import assert from "node:assert/strict";
import test from "node:test";
import { type Cut, dot3, polyhedron, type Triple } from "../../src/lib/or/polyhedron.ts";

const POSITIVE: Cut[] = [{ normal: [-1, 0, 0], limit: 0 }, { normal: [0, -1, 0], limit: 0 }, { normal: [0, 0, -1], limit: 0 }];
const BLOCK: Cut[] = [...POSITIVE, { normal: [1, 0, 0], limit: 4 }, { normal: [0, 1, 0], limit: 4 }, { normal: [0, 0, 1], limit: 4 }];
const count = (cuts: Cut[]) => {
  const { corners, edges, faces } = polyhedron(cuts);
  return [corners.length, edges.length, faces.length];
};

test("a block has 8 corners, 12 edges and 6 faces, and a cut changes them", () => {
  assert.deepEqual(count(BLOCK), [8, 12, 6]);
  assert.deepEqual(count([...BLOCK, { normal: [1, 1, 1], limit: 9 }]), [10, 15, 7]);
  assert.deepEqual(count([...BLOCK, { normal: [1, 1, 1], limit: 20 }]), [8, 12, 6]);
  assert.deepEqual(count([...BLOCK, { normal: [1, 1, 1], limit: -1 }]), [0, 0, 0]);
});

test("the tip of a pyramid lies on four faces and counts once", () => {
  const pyramid: Cut[] = [POSITIVE[2], { normal: [-2, 0, 1], limit: 0 }, { normal: [2, 0, 1], limit: 8 }, { normal: [0, -2, 1], limit: 0 }, { normal: [0, 2, 1], limit: 8 }];
  assert.deepEqual(count(pyramid), [5, 8, 5]);
  const tip = polyhedron(pyramid).corners.find(({ at }) => at[2] > 0)!;
  assert.deepEqual(tip.at, [2, 2, 4]);
  assert.equal(tip.tight.length, 4);
});

test("for random cuts, corners − edges + faces is 2, and faces go around in order", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i++) {
    const extra = Array.from({ length: 4 }, (): Cut => ({ normal: [random(), random(), random()].map((n) => n - 0.3) as Triple, limit: 0.5 + 2 * random() }));
    const { corners, edges, faces } = polyhedron([...BLOCK, ...extra]);
    assert.equal(corners.length - edges.length + faces.length, 2);
    // Neighbors around a face are joined by an edge
    for (const { corners: ring } of faces) {
      ring.forEach((corner, k) => {
        const next = ring[(k + 1) % ring.length];
        assert.ok(edges.some(({ ends }) => ends.includes(corner) && ends.includes(next)));
      });
    }
    // No random point of the region beats the best corner
    const best = Math.max(...corners.map(({ at }) => dot3([3, 2, 1], at)));
    for (let k = 0; k < 50; k++) {
      const point: Triple = [4 * random(), 4 * random(), 4 * random()];
      if (extra.every(({ normal, limit }) => dot3(normal, point) <= limit)) assert.ok(dot3([3, 2, 1], point) <= best + 1e-9);
    }
  }
});
