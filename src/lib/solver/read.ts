import { type Fraction, ZERO } from "../or/fraction.ts";
import { inOrder, plainSymbols, readTerms, Unreadable } from "../or/notation.ts";
import type { Model } from "./model.ts";

/**
 * Reads a model that someone typed. It is the notation of ../or/notation.ts with three more things that a real
 * solver can use: names for constraints, whole-number variables and variables that may be negative.
 *
 *   max 40x1 + 30x2
 *   assembly: 2x1 + x2 <= 10
 *   painting: x1 + 2x2 <= 11
 *   whole x1, x2
 *
 * Every variable is at least zero unless a line says "free x1". "yesno x1" allows only 0 and 1.
 */
export function readModel(text: string): { model: Model } | { error: string } {
  try {
    return { model: read(text) };
  } catch (error) {
    if (error instanceof Unreadable) return { error: error.message };
    throw error;
  }
}

/** Words that describe variables. The other spellings are those of common solver files. */
const KINDS: Record<string, "whole" | "yesno" | "free"> = {
  whole: "whole", int: "whole", integer: "whole", integers: "whole", general: "whole", generals: "whole",
  yesno: "yesno", bin: "yesno", binary: "yesno", binaries: "yesno",
  free: "free",
};
const KIND = new RegExp(`^(${Object.keys(KINDS).join("|")})(?![a-z0-9]):?\\s*(.*)$`, "i");

function read(text: string): Model {
  const lines = text
    .split(/[\n;]/)
    .map((line) => plainSymbols(line).replace(/^\s*(subject to|such that|s\.t\.|st)(?![a-z0-9]):?/i, "").trim())
    .filter((line) => line && !/^end$/i.test(line));
  const [first = "", ...rest] = lines;
  const start = /^(max|min)(?:imi[sz]e)?(?![a-z0-9]):?\s*(?:[a-z]\w*\s*=(?!=))?/i.exec(first);
  if (!start) throw new Unreadable("Start with the objective, for example: max 40x1 + 30x2");
  const objective = readTerms(first.slice(start[0].length), first);

  const kinds = new Map<string, "whole" | "yesno" | "free">();
  const rows: { name: string; terms: Map<string, Fraction>; lower: number; upper: number }[] = [];
  for (const line of rest) {
    const kind = KIND.exec(line);
    if (kind && !/[<>=]/.test(line)) {
      const names = kind[2].split(/[\s,]+/).filter(Boolean);
      if (names.length === 0) throw new Unreadable(`Say which variables after "${kind[1]}", for example: ${kind[1]} x1, x2`);
      for (const name of names) kinds.set(name, KINDS[kind[1].toLowerCase()]);
      continue;
    }
    const named = /^([a-z][\w -]*?)\s*:\s*(.*)$/i.exec(line);
    const body = named ? named[2] : line;
    const sides = body.split(/(<=|>=|=)/);
    if (sides.length !== 3) throw new Unreadable(`"${line}" needs exactly one <=, >= or =`);
    const [left, relation, right] = [readTerms(sides[0], line), sides[1], readTerms(sides[2], line)];
    // Everything with a variable goes to the left, every constant to the right
    const terms = new Map(left.terms);
    for (const [name, value] of right.terms) terms.set(name, (terms.get(name) ?? ZERO).minus(value));
    if ([...terms.values()].every((value) => value.sign === 0)) throw new Unreadable(`"${line}" has no variable in it`);
    const limit = right.constant.minus(left.constant).toNumber();
    const name = named?.[1] ?? `row ${rows.length + 1}`;
    if (rows.some((row) => row.name === name)) throw new Unreadable(`Two constraints are called "${name}"`);
    rows.push({ name, terms, lower: relation === "<=" ? -Infinity : limit, upper: relation === ">=" ? Infinity : limit });
  }

  const names = inOrder([...new Set([objective, ...rows].flatMap(({ terms }) => [...terms.keys()]))]);
  if (names.length === 0) throw new Unreadable("The model has no variables. Write them like x1 or x2.");
  const unknown = [...kinds.keys()].find((name) => !names.includes(name));
  if (unknown) throw new Unreadable(`"${unknown}" is not used in the objective or a constraint`);

  return {
    goal: start[1].toLowerCase() as "max" | "min",
    constant: objective.constant.toNumber(),
    variables: names.map((name) => {
      const kind = kinds.get(name);
      return {
        name,
        cost: (objective.terms.get(name) ?? ZERO).toNumber(),
        lower: kind === "free" ? -Infinity : 0,
        upper: kind === "yesno" ? 1 : Infinity,
        whole: kind === "whole" || kind === "yesno",
      };
    }),
    constraints: rows.map(({ name, terms, lower, upper }) => ({
      name,
      terms: [...terms].filter(([, value]) => value.sign !== 0).map(([variable, value]) => [names.indexOf(variable), value.toNumber()]),
      lower,
      upper,
    })),
  };
}
