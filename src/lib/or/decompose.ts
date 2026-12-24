/** Two ways to avoid writing down a whole model: add columns when they pay, or add limits when they are needed. */

export interface Mill {
  roll: number;
  widths: number[];
  needs: number[];
}

export type Pattern = number[];

export interface Plan {
  /** Rolls cut with each pattern, fractions allowed */
  rolls: number[];
  total: number;
  /** What one more piece of each width costs, in rolls */
  prices: number[];
}

/** One pattern per width, with as many pieces as fit */
export function firstPatterns({ roll, widths }: Mill): Pattern[] {
  return widths.map((width, i) => widths.map((_, k) => (k === i ? Math.floor(roll / width) : 0)));
}

export const lengthOf = ({ widths }: Mill, pattern: Pattern) => pattern.reduce((sum, count, i) => sum + count * widths[i], 0);
export const worth = (prices: number[], pattern: Pattern) => pattern.reduce((sum, count, i) => sum + count * prices[i], 0);

/** The fewest rolls with the given patterns. It tries every basis, which is fine for a handful of them. */
export function planRolls({ widths, needs }: Mill, patterns: Pattern[]): Plan {
  const m = widths.length;
  // The columns are the patterns, and then one for the surplus of each width
  const columns = [...patterns, ...widths.map((_, i) => widths.map((_, k) => (k === i ? -1 : 0)))];
  for (const basis of choose(columns.length, m)) {
    const matrix = needs.map((_, row) => basis.map((j) => columns[j][row]));
    const amounts = solve(matrix, needs);
    if (!amounts || amounts.some((amount) => amount < -1e-9)) continue;
    const costs = basis.map((j) => (j < patterns.length ? 1 : 0));
    const prices = solve(needs.map((_, k) => matrix.map((row) => row[k])), costs)!;
    if (prices.some((price) => price < -1e-9) || patterns.some((pattern) => worth(prices, pattern) > 1 + 1e-9)) continue;
    const rolls = patterns.map((_, j) => Math.max(0, amounts[basis.indexOf(j)] ?? 0));
    return { rolls, total: rolls.reduce((sum, amount) => sum + amount, 0), prices: prices.map((price) => Math.max(0, price)) };
  }
  throw new Error("These patterns cannot make every width.");
}

/** The pattern with the highest worth */
export function bestPattern({ roll, widths }: Mill, prices: number[]): Pattern {
  const fill = (left: number, i: number): Pattern => {
    if (i === widths.length) return [];
    let best: Pattern | undefined;
    for (let count = Math.floor(left / widths[i]); count >= 0; count--) {
      const pattern = [count, ...fill(left - count * widths[i], i + 1)];
      if (!best || worth(prices.slice(i), pattern) > worth(prices.slice(i), best) + 1e-9) best = pattern;
    }
    return best!;
  };
  return fill(roll, 0);
}

function* choose(n: number, k: number, from = 0): Generator<number[]> {
  if (k === 0) yield [];
  else for (let i = from; i <= n - k; i++) for (const rest of choose(n, k - 1, i + 1)) yield [i, ...rest];
}

function solve(matrix: number[][], right: number[]): number[] | null {
  const rows = matrix.map((row, i) => [...row, right[i]]);
  for (let c = 0; c < rows.length; c++) {
    const pivot = rows.reduce((best, row, i) => (i >= c && Math.abs(row[c]) > Math.abs(rows[best]?.[c] ?? 0) ? i : best), c);
    if (Math.abs(rows[pivot][c]) < 1e-9) return null;
    [rows[c], rows[pivot]] = [rows[pivot], rows[c]];
    for (let i = 0; i < rows.length; i++) {
      if (i === c) continue;
      const factor = rows[i][c] / rows[c][c];
      rows[i] = rows[i].map((value, j) => value - factor * rows[c][j]);
    }
  }
  return rows.map((row, i) => row[rows.length] / row[i]);
}

export interface Plant {
  /** USD per unit: to build it now, to make a unit with it, and to buy a unit elsewhere */
  build: number;
  make: number;
  buy: number;
  /** Equally likely demands */
  futures: number[];
  most: number;
}

/** A line below the later cost: start + slope · x */
export interface Cut {
  start: number;
  slope: number;
}

/** The average later cost after building x, and a line that touches it there from below */
export function later({ make, buy, futures }: Plant, x: number): { cost: number; cut: Cut } {
  const cost = futures.reduce((sum, demand) => sum + make * Math.min(x, demand) + buy * Math.max(0, demand - x), 0) / futures.length;
  const slope = (futures.filter((demand) => demand > x).length * (make - buy)) / futures.length;
  return { cost, cut: { start: cost - slope * x, slope } };
}

export const below = (cuts: Cut[], x: number) => Math.max(0, ...cuts.map(({ start, slope }) => start + slope * x));

export interface Guess {
  /** The best size, if the cuts were the whole truth */
  x: number;
  atLeast: number;
  /** The real cost of this size */
  cost: number;
  cuts: Cut[];
}

/** Guess a size, look at its later cost, add the line, and repeat until the guess is right. */
export function guesses(plant: Plant): Guess[] {
  const steps: Guess[] = [];
  const cuts: Cut[] = [];
  for (let k = 0; k < 20; k++) {
    // The master has one variable, so its best point is an end or a crossing of two lines
    const lines = [{ start: 0, slope: 0 }, ...cuts];
    const points = [0, plant.most];
    for (const a of lines) for (const b of lines) if (a.slope !== b.slope) points.push((b.start - a.start) / (a.slope - b.slope));
    const total = (x: number) => plant.build * x + below(cuts, x);
    const x = points.filter((point) => point >= 0 && point <= plant.most).reduce((best, point) => (total(point) < total(best) - 1e-9 ? point : best));
    const { cost, cut } = later(plant, x);
    steps.push({ x, atLeast: total(x), cost: plant.build * x + cost, cuts: [...cuts] });
    if (steps.at(-1)!.cost - total(x) < 1e-9) return steps;
    cuts.push(cut);
  }
  return steps;
}
