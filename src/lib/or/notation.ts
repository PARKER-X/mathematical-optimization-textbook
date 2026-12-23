import { Fraction, ZERO } from "./fraction.ts";
import type { Constraint, LinearProgram, Relation } from "./simplex.ts";

/** Reading linear programs that people type, and writing problems and numbers for people to read. */

/**
 * Reads a problem with one line for the objective and one for each constraint:
 *
 *   max 40x1 + 30x2
 *   2x1 + x2 <= 10
 *   x1 + 2x2 <= 11
 *
 * A semicolon also ends a line. Numbers may be decimals or fractions such as 2/3. Every variable
 * is at least zero, so x1 >= 0 may be left out. An error says what to change, in plain words.
 */
export function parseProblem(text: string): { problem: LinearProgram } | { error: string } {
  try {
    return { problem: read(text) };
  } catch (error) {
    if (error instanceof Unreadable) return { error: error.message };
    throw error;
  }
}

export class Unreadable extends Error {}

type Terms = { terms: Map<string, Fraction>; constant: Fraction };

function read(text: string): LinearProgram {
  const lines = text
    .split(/[\n;]/)
    .map((line) => plainSymbols(line).replace(/^\s*(subject to|such that|s\.t\.|st)(?![a-z0-9]):?/i, "").trim())
    .filter(Boolean);
  const [first = "", ...rest] = lines;
  const start = /^(max|min)(?:imi[sz]e)?(?![a-z0-9]):?\s*(?:[a-z]\w*\s*=(?!=))?/i.exec(first);
  if (!start) throw new Unreadable("Start with the objective, for example: max 40x1 + 30x2");
  const objective = readTerms(first.slice(start[0].length), first);
  if (objective.constant.sign !== 0) throw new Unreadable("Leave the constant out of the objective. It does not change the best plan.");

  const constraints = rest.map((line) => {
    const sides = line.split(/(<=|>=|=)/);
    if (sides.length !== 3) throw new Unreadable(`"${line}" needs exactly one <=, >= or =`);
    const [left, relation, right] = [readTerms(sides[0], line), sides[1] as Relation, readTerms(sides[2], line)];
    // Everything with a variable goes to the left, every constant to the right
    const terms = new Map(left.terms);
    for (const [name, value] of right.terms) terms.set(name, (terms.get(name) ?? ZERO).minus(value));
    return { terms, relation, rhs: right.constant.minus(left.constant), line };
  });

  const names = inOrder([...new Set([objective, ...constraints].flatMap(({ terms }) => [...terms.keys()]))]);
  if (names.length === 0) throw new Unreadable("The problem has no variables. Write them like x1 or x2.");
  // The simplex method names its slack, surplus and artificial variables s1, e1 and a1
  const reserved = names.find((name) => /^[aes]\d+$/i.test(name));
  if (reserved) {
    const number = /^e/i.test(reserved) ? " If you meant a large number, write it in full." : "";
    throw new Unreadable(`${reserved} is a name the method needs for itself. Use another letter.${number}`);
  }
  const list = (terms: Terms["terms"]) => names.map((name) => terms.get(name) ?? ZERO);

  return {
    goal: start[1].toLowerCase() as "max" | "min",
    objective: list(objective.terms),
    names,
    constraints: constraints
      .map(({ terms, relation, rhs, line }): Constraint => {
        const coefficients = list(terms);
        if (coefficients.every((value) => value.sign === 0)) throw new Unreadable(`"${line}" has no variable in it`);
        return { coefficients, relation, rhs };
      })
      .filter((constraint) => !saysNotNegative(constraint)),
  };
}

export function plainSymbols(line: string) {
  return line
    .replace(/[₀-₉]/g, (digit) => String(digit.charCodeAt(0) - 0x2080))
    .replace(/[−–]/g, "-")
    .replace(/≤|=<|<(?!=)/g, "<=")
    .replace(/≥|=>|(?<!<)>(?!=)/g, ">=")
    .replace(/[·×]/g, "*")
    .replace(/([a-z])_(\d)/gi, "$1$2");
}

/** Reads a sum such as 2x1 - x2/3 + 4. */
export function readTerms(text: string, line: string): Terms {
  const terms: Terms["terms"] = new Map();
  let constant = ZERO;
  let rest = text.trim();
  if (!rest) throw new Unreadable(`Something is missing in "${line}"`);
  for (let first = true; rest; first = false) {
    const match = /^([+-]?)\s*(?:\(?\s*(\d+\.?\d*|\.\d+)(?:\s*\/\s*(\d+\.?\d*))?\s*\)?)?\s*(\*?)\s*([a-z][a-z]*\d*)?(?:\s*\/\s*(\d+\.?\d*))?\s*/i.exec(rest)!;
    const [whole, sign, top, bottom, , name, divisor] = match;
    if (!top && !name) throw new Unreadable(`"${rest}" in "${line}" is not a number or a variable`);
    if (!first && !sign) {
      throw new Unreadable(
        /^[a-z(]/i.test(rest) && text.includes("*")
          ? `Variables may not be multiplied with each other in a linear problem: "${line}"`
          : `Write + or - before "${rest}" in "${line}"`
      );
    }
    rest = rest.slice(whole.length);
    if (/^[*^(]/.test(rest)) throw new Unreadable(`Only a number times a variable is allowed in a linear problem: "${line}"`);
    if ([bottom, divisor].some((value) => value && Fraction.of(value).sign === 0)) throw new Unreadable(`"${line}" divides by zero`);
    let value = Fraction.of(top ?? 1);
    if (bottom) value = value.over(bottom);
    if (divisor) value = value.over(divisor);
    if (sign === "-") value = value.negated();
    if (name) terms.set(name, (terms.get(name) ?? ZERO).plus(value));
    else constant = constant.plus(value);
  }
  return { terms, constant };
}

/** x1, x2, x10 by number. Other names in the order they appear. */
export function inOrder(names: string[]) {
  const parts = names.map((name) => /^([a-z]+)(\d+)$/i.exec(name));
  if (!parts.every((part) => part && part[1] === parts[0]![1])) return names;
  return [...names].sort((a, b) => Number(/\d+$/.exec(a)) - Number(/\d+$/.exec(b)));
}

function saysNotNegative({ coefficients, relation, rhs }: Constraint) {
  const used = coefficients.filter((value) => value.sign !== 0);
  return rhs.sign === 0 && used.length === 1 && relation === (used[0].sign > 0 ? ">=" : "<=");
}

/** 5, −0.5 and 2/3: a decimal when two places are exact, otherwise a fraction, or ≈ if that is long. */
export function show(value: Fraction): string {
  const exact = value.times(100).isInteger ? value.toDecimal(2).replace(/\.?0+$/, "") : `${value}`;
  const text = exact.length <= 11 ? exact : `≈${value.toDecimal(4)}`;
  return text.replace("-", "−");
}

/** x1 as x₁. */
export function showName(name: string) {
  return name.replace(/\d/g, (digit) => String.fromCharCode(0x2080 + Number(digit)));
}

/** 40x₁ + 30x₂ */
export function showSum(coefficients: Fraction[], names: string[]): string {
  const text = coefficients
    .map((value, j) => {
      if (value.sign === 0) return "";
      const size = show(value.abs());
      const factor = size === "1" ? "" : size.includes("/") ? `(${size})` : size;
      return `${value.sign < 0 ? " − " : " + "}${factor}${showName(names[j])}`;
    })
    .join("");
  return text.replace(/^ \+ /, "").replace(/^ − /, "−") || "0";
}

const SIGNS: Record<Relation, string> = { "<=": "≤", ">=": "≥", "=": "=" };

/** 2x₁ + x₂ ≤ 10 */
export function showConstraint({ coefficients, relation, rhs }: Constraint, names: string[]): string {
  return `${showSum(coefficients, names)} ${SIGNS[relation]} ${show(rhs)}`;
}

/** (3, 4) */
export function showPoint(x: Fraction[]) {
  return `(${x.map(show).join(", ")})`;
}
