/** Which entries appear when a matrix is eliminated. Only the places count here, not the numbers. */

/** True where a square matrix has an entry. */
export type Pattern = boolean[][];

export interface Elimination {
  /** Rows and columns are eliminated together in this order. */
  order: number[];
  /** For each step the places, as [row, column], that were zero and are not any more. */
  fill: [number, number][][];
}

export function eliminate(pattern: Pattern, order: number[]): Elimination {
  const now = pattern.map((row) => [...row]);
  const fill = order.map((p, step) => {
    const later = order.slice(step + 1);
    const added: [number, number][] = [];
    for (const i of later) for (const j of later) {
      if (now[i][p] && now[p][j] && !now[i][j]) {
        now[i][j] = true;
        added.push([i, j]);
      }
    }
    return added;
  });
  return { order, fill };
}

/** Takes the row and column next that can add the fewest entries: (entries in the row − 1) × (entries in the column − 1). */
export function fewestFirst(pattern: Pattern): number[] {
  const order: number[] = [];
  const left = new Set(pattern.keys());
  const now = pattern.map((row) => [...row]);
  while (left.size > 0) {
    const cost = (p: number) => {
      const others = [...left].filter((i) => i !== p);
      return others.filter((j) => now[p][j]).length * others.filter((i) => now[i][p]).length;
    };
    const next = [...left].reduce((best, p) => (cost(p) < cost(best) ? p : best));
    left.delete(next);
    order.push(next);
    for (const i of left) for (const j of left) if (now[i][next] && now[next][j]) now[i][j] = true;
  }
  return order;
}

export const entriesOf = (pattern: Pattern) => pattern.flat().filter(Boolean).length;
