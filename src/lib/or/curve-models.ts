import type { Numeric } from "./fraction.ts";
import { linearProgram, type LinearProgram, type Relation } from "./simplex.ts";

/**
 * Five models of one cost curve made of four straight pieces. Each model is built for a fixed amount,
 * so its best value is the cost of this amount, and its relaxation shows what fractions make of it.
 */
export interface CurveModel {
  problem: LinearProgram;
  /** Which variables are switches */
  whole: boolean[];
  /** Limits that every curve needs in a larger model, without the fixed amount and without simple bounds */
  limits: number;
}

export type Curve = [amount: number, cost: number][];
type Row = [number[], Relation, Numeric];

const slopes = (curve: Curve) => curve.slice(1).map(([a, f], k) => (f - curve[k][1]) / (a - curve[k][0]));
const row = (size: number, entries: [at: number, value: number][]) => {
  const all = Array<number>(size).fill(0);
  for (const [at, value] of entries) all[at] += value;
  return all;
};

function build(goal: number[], rows: Row[], switches: number, fixed: Row, bounds: Row[] = []): CurveModel {
  const whole = goal.map((_, j) => j >= goal.length - switches);
  return { problem: linearProgram("min", goal.map(String), [...rows, fixed, ...bounds].map(([left, relation, right]) => [left.map(String), relation, String(right)])), whole, limits: rows.length };
}

/** For each piece: if its switch is on, the amount lies in it and the cost lies on its line. */
function bigM(curve: Curve, amount: number): CurveModel {
  const size = 6;
  const last = curve[4][0];
  const rows: Row[] = [[row(size, [2, 3, 4, 5].map((j) => [j, 1])), "=", 1]];
  slopes(curve).forEach((slope, k) => {
    const [from, cost] = curve[k];
    const to = curve[k + 1][0];
    const over = Math.max(...curve.map(([a, f]) => cost + slope * (a - from) - f));
    rows.push([row(size, [[0, 1], [2 + k, -from]]), ">=", 0]);
    rows.push([row(size, [[0, 1], [2 + k, last - to]]), "<=", last]);
    rows.push([row(size, [[1, 1], [0, -slope], [2 + k, -over]]), ">=", cost - slope * from - over]);
  });
  return build([0, 1, 0, 0, 0, 0], rows, 4, [row(size, [[0, 1]]), "=", amount]);
}

/** Weights on the five points. `rules` says which weights may be used together. */
function weighted(curve: Curve, amount: number, switches: number, rules: Row[]): CurveModel {
  const size = 5 + switches;
  const five = [0, 1, 2, 3, 4];
  return build(
    row(size, five.map((j) => [j, curve[j][1]])),
    [[row(size, five.map((j) => [j, 1])), "=", 1], ...rules],
    switches,
    [row(size, five.map((j) => [j, curve[j][0]])), "=", amount]
  );
}

function neighbors(curve: Curve, amount: number) {
  const rules: Row[] = [[row(9, [5, 6, 7, 8].map((j) => [j, 1])), "=", 1]];
  for (let j = 0; j < 5; j++) {
    const beside = [j - 1, j].filter((k) => k >= 0 && k < 4);
    rules.push([row(9, [[j, 1], ...beside.map((k): [number, number] => [5 + k, -1])]), "<=", 0]);
  }
  return weighted(curve, amount, 4, rules);
}

function twoBits(curve: Curve, amount: number) {
  return weighted(curve, amount, 2, [
    [row(7, [[0, 1], [1, 1], [5, -1]]), "<=", 0],
    [row(7, [[3, 1], [4, 1], [5, 1]]), "<=", 1],
    [row(7, [[2, 1], [6, -1]]), "<=", 0],
    [row(7, [[0, 1], [4, 1], [6, 1]]), "<=", 1],
  ]);
}

/** One amount for each piece, and all but one are zero. */
function onePiece(curve: Curve, amount: number): CurveModel {
  const slope = slopes(curve);
  const rows: Row[] = [[row(8, [4, 5, 6, 7].map((j) => [j, 1])), "=", 1]];
  for (let k = 0; k < 4; k++) {
    rows.push([row(8, [[k, 1], [4 + k, -curve[k][0]]]), ">=", 0]);
    rows.push([row(8, [[k, 1], [4 + k, -curve[k + 1][0]]]), "<=", 0]);
  }
  const goal = [...slope, ...slope.map((s, k) => curve[k][1] - s * curve[k][0])];
  return build(goal, rows, 4, [row(8, [0, 1, 2, 3].map((k) => [k, 1])), "=", amount]);
}

/** A share of each piece. The next piece may start only when the one before is full. */
function fillUp(curve: Curve, amount: number): CurveModel {
  const step = (which: 0 | 1) => curve.slice(1).map((point, k): [number, number] => [k, point[which] - curve[k][which]]);
  const rows: Row[] = [];
  for (let k = 0; k < 3; k++) {
    rows.push([row(7, [[4 + k, 1], [k, -1]]), "<=", 0]);
    rows.push([row(7, [[k + 1, 1], [4 + k, -1]]), "<=", 0]);
  }
  return build(row(7, step(1)), rows, 3, [row(7, step(0)), "=", amount], [[row(7, [[0, 1]]), "<=", 1]]);
}

export const curveModels = { bigM, neighbors, twoBits, onePiece, fillUp };
