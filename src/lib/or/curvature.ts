/** Reads a formula and finds out by rules, without computing a value, whether it is convex. The rules are those of CVXPY. */

export type Bend = "constant" | "straight" | "convex" | "concave" | "unknown";
type Sign = "plus" | "minus" | "unknown";
type Values = Record<string, number>;

export interface Node {
  text: string;
  bend: Bend;
  sign: Sign;
  why: string;
  inside: Node[];
  value: (at: Values) => number;
}

/** What each function is known for: how it bends, its sign, and whether it rises. */
const ATOMS: Record<string, { bend: "convex" | "concave"; sign: (inside: Sign) => Sign; rises: "always" | "never" | "with sign"; inputs: [least: number, most: number]; value: (...inputs: number[]) => number }> = {
  square: { bend: "convex", sign: () => "plus", rises: "with sign", inputs: [1, 1], value: (x) => x * x },
  abs: { bend: "convex", sign: () => "plus", rises: "with sign", inputs: [1, 1], value: Math.abs },
  exp: { bend: "convex", sign: () => "plus", rises: "always", inputs: [1, 1], value: Math.exp },
  inv: { bend: "convex", sign: () => "plus", rises: "never", inputs: [1, 1], value: (x) => (x > 0 ? 1 / x : NaN) },
  norm: { bend: "convex", sign: () => "plus", rises: "with sign", inputs: [2, 6], value: Math.hypot },
  sqrt: { bend: "concave", sign: () => "plus", rises: "always", inputs: [1, 1], value: Math.sqrt },
  log: { bend: "concave", sign: () => "unknown", rises: "always", inputs: [1, 1], value: Math.log },
};
export const FUNCTIONS = [...Object.keys(ATOMS), "max", "min"];

const flip = { plus: "minus", minus: "plus", unknown: "unknown", convex: "concave", concave: "convex", constant: "constant", straight: "straight" } as const;
const WORD: Record<Bend, string> = { constant: "constant", straight: "straight", convex: "convex", concave: "concave", unknown: "unknown" };

/** Constants and straight lines fit into both kinds */
const isConvex = (bend: Bend) => bend === "constant" || bend === "straight" || bend === "convex";
const isConcave = (bend: Bend) => bend === "constant" || bend === "straight" || bend === "concave";
const together = (bends: Bend[]): Bend =>
  bends.every((one) => one === "constant") ? "constant"
    : bends.every((one) => one === "constant" || one === "straight") ? "straight"
    : bends.every(isConvex) ? "convex" : bends.every(isConcave) ? "concave" : "unknown";
const sameSign = (signs: Sign[]): Sign => (signs.every((one) => one === signs[0]) ? signs[0] : "unknown");

function number(value: number, text: string): Node {
  return { text, bend: "constant", sign: value >= 0 ? "plus" : "minus", why: "a number", inside: [], value: () => value };
}

function times(a: Node, b: Node, text: string): Node {
  const value = (at: Values) => a.value(at) * b.value(at);
  const sign = a.sign === "unknown" || b.sign === "unknown" ? "unknown" : a.sign === b.sign ? "plus" : "minus";
  if (a.bend === "constant" && b.bend === "constant") return number(value({}), text);
  const [factor, other] = a.bend === "constant" ? [a, b] : [b, a];
  if (factor.bend !== "constant") return { text, bend: "unknown", sign, why: "two decisions are multiplied, and no rule covers that", inside: [a, b], value };
  if (factor.value({}) < 0) return { text, bend: flip[other.bend as "convex"] ?? "unknown", sign, why: "a negative factor turns the bend around", inside: [other], value };
  return { text, bend: other.bend, sign, why: "a positive factor keeps the bend", inside: [other], value };
}

function sum(parts: Node[], text: string): Node {
  const value = (at: Values) => parts.reduce((total, part) => total + part.value(at), 0);
  const bend = together(parts.map((part) => part.bend));
  if (bend === "constant") return number(value({}), text);
  const why = bend === "unknown" ? (parts.some((part) => part.bend === "unknown") ? "one part is unknown" : "one part bends up and another down, and nobody knows who wins") : `a sum of ${bend === "straight" ? "straight" : bend} parts`;
  return { text, bend, sign: sameSign(parts.map((part) => part.sign)), why, inside: parts, value };
}

function call(name: string, inside: Node[], text: string): Node {
  if (name === "max" || name === "min") {
    const bend = name === "max" ? "convex" : "concave";
    const fits = inside.every((part) => (name === "max" ? isConvex : isConcave)(part.bend));
    const signs = inside.map((part) => part.sign);
    const strong = name === "max" ? "plus" : "minus";
    const value = (at: Values) => Math[name as "max" | "min"](...inside.map((part) => part.value(at)));
    if (inside.every((part) => part.bend === "constant")) return number(value({}), text);
    return {
      text, inside, value, bend: fits ? bend : "unknown", sign: signs.includes(strong) ? strong : sameSign(signs),
      why: fits ? `the ${name === "max" ? "largest" : "smallest"} of ${bend} or straight parts is ${bend}` : `every part of a ${name} must be ${bend} or straight`,
    };
  }
  const atom = ATOMS[name];
  const bends = together(inside.map((part) => part.bend));
  const sign = sameSign(inside.map((part) => part.sign));
  const value = (at: Values) => atom.value(...inside.map((part) => part.value(at)));
  if (bends === "constant") return number(value({}), text);
  const made = { text, inside, value, sign: atom.sign(sign) };
  if (bends === "straight") return { ...made, bend: atom.bend, why: `${name} is ${atom.bend}, and its inside is straight` };
  const rises = atom.rises === "with sign" ? (sign === "plus" ? "rises" : sign === "minus" ? "falls" : "both") : atom.rises === "always" ? "rises" : "falls";
  // Rising functions want an inside of their own kind, falling ones the opposite
  const wanted = rises === "rises" ? atom.bend : flip[atom.bend];
  if (rises !== "both" && bends === wanted) return { ...made, bend: atom.bend, why: `${name} is ${atom.bend} and ${rises} here, and its inside is ${wanted}` };
  const why = bends === "unknown" ? "nothing is known about its inside"
    : rises === "both" ? `${name} falls and rises, because its inside may be negative or positive`
    : `${name} is ${atom.bend} and ${rises} here, so its inside must be ${WORD[wanted]}, not ${WORD[bends]}`;
  return { ...made, bend: "unknown", why };
}

/** Throws an error with a sentence for the reader if the text is not a formula. */
export function readFormula(text: string): Node {
  const tokens = text.match(/\d+(?:\.\d+)?|[a-zA-Z]+|[-+*/(),]|\S/g) ?? [];
  let at = 0;
  const take = (wanted?: string) => {
    const token = tokens[at];
    if (token === undefined) throw new Error("The formula ends too early.");
    if (wanted && token !== wanted) throw new Error(`Expected “${wanted}” and found “${token}”.`);
    at++;
    return token;
  };

  function atom(): Node {
    const token = take();
    if (/^\d/.test(token)) return number(Number(token), token);
    if (token === "(") {
      const inner = terms();
      take(")");
      return { ...inner, text: `(${inner.text})` };
    }
    if (token === "-") {
      const other = factors();
      return times(number(-1, "-1"), other, `-${other.text}`);
    }
    if (FUNCTIONS.includes(token)) {
      take("(");
      const inside = [terms()];
      while (tokens[at] === ",") {
        take();
        inside.push(terms());
      }
      take(")");
      const [least, most] = ATOMS[token]?.inputs ?? [2, 6];
      if (inside.length < least || inside.length > most) throw new Error(`${token} takes ${least === most ? "one part" : "two or more parts, with commas"}.`);
      return call(token, inside, `${token}(${inside.map((part) => part.text).join(", ")})`);
    }
    if (token === "x" || token === "p") {
      return { text: token, bend: "straight", sign: token === "p" ? "plus" : "unknown", why: token === "p" ? "a decision that is never negative" : "a decision", inside: [], value: (values) => values[token] };
    }
    throw new Error(/^[a-zA-Z]/.test(token) ? `“${token}” is not known here. Use x, p, and ${FUNCTIONS.join(", ")}.` : `“${token}” does not belong here.`);
  }
  function factors(): Node {
    let left = atom();
    while (tokens[at] === "*" || tokens[at] === "/") {
      const sign = take();
      const right = atom();
      if (sign === "*") left = times(left, right, `${left.text} * ${right.text}`);
      else if (right.bend === "constant") left = times(left, number(1 / right.value({}), right.text), `${left.text} / ${right.text}`);
      else {
        const [a, b] = [left, right];
        left = { text: `${a.text} / ${b.text}`, bend: "unknown", sign: "unknown", why: "a division by a decision has no rule. For 1 / x with positive x there is inv(x)", inside: [a, b], value: (values) => a.value(values) / b.value(values) };
      }
    }
    return left;
  }
  function terms(): Node {
    const parts = [factors()];
    let words = parts[0].text;
    while (tokens[at] === "+" || tokens[at] === "-") {
      const sign = take();
      const next = factors();
      words += ` ${sign} ${next.text}`;
      parts.push(sign === "+" ? next : times(number(-1, "-1"), next, `-${next.text}`));
    }
    return parts.length === 1 ? parts[0] : sum(parts, words);
  }

  if (tokens.length === 0) throw new Error("Type a formula.");
  const whole = terms();
  if (at < tokens.length) throw new Error(`“${tokens[at]}” does not belong here.`);
  return whole;
}

/** What the drawn curve does between two ends: this looks at values and proves nothing. */
export function looksLike(f: (x: number) => number, from: number, to: number, steps = 200): "convex" | "concave" | "straight" | "both" {
  const values = Array.from({ length: steps + 1 }, (_, i) => f(from + (i / steps) * (to - from))).filter(Number.isFinite);
  const size = Math.max(1, ...values.map(Math.abs));
  const bends = values.slice(1, -1).map((value, i) => (values[i] + values[i + 2] - 2 * value) / size);
  const [up, down] = [bends.some((one) => one > 1e-9), bends.some((one) => one < -1e-9)];
  return up && down ? "both" : up ? "convex" : down ? "concave" : "straight";
}
