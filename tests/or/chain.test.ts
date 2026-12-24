import assert from "node:assert/strict";
import { test } from "node:test";
import { machine, nextShares, valueRounds } from "../../src/lib/or/chain.ts";

test("the shares of the customers settle down, from any start", () => {
  const moves = [[0.5, 0.4, 0.1], [0, 0.8, 0.2], [0.2, 0.3, 0.5]];
  for (const start of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
    let shares = start;
    for (let month = 0; month < 60; month++) shares = nextShares(shares, moves);
    [4 / 37, 23 / 37, 10 / 37].forEach((share, i) => assert.ok(Math.abs(shares[i] - share) < 1e-9));
  }
});

test("the rounds reach the values and the plan of the best policy", () => {
  const rounds = valueRounds(machine(0.3, 12), 0.9, 300);
  assert.deepEqual(rounds[2].choice, [0, 0, 0, 0, 0]);
  const { values, choice } = rounds.at(-1)!;
  assert.deepEqual(choice, [0, 0, 0, 1, 1]);
  assert.ok(Math.abs(values[4] - (-12 + 0.9 * values[0])) < 1e-6);
  // The best of all 32 policies, each followed for a long time
  const actions = machine(0.3, 12);
  for (let policy = 0; policy < 32; policy++) {
    let mine = [0, 0, 0, 0, 0];
    for (let n = 0; n < 300; n++)
      mine = mine.map((_, i) => {
        const { gain, moves } = actions[(policy >> i) & 1];
        return gain[i] + 0.9 * moves[i].reduce((sum, chance, j) => sum + chance * mine[j], 0);
      });
    mine.forEach((value, i) => assert.ok(value <= values[i] + 1e-6));
  }
});

test("each round shrinks the largest error by the discount", () => {
  const rounds = valueRounds(machine(0.4, 20), 0.8, 200);
  const limit = rounds.at(-1)!.values;
  const error = rounds.map(({ values }) => Math.max(...values.map((value, i) => Math.abs(value - limit[i]))));
  for (let n = 1; n < 40; n++) assert.ok(error[n] <= 0.8 * error[n - 1] + 1e-9);
});
