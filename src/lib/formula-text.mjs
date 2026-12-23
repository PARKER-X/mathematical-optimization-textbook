import katex from "katex";

/**
 * Formulas as a line of plain text, such as x_B = B^(−1) b, for places that cannot typeset them:
 * search results, PDF bookmarks and screen readers. KaTeX reads the TeX, so whatever it can typeset works here.
 */

/** @typedef {{ tag: string, children: (Node | string)[] }} Node */

const SPACED = /^[=≤≥<>≠≈≡∼∝∈∉⊆⊂⊇∪∩∖→←↔↦⇒⇐⇔⟹⟸⟺⟶⟷≻⪰≺⪯≫≪+−×⋅·±∣∧∨]+$/;

/** Marks above a letter, as the characters that Unicode puts on top of the one before */
const ACCENTS = new Map([["^", "\u0302"], ["ˉ", "\u0304"], ["‾", "\u0304"], ["~", "\u0303"], ["˙", "\u0307"], ["⃗", "\u20d7"], ["→", "\u20d7"], ["˘", "\u0306"]]);

function parse(/** @type {string} */ mathml) {
  /** @type {Node} */
  const root = { tag: "root", children: [] };
  const open = [root];
  for (const [, closing, tag, alone, text] of mathml.matchAll(/<(\/?)(\w+)[^>]*?(\/?)>|([^<]+)/g)) {
    if (text !== undefined) {
      open[0].children.push(text);
    } else if (closing) {
      open.shift();
    } else {
      /** @type {Node} */
      const node = { tag, children: [] };
      open[0].children.push(node);
      if (!alone) open.unshift(node);
    }
  }
  return root;
}

const RAISED = new Set(["msub", "msup", "msubsup", "munder", "mover", "munderover", "mfrac"]);

const group = (/** @type {string} */ text) => (/^(?:[\p{L}\p{N}\p{M}.]+|.)$/u.test(text) ? text : `(${text})`);

/** Keeps c_i x_i apart, which only their place on the line does in a typeset formula */
function join(/** @type {(Node | string)[]} */ nodes) {
  return nodes.reduce((/** @type {string} */ line, node, i) => {
    const before = nodes[i - 1];
    const text = write(node);
    return line + (typeof before === "object" && RAISED.has(before.tag) && /^[\p{L}\p{N}∑∏∫√]/u.test(text) ? " " : "") + text;
  }, "");
}

/** @returns {string} */
function write(/** @type {Node | string} */ node) {
  if (typeof node === "string") {
    return node.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  }
  const parts = node.children.map(write);
  const [base = "", second = "", third = ""] = parts.map((part) => part.trim());
  const small = (/** @type {string} */ text) => group(text.replace(/ ([^\p{L}]) /gu, "$1"));
  const above = (/** @type {string} */ text) => (/^′+$/.test(text) ? text : text && `^${small(text)}`);
  const below = (/** @type {string} */ text) => text && `_${small(text)}`;
  switch (node.tag) {
    case "annotation":
      return "";
    case "mfrac":
      return `${group(base)}/${group(second)}`;
    case "msqrt":
      return `√${group(join(node.children).trim())}`;
    case "mroot":
      return `${group(second)}√${group(base)}`;
    case "msub":
    case "munder":
      return base + below(second);
    case "msup":
      return base + above(second);
    case "mover":
      return base + (ACCENTS.get(second) ?? above(second));
    case "msubsup":
    case "munderover":
      return base + below(second) + above(third);
    case "mtable":
      return parts.join("; ");
    case "mtr":
      // The columns of an equation, or those of a matrix
      return parts.map((part) => part.trim()).filter(Boolean).join(parts.slice(1).some((part) => SPACED.test(part.trim()[0])) ? " " : ", ");
    case "mspace":
      return " ";
    case "mo": {
      const sign = parts.join("");
      // An invisible "apply this function", as after max
      if (sign === "\u2061") return " ";
      return SPACED.test(sign) ? ` ${sign} ` : sign;
    }
    default:
      return join(node.children);
  }
}

export function formulaText(/** @type {string} */ tex) {
  return write(parse(katex.renderToString(tex, { output: "mathml", throwOnError: false, strict: "ignore" })))
    .replace(/[\s\u00a0\u200b]+/g, " ")
    .trim()
    .replace(/∗/g, "*")
    .replace(/∣/g, "|")
    // A sign in front of a number is part of it
    .replace(/(^|[(\[,;=≤≥<>] ?)([−+±]) (?=[\p{L}\p{N}(])/gu, "$1$2")
    .replace(/([(\[]) | (?=[)\],;])/g, "$1")
    .replace(/(\p{L}) (?=\()/gu, "$1")
    .trim();
}

/** Text in which every $formula$ is written out */
export function writeOutFormulas(/** @type {string} */ text) {
  return text.replace(/\$([^$]+)\$/g, (_, tex) => formulaText(tex));
}
