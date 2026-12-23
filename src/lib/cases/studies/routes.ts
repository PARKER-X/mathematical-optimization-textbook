import { number, usd } from "../../format.ts";
import type { Study } from "../study.ts";

export const STOPS = [
  { name: "a", at: [5, 5], crates: 5 },
  { name: "b", at: [-5, -3], crates: 4 },
  { name: "c", at: [-1, 2], crates: 6 },
  { name: "d", at: [6, 5], crates: 3 },
  { name: "e", at: [1, -4], crates: 2 },
] as const;
export const DEPOT = [0, 0] as const;
type Point = readonly [number, number];

/** Kilometers along the streets, which run only north to south and east to west */
export const distance = (p: Point, q: Point) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]);

export function lengthOf(tour: string[]) {
  const points = [DEPOT, ...tour.map((name) => STOPS.find((stop) => stop.name === name)!.at), DEPOT];
  return points.slice(1).reduce((sum, point, i) => sum + distance(points[i], point), 0);
}

/** The best order to visit a few stops, found by trying all of them */
export function bestOrder(stops: string[]): { tour: string[]; km: number } {
  let best = { tour: [] as string[], km: stops.length ? Infinity : 0 };
  const go = (done: string[], left: string[]) => {
    if (left.length === 0 && done.length) {
      const km = lengthOf(done);
      if (km < best.km) best = { tour: done, km };
    }
    left.forEach((name) => go([...done, name], left.filter((other) => other !== name)));
  };
  go([], stops);
  return best;
}

export const cratesOf = (route: string, crates: number[]) => [...route].reduce((sum, name) => sum + crates[STOPS.findIndex((stop) => stop.name === name)], 0);

const DATA = { crates: STOPS.map(({ crates }) => crates) as number[], room: 10, vans: 3, van: 60, km: 2, longest: Infinity };
export type RouteData = typeof DATA;

/** Every group of stops that fits on one van */
export function routesFor({ crates, room, longest }: RouteData) {
  const names = STOPS.map(({ name }) => name);
  return Array.from({ length: 2 ** names.length - 1 }, (_, i) => names.filter((_, j) => (i + 1) & (1 << j)).join(""))
    .filter((route) => cratesOf(route, crates) <= room && bestOrder([...route]).km <= longest)
    .sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
}

export const routes: Study<RouteData> = {
  title: "Which van goes where?",
  message: {
    from: "Sam, dispatcher at a bakery wholesaler",
    parts: [
      { text: "Every morning I decide which van takes which shops, and in what order.", role: "decision", why: "Two decisions that hang together: how to split the shops into tours, and the order within each tour." },
      { text: "Five shops have ordered today: 5 crates for A, 4 for B, 6 for C, 3 for D and 2 for E.", role: "data", why: "Known numbers, and tomorrow they are different." },
      { text: "A van holds 10 crates, and I have three vans.", role: "limit", why: "Two limits. The first decides which shops can share a van." },
      { text: "Every shop gets its bread from one van, in one visit, before it opens.", role: "limit", why: "Exactly one visit for each shop. Without this sentence the cheapest plan is to stay at home." },
      { text: "A van that goes out costs 60 USD for the driver, plus 2 USD for each kilometer.", role: "data", why: "Known numbers. The 60 USD come once per tour, like a setup or a lease." },
      { text: "I usually send a van to the nearest shop, then to the next nearest that still fits, until it is full.", role: "aside", why: "This is how Sam solves the problem today. It is not a rule, and it gives a plan to compare with." },
      { text: "I would like the cheapest morning.", role: "goal", why: "Vans and kilometers in one number." },
    ],
  },
  names: [
    { text: "For each pair of places and each van: 1 if the van drives directly from one to the other", role: "variable", why: "The classic choice. For five shops and three vans it gives 90 yes-or-no variables, and it needs extra rules against tours that never pass the depot." },
    { text: "For each group of shops that fits on one van: 1 if a van drives this tour", role: "variable", why: "The choice for this case. There are only 16 such groups, and room and order are settled before the model starts." },
    { text: "The kilometers of a tour", role: "derived", why: "For a given group of shops the shortest order can be worked out in advance. Then it is data." },
    { text: "The van of shop C", role: "derived", why: "It follows from the chosen tours." },
    { text: "How well the route flows", role: "vague", why: "Drivers know what they mean by it, and it may be worth asking. A model needs something that can be measured, such as left turns or minutes in traffic." },
  ],
  labels: Object.fromEntries(routesFor(DATA).map((route) => [route, `tour ${[...route.toUpperCase()].join("-")}`])),
  data: DATA,
  value: { label: "Cost of the morning", show: usd, goal: "min" },
  longGoal: true,
  model: (data) => {
    const all = routesFor(data);
    const cost = (route: string) => data.van + data.km * bestOrder([...route]).km;
    return {
      goal: `min ${all.map((route) => `${cost(route)}${route}`).join(" + ")}`,
      rules: [
        {
          name: "Every shop exactly once",
          hint: "For each shop, add up all tours that visit it. Exactly one of them is driven.",
          lines: STOPS.map(({ name }) => `shop ${name.toUpperCase()}: ${all.filter((route) => route.includes(name)).join(" + ")} = 1`),
          broken: (plan, line) => {
            const visits = tours(plan).filter((route) => route.includes(line.slice(-1).toLowerCase())).reduce((sum, route) => sum + plan[route], 0);
            return `${line[0].toUpperCase()}${line.slice(1)} is visited ${visits < 1e-6 ? "by nobody" : `${number(visits)} times`}.`;
          },
        },
        {
          name: "Three vans",
          hint: "Each tour needs a van of its own, and Sam has three.",
          lines: [`vans: ${all.join(" + ")} <= ${data.vans}`],
          broken: (plan) => `${number(tours(plan).reduce((sum, route) => sum + plan[route], 0))} tours are driven, but there are only ${data.vans} vans.`,
        },
      ],
      kinds: [`yesno ${all.join(", ")}`],
    };
  },
  hand: { about: "", knobs: () => [], complete: (plan) => plan, tries: [] },
  challenges: [
    {
      name: "A bigger order",
      news: "“Shop B wants 5 crates today, not 4.”",
      change: { crates: [5, 5, 6, 3, 2] },
      why: (before, after) => `Two vans hold 20 crates, and now 21 are ordered. One crate more puts a third van on the road and costs ${usd(after.value! - before.value!)}. Sam can offer shop B 4 crates today and one tomorrow, and knows what that is worth.`,
    },
    {
      name: "Free drivers",
      news: "“The drivers are here anyway this week. Count only 2 USD per kilometer.”",
      change: { van: 0 },
      why: (before, after) => `Now three tours are best. They are shorter together than the two full ones, and nobody charges for the third van. The routes depend on what Sam counts as a cost, so ask that before writing the model.`,
    },
    {
      name: "Only one van",
      news: "“Two vans are in the workshop.”",
      change: { vans: 1 },
      why: () => "No plan exists. One van holds 10 crates and 20 are ordered. The solver names the rules that clash: the shops and the vans. Sam needs a rented van, a second round, or fewer orders, and each of these is a different model.",
    },
    {
      name: "Electric vans",
      news: "“We get electric vans. They have to be back after 26 kilometers.”",
      change: { longest: 26 },
      why: (before, after) => `The long tour is not possible any more, so the shops need ${tours(after.x!).length} vans. The new rule did not add a line to the model. It only took tours off the list. That is the strength of this way to write it.`,
    },
  ],
};

export const tours = (plan: Record<string, number>) => Object.keys(plan).filter((route) => plan[route] > 1e-6);
