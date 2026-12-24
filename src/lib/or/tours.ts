/** One round tour through 40 stops, made shorter by three simple methods. */
import { randomNumbers } from "./queue.ts";

type Stop = [x: number, y: number];

/** The same stops as in the programs of the chapter */
export const STOPS: Stop[] = [[59, 57], [73, 56], [61, 30], [67, 56], [77, 14], [25, 53], [67, 32], [82, 41], [25, 8], [59, 21], [20, 7], [70, 53], [90, 42], [7, 40], [52, 30], [85, 49], [80, 43], [22, 41], [3, 55], [69, 6], [9, 4], [26, 58], [32, 40], [5, 51], [61, 22], [58, 39], [27, 35], [31, 42], [39, 33], [2, 44], [12, 31], [85, 19], [54, 37], [12, 47], [34, 22], [31, 34], [38, 3], [10, 38], [15, 27], [15, 56]];
/** Length of the shortest tour, proved by an integer program in exact.py */
export const SHORTEST = 386.23;

const N = STOPS.length;
const D = STOPS.map(([x, y]) => STOPS.map(([u, v]) => Math.hypot(x - u, y - v)));

export const tourLength = (tour: number[]) => tour.reduce((sum, stop, i) => sum + D[tour.at(i - 1)!][stop], 0);

/** Always go to the nearest stop that is left */
export function nearestStops(start: number): number[] {
  const tour = [start];
  const left = new Set(STOPS.keys());
  left.delete(start);
  while (left.size) {
    const here = D[tour.at(-1)!];
    const next = [...left].reduce((best, stop) => (here[stop] < here[best] ? stop : best));
    tour.push(next);
    left.delete(next);
  }
  return tour;
}

export type Method = "better" | "anneal" | "rebuild";
export interface Moment {
  tries: number;
  tour: number[];
  length: number;
}

/** Changes a first tour until the tries are used up. Returns 101 moments, from the start to the end. */
export function searchTour(method: Method, seed: number, tries: number, hot = 10): Moment[] {
  const random = randomNumbers(seed);
  const pick = () => Math.floor(random() * N);
  let tour = nearestStops(pick());
  let length = tourLength(tour);
  const moments: Moment[] = [{ tries: 0, tour: [...tour], length }];
  const keep = (used: number) => {
    while (moments.length <= 100 && used >= (moments.length * tries) / 100) moments.push({ tries: (moments.length * tries) / 100, tour: [...tour], length });
  };

  if (method === "rebuild") {
    for (let used = 0; used < tries; keep(used)) {
      const near = D[pick()];
      const out = [...STOPS.keys()].sort((a, b) => near[a] - near[b]).slice(0, 8);
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      const next = tour.filter((stop) => !out.includes(stop));
      for (const stop of out) {
        used += next.length;
        const extra = (k: number) => D[next.at(k - 1)!][stop] + D[stop][next[k]] - D[next.at(k - 1)!][next[k]];
        const best = next.map((_, k) => extra(k)).reduce((low, more, k, all) => (more < all[low] ? k : low), 0);
        next.splice(best, 0, stop);
      }
      const after = tourLength(next);
      if (after <= length) [tour, length] = [next, after];
    }
    return moments;
  }

  for (let used = 1; used <= tries; used++) {
    const [one, two] = [pick(), pick()];
    const [i, j] = [Math.min(one, two), Math.max(one, two)];
    const [a, b, c, e] = [tour.at(i - 1)!, tour[i], tour[j], tour[(j + 1) % N]];
    if (a !== c && b !== c) {
      const more = D[a][c] + D[b][e] - D[a][b] - D[c][e];
      const heat = hot * (0.2 / hot) ** (used / tries);
      if (more < 0 || (method === "anneal" && random() < Math.exp(-more / heat))) {
        for (let low = i, high = j; low < high; low++, high--) [tour[low], tour[high]] = [tour[high], tour[low]];
        length += more;
      }
    }
    keep(used);
  }
  return moments;
}
