/** Two problems solved from one stage to the next: a box with limited room, and a van that gets older. */

export interface Item {
  weight: number;
  value: number;
}

/** table[i][room] is the best value with the first i items and this much room. */
export function boxTable(items: Item[], room: number): number[][] {
  const table = [Array<number>(room + 1).fill(0)];
  for (const { weight, value } of items) {
    const above = table.at(-1)!;
    table.push(above.map((leave, w) => (weight > w ? leave : Math.max(leave, value + above[w - weight]))));
  }
  return table;
}

/** Back from the last cell to the first row: the cells on the way, and the items that were taken */
export function traceBox(items: Item[], table: number[][]) {
  let room = table[0].length - 1;
  const cells: [row: number, room: number][] = [];
  const taken: number[] = [];
  for (let i = items.length; i >= 0; i--) {
    cells.push([i, room]);
    if (i > 0 && table[i][room] !== table[i - 1][room]) {
      taken.unshift(i - 1);
      room -= items[i - 1].weight;
    }
  }
  return { cells, taken };
}

export interface Vans {
  price: number;
  /** Care in a year, for a van that is 0, 1, 2, … years old at its start */
  care: number[];
  /** What an old van brings, by its age from 1 on */
  sold: number[];
  years: number;
}

export interface VanCell {
  /** Lowest cost from here to the end */
  cost: number;
  keep: number | null;
  renew: number | null;
}

/** cells[year][age] for years 0 to `years` and ages from 1 on. After the last year, the van is sold. */
export function vanTable({ price, care, sold, years }: Vans): VanCell[][] {
  const oldest = sold.length;
  const cells: VanCell[][] = Array.from({ length: years + 1 }, () => []);
  for (let year = years; year >= 0; year--)
    for (let age = 1; age <= oldest; age++) {
      const income = sold[age - 1];
      if (year === years) cells[year][age] = { cost: -income, keep: null, renew: null };
      else {
        const keep = age < oldest ? care[age] + cells[year + 1][age + 1].cost : null;
        const renew = price - income + care[0] + cells[year + 1][1].cost;
        cells[year][age] = { cost: Math.min(renew, keep ?? Infinity), keep, renew };
      }
    }
  return cells;
}

/** The ages at the start of each year in a cheapest plan. It keeps the van if both choices cost the same. */
export function vanPlan(cells: VanCell[][], age = 1): number[] {
  const ages = [age];
  for (let year = 0; year < cells.length - 1; year++) {
    const { cost, keep } = cells[year][ages[year]];
    ages.push(keep === cost ? ages[year] + 1 : 1);
  }
  return ages;
}
