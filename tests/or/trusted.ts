import { savedRuns } from "../../src/lib/saved-runs.mjs";
import type { Bend } from "../../src/lib/or/curvature.ts";
import type { Sign } from "../../src/lib/or/dual.ts";
import { type LinearProgram, linearProgram, type Relation } from "../../src/lib/or/simplex.ts";

/** The problems and answers that trusted.py saved. */

interface Program {
  goal: "max" | "min";
  c: number[];
  rows: [number[], Relation, number][];
}

interface Cases {
  fraction: { a: string; b: string; sum: string; difference: string; product: string; quotient: string; floor: number; ceil: number; order: number; float: number };
  lp: Program & { status: string; value: number | null };
  whole: Program & { status: string; value: number | null };
  signed: Program & { signs: Sign[]; status: string; value: number | null };
  curve: Program & { row: number; values: (number | null)[] };
  flow: { arcs: [number, number, number, number][]; supplies: number[]; sent: number; cost: number };
  closest: { target: number[]; normal: number[]; limit: number; x: number[]; multiplier: number };
  queue: { arrivals: number; service: number; servers: number; room?: number; givesUp?: number; empty: number; inSystem: number; waiting: number; full: number };
  jobs: { events: ["submit" | "claim" | "renew" | "finish" | "fail", unknown[], number | boolean, [string, number, number | null][]][] };
  formula: { text: string; bend: Bend; sign: string };
  system: { matrix: number[][]; rhs: number[]; x: number[] };
}

const saved = savedRuns("tests/or", "npm run trusted").savedOutput("trusted.py");
if (saved === null) throw new Error("tests/or/trusted.py changed since its answers were saved. Run: npm run trusted");
const all: { kind: string }[] = saved.split("\n").map((line) => JSON.parse(line));

export function trusted<Kind extends keyof Cases>(kind: Kind): Cases[Kind][] {
  const cases = all.filter((one) => one.kind === kind);
  if (cases.length === 0) throw new Error(`trusted.py saved no "${kind}" problems`);
  return cases as unknown as Cases[Kind][];
}

export function program({ goal, c, rows }: Program): LinearProgram {
  return linearProgram(goal, c, rows);
}

/** Equal up to the rounding of the other solver. */
export function close(a: number, b: number, tolerance = 1e-6) {
  return Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(b));
}
