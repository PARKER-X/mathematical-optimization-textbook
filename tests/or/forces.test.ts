import assert from "node:assert/strict";
import { test } from "node:test";
import { balance } from "../../src/lib/or/forces.ts";

const near = (a: number[], b: number[]) => a.forEach((value, i) => assert.ok(Math.abs(value - b[i]) < 1e-9, `${a} is not ${b}`));

test("a corner holds a pull that lies between its two normals", () => {
  const { pushes, left } = balance([4, 4], [[8, 6], [1, 2]]);
  near(pushes, [0.4, 0.8]);
  near(left, [0, 0]);
});

test("a wall cannot pull, and it cannot push along itself", () => {
  near(balance([-3, 1], [[1, 0]]).left, [-3, 1]);
  near(balance([-3, 1], [[1, 0]]).pushes, [0]);
  near(balance([3, 1], [[1, 0]]).left, [0, 1]);
  near(balance([3, 1], []).left, [3, 1]);
});

test("what is left never points against a wall, and no push would make it smaller", () => {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 4 - 2;
  for (let round = 0; round < 500; round++) {
    const normals = Array.from({ length: 1 + (round % 3) }, (): [number, number] => [random(), random()]);
    const { pushes, left } = balance([random(), random()], normals);
    normals.forEach(([a, b], i) => {
      const along = left[0] * a + left[1] * b;
      assert.ok(along < 1e-7);
      assert.ok(Math.abs(along * pushes[i]) < 1e-7);
    });
  }
});
