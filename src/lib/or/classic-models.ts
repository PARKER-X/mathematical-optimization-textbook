import type { Fraction } from "./fraction.ts";
import { type LinearProgram, linearProgram, type Relation, simplex } from "./simplex.ts";

/** Small versions of the classic whole-number models. Each is a row of switches, and the rest of the plan follows from them. */

export interface Outcome {
  value: number;
  /** One line for each thing that the plan must take care of */
  needs: { name: string; state: string; ok: boolean }[];
}

export interface ClassicModel {
  goal: "max" | "min";
  switches: { name: string; note: string }[];
  evaluate: (on: boolean[]) => Outcome;
  relaxation: LinearProgram;
}

type Row = [number[], Relation, number];
const unit = (n: number, i: number, value = 1) => Array.from({ length: n }, (_, j) => (j === i ? value : 0));
const atMostOne = (n: number): Row[] => Array.from({ length: n }, (_, i) => [unit(n, i), "<=", 1]);
const add = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);

/** Pack what is worth most into a limited space. */
export function knapsack(items: [name: string, value: number, size: number][], room: number): ClassicModel {
  const sizes = items.map(([, , size]) => size);
  return {
    goal: "max",
    switches: items.map(([name, value, size]) => ({ name, note: `worth ${value}, needs ${size}` })),
    evaluate: (on) => {
      const used = add(sizes.filter((_, i) => on[i]));
      return { value: add(items.map(([, value], i) => (on[i] ? value : 0))), needs: [{ name: "Room", state: `${used} of ${room}`, ok: used <= room }] };
    },
    relaxation: linearProgram("max", items.map(([, value]) => value), [[sizes, "<=", room], ...atMostOne(items.length)]),
  };
}

/** Choose sets so that each place is in at least one ("cover") or at most one ("pack") of them. */
export function sets(kind: "cover" | "pack", options: [name: string, value: number, places: string][], places: string[]): ClassicModel {
  const rows = places.map((place): Row => [options.map(([, , list]) => Number(list.includes(place))), kind === "cover" ? ">=" : "<=", 1]);
  return {
    goal: kind === "cover" ? "min" : "max",
    switches: options.map(([name, value, list]) => ({ name, note: `${kind === "cover" ? "costs" : "worth"} ${value}: ${[...list].join(", ")}` })),
    evaluate: (on) => ({
      value: add(options.map(([, value], i) => (on[i] ? value : 0))),
      needs: places.map((name, k) => {
        const times = add(rows[k][0].filter((_, i) => on[i]));
        return { name, state: times === 1 ? "once" : `${times} times`, ok: kind === "cover" ? times >= 1 : times <= 1 };
      }),
    }),
    relaxation: linearProgram(kind === "cover" ? "min" : "max", options.map(([, value]) => value), [...rows, ...(kind === "pack" ? atMostOne(options.length) : [])]),
  };
}

/** Open sites, and serve every customer from the cheapest open one. */
export function facilities(sites: [name: string, rent: number, costs: number[]][], customers: string[]): ClassicModel {
  const [m, n] = [sites.length, customers.length];
  const size = m + m * n;
  const at = (i: number, j: number) => m + i * n + j;
  return {
    goal: "min",
    switches: sites.map(([name, rent]) => ({ name, note: `rent ${rent}` })),
    evaluate: (on) => {
      const from = customers.map((_, j) => sites.map(([name, , costs], i) => ({ name, cost: costs[j], open: on[i] })).filter(({ open }) => open).sort((a, b) => a.cost - b.cost)[0]);
      return {
        value: add(sites.map(([, rent], i) => (on[i] ? rent : 0))) + add(from.map((site) => site?.cost ?? 0)),
        needs: customers.map((name, j) => ({ name, state: from[j] ? `from ${from[j].name} for ${from[j].cost}` : "not served", ok: !!from[j] })),
      };
    },
    relaxation: linearProgram("min", [...sites.map(([, rent]) => rent), ...sites.flatMap(([, , costs]) => costs)], [
      ...customers.map((_, j): Row => [Array.from({ length: size }, (_, k) => Number(k >= m && (k - m) % n === j)), "=", 1]),
      ...sites.flatMap((_, i) => customers.map((_, j): Row => [Array.from({ length: size }, (_, k) => (k === at(i, j) ? 1 : k === i ? -1 : 0)), "<=", 0])),
    ]),
  };
}

/** Choose the weeks in which to set up a machine. Each week's demand is made in the last such week before it. */
export function lotSizing(demand: number[], setup: number, holding: number): ClassicModel {
  const weeks = demand.map((_, t) => `Week ${t + 1}`);
  const pairs = demand.flatMap((_, k) => Array.from({ length: k + 1 }, (_, t): [number, number] => [t, k]));
  const size = weeks.length + pairs.length;
  const cost = ([t, k]: [number, number]) => (k - t) * holding * demand[k];
  return {
    goal: "min",
    switches: weeks.map((name) => ({ name, note: "set up" })),
    evaluate: (on) => {
      const made = demand.map((_, k) => on.lastIndexOf(true, k));
      return {
        value: setup * on.filter(Boolean).length + add(made.map((t, k) => (t < 0 ? 0 : cost([t, k])))),
        needs: weeks.map((name, k) => ({ name: `${name} needs ${demand[k]}`, state: made[k] < 0 ? "not made" : made[k] === k ? "made that week" : `kept since week ${made[k] + 1}, for ${cost([made[k], k])}`, ok: made[k] >= 0 })),
      };
    },
    relaxation: linearProgram("min", [...weeks.map(() => setup), ...pairs.map(cost)], [
      ...weeks.map((_, k): Row => [Array.from({ length: size }, (_, j) => Number(j >= weeks.length && pairs[j - weeks.length][1] === k)), "=", 1]),
      ...pairs.map(([t], p): Row => [Array.from({ length: size }, (_, j) => (j === weeks.length + p ? 1 : j === t ? -1 : 0)), "<=", 0]),
    ]),
  };
}

/** The best plan, found by trying every combination, and the value of the relaxation. */
export function solveClassic({ goal, switches, evaluate, relaxation }: ClassicModel): { on: boolean[]; value: number; bound: Fraction } {
  let best: { on: boolean[]; value: number } | null = null;
  for (let code = 0; code < 2 ** switches.length; code++) {
    const on = switches.map((_, i) => Boolean((code >> i) & 1));
    const { value, needs } = evaluate(on);
    if (needs.every(({ ok }) => ok) && (!best || (goal === "max" ? value > best.value : value < best.value))) best = { on, value };
  }
  if (!best) throw new Error("This small model has no plan");
  return { ...best, bound: simplex(relaxation).value! };
}
