/** Chains of chance, and decisions in them. */

/** Shares after one more step: from[i] of everything stands in state i, and moves[i][j] of that goes to j */
export function nextShares(from: number[], moves: number[][]): number[] {
  return from.map((_, j) => from.reduce((sum, share, i) => sum + share * moves[i][j], 0));
}

export interface Action {
  name: string;
  /** Gain at once, by state */
  gain: number[];
  /** moves[i][j]: the chance to be in j next, from i */
  moves: number[][];
}

export interface Round {
  values: number[];
  /** The best action in each state, as an index. The first one wins a tie. */
  choice: number[];
}

/** Bellman's equation again and again, from the value 0 everywhere. A gain in the next round counts `keep` times as much. */
export function valueRounds(actions: Action[], keep: number, rounds: number): Round[] {
  const states = actions[0].gain.length;
  const result: Round[] = [{ values: Array(states).fill(0), choice: Array(states).fill(0) }];
  for (let round = 0; round < rounds; round++) {
    const { values } = result[round];
    const worth = actions.map(({ gain, moves }) => gain.map((now, i) => now + keep * moves[i].reduce((sum, chance, j) => sum + chance * values[j], 0)));
    const choice = gainful(worth, states);
    result.push({ values: choice.map((a, i) => worth[a][i]), choice });
  }
  return result;
}

const gainful = (worth: number[][], states: number) =>
  Array.from({ length: states }, (_, i) => worth.reduce((best, row, a) => (row[i] > worth[best][i] + 1e-9 ? a : best), 0));

/** A machine with five conditions that gets worse by chance: run it for a week, or repair it to be new. */
export function machine(worse: number, repair: number): Action[] {
  const stay = [0, 1, 2, 3, 4].map((i) => [0, 1, 2, 3, 4].map((j) => (i === 4 ? Number(j === 4) : j === i ? 1 - worse : j === i + 1 ? worse : 0)));
  return [
    { name: "run", gain: [10, 9, 7, 4, 0], moves: stay },
    { name: "repair", gain: Array(5).fill(-repair), moves: stay.map(() => [1, 0, 0, 0, 0]) },
  ];
}
