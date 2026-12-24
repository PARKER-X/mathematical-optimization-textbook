/** Branch and bound on “which depots to open?”, with the numbers that a solver prints on the way. */
import { randomNumbers } from "./queue.ts";

export const SITES = 12;
export const SHOPS = 16;

const next = randomNumbers(4);
const place = () => [next() * 100, next() * 100] as const;
const sites = Array.from({ length: SITES }, place);
const shops = Array.from({ length: SHOPS }, place);
export const FIXED = sites.map(() => 30 + Math.round(next() * 40));
export const TRIP = sites.map(([x, y]) => shops.map(([u, v]) => Math.round(Math.hypot(x - u, y - v))));

export interface Step {
  /** The cheapest plan so far, and the value that no plan can go below */
  plan: number;
  bound: number;
}
export interface Run { steps: Step[]; why: "proof" | "gap" | "steps"; open: number[] }

/** The cost if exactly these sites are open and each shop goes to the nearest of them. */
export const costOf = (open: number[]) =>
  open.reduce((sum, w) => sum + FIXED[w], 0) + shops.reduce((sum, _, s) => sum + Math.min(...open.map((w) => TRIP[w][s])), 0);

/** With fractions, a site that serves k shops is open only k/M. So each undecided site takes fixed/M for each shop. */
export function relax(state: (0 | 1 | null)[], bigM: number) {
  let bound = state.reduce<number>((sum, y, w) => sum + (y === 1 ? FIXED[w] : 0), 0);
  const load = state.map(() => 0);
  for (let s = 0; s < SHOPS; s++) {
    let best = Infinity;
    let from = -1;
    state.forEach((y, w) => {
      const cost = y === 0 ? Infinity : TRIP[w][s] + (y === 1 ? 0 : FIXED[w] / bigM);
      if (cost < best) [best, from] = [cost, w];
    });
    bound += best;
    if (from >= 0) load[from] += 1;
  }
  return { bound, load };
}

/** Closes sites one by one as long as the plan gets cheaper. Solvers call such a step a heuristic. */
function tidy(open: number[]): number[] {
  const without = open.map((w) => open.filter((other) => other !== w)).filter((rest) => rest.length);
  const better = without.find((rest) => costOf(rest) < costOf(open));
  return better ? tidy(better) : open;
}

export function runUntil({ bigM, gap, limit }: { bigM: number; gap: number; limit: number }): Run {
  const root = Array.from({ length: SITES }, () => null) as (0 | 1 | null)[];
  const waiting = [{ state: root, ...relax(root, bigM) }];
  const steps: Step[] = [];
  let best = { plan: Infinity, open: [] as number[] };
  while (steps.length < limit) {
    waiting.sort((a, b) => a.bound - b.bound);
    const { state, load } = waiting.shift()!;
    const open = tidy(state.flatMap((y, w) => (y === 1 || load[w] > 0 ? [w] : [])));
    if (costOf(open) < best.plan) best = { plan: costOf(open), open };
    // The undecided site with the most shops: once closed, once open
    const split = state.reduce((chosen, y, w) => (y === null && load[w] > 0 && (chosen < 0 || load[w] > load[chosen]) ? w : chosen), -1);
    if (split >= 0) for (const y of [0, 1] as const) {
      const child = state.map((old, w) => (w === split ? y : old));
      const relaxed = relax(child, bigM);
      if (relaxed.bound < best.plan - 1e-9) waiting.push({ state: child, ...relaxed });
    }
    const bound = Math.min(best.plan, ...waiting.map((node) => node.bound));
    steps.push({ plan: best.plan, bound });
    if (bound >= best.plan - 1e-9) return { steps, why: "proof", open: best.open };
    if ((best.plan - bound) / best.plan <= gap) return { steps, why: "gap", open: best.open };
  }
  return { steps, why: "steps", open: best.open };
}
