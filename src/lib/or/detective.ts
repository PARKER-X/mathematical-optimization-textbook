/** Tools that find out what is wrong with a small linear program, and five days in a bakery to try them on. */
import { Fraction } from "./fraction.ts";
import { linearProgram, simplex } from "./simplex.ts";

export interface Limit { name: string; row: number[]; relation: "<=" | ">="; rhs: number }
export const PRODUCTS = ["bread", "cakes", "pies"];
export const PROFIT = [3, 8, 5];
/** The wall of the box that finds a missing limit */
export const WALL = 1_000_000;

const day = (change: Partial<Record<string, Partial<Limit>>> = {}): Limit[] =>
  ([
    { name: "oven minutes", row: [2, 4, 3], relation: "<=", rhs: 240 },
    { name: "kilos of flour", row: [1, 2, 1], relation: "<=", rhs: 150 },
    { name: "staff minutes", row: [1, 3, 2], relation: "<=", rhs: 200 },
    { name: "places on the shelf", row: [1, 1, 1], relation: "<=", rhs: 120 },
    { name: "order for bread", row: [1, 0, 0], relation: ">=", rhs: 50 },
    { name: "order for cakes", row: [0, 1, 0], relation: ">=", rhs: 25 },
    { name: "demand for pies", row: [0, 0, 1], relation: "<=", rhs: 30 },
  ] as Limit[]).map((limit) => ({ ...limit, ...change[limit.name] }));

export const CASES = {
  monday: { name: "Monday", limits: day({ "order for cakes": { rhs: 40 } }), cause: "Three limits collide: the oven and both orders. Each of them alone is reasonable. No typing mistake. Somebody must decide what gives way: 20 oven minutes, 10 breads or 5 cakes." },
  tuesday: { name: "Tuesday", limits: day({ "order for bread": { rhs: 500 } }), cause: "A typing mistake: 500 breads instead of 50. The sign is that one limit would have to give by a huge amount, and the others are as on any day." },
  wednesday: { name: "Wednesday", limits: day({ "oven minutes": { row: [2, 4, 0] }, "kilos of flour": { row: [1, 2, 0] }, "staff minutes": { row: [1, 3, 0] }, "places on the shelf": { row: [1, 1, 0] }, "demand for pies": { row: [0, 0, 0] } }), cause: "Pies stand in the goal but in no limit. Somebody added the product and forgot what it needs. In a box, pies run to the wall." },
  thursday: { name: "Thursday", limits: day({ "order for bread": { relation: "<=" } }), cause: "The order for bread has the wrong sign: “at most 50” instead of “at least 50”. The solver is happy with the model. Only a check with the words of the bakers finds it." },
  friday: { name: "Friday", limits: day(), cause: "Nothing is wrong. That happens, too. The tools find no conflict, no product at the wall, and no broken word." },
};
export type CaseName = keyof typeof CASES;

/** The rules as the bakers say them. They know nothing of the table. */
export const WORDS: { text: string; holds: (x: number[], limits: Limit[]) => boolean }[] = [
  { text: "“The oven has 240 minutes. Bread takes 2, a cake 4, a pie 3.”", holds: ([b, c, p]) => 2 * b + 4 * c + 3 * p <= 240 + 1e-6 },
  { text: "“The customer gets at least 50 breads.”", holds: ([b]) => b >= 50 - 1e-6 },
  { text: "“At least 25 cakes are ordered.”", holds: ([, c]) => c >= 25 - 1e-6 },
  { text: "“Nobody buys more than 30 pies.”", holds: ([, , p]) => p <= 30 + 1e-6 },
];

export function solve(limits: Limit[], box = false) {
  const walls = box ? PRODUCTS.map((_, j) => [PRODUCTS.map((_, k) => (k === j ? 1 : 0)), "<=", WALL] as [number[], "<=", number]) : [];
  const { status, x, value } = simplex(linearProgram("max", PROFIT, [...limits.map(({ row, relation, rhs }) => [row, relation, rhs] as [number[], "<=" | ">=", number]), ...walls], PRODUCTS));
  return { status, x: status === "optimal" ? x!.slice(0, PRODUCTS.length).map((v) => v.toNumber()) : null, value: status === "optimal" ? value!.toNumber() : null };
}

/** Leaves out one limit after the other. If the rest is still impossible, that limit is not needed. */
export function smallestConflict(limits: Limit[]): string[] {
  if (solve(limits).status !== "infeasible") return [];
  return limits.reduce((keep, limit) => {
    const rest = keep.filter((other) => other !== limit);
    return solve(rest).status === "infeasible" ? rest : keep;
  }, limits).map(({ name }) => name);
}

/** Every limit may give way. Which plan breaks them least in total? */
export function soften(limits: Limit[]): { name: string; by: number }[] {
  const n = PRODUCTS.length;
  const rows = limits.map(({ row, relation, rhs }, i) => [[...row, ...limits.map((_, k) => (k === i ? (relation === "<=" ? -1 : 1) : 0))], relation, rhs] as [number[], "<=" | ">=", number]);
  const { x } = simplex(linearProgram("min", [...PRODUCTS.map(() => 0), ...limits.map(() => 1)], rows));
  return limits.map(({ name }, i) => ({ name, by: x![n + i] })).filter(({ by }) => by.compare(Fraction.of(0)) > 0).map(({ name, by }) => ({ name, by: by.toNumber() }));
}
