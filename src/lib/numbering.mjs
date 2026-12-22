import { PARTS } from "../data/book-order.mjs";

/**
 * Turns permanent IDs into the numbers readers see. No file access, so client
 * components can use it too. Reference syntax is documented in README.md.
 *
 * @typedef {{ kind: string, number: string, order: number, title?: string, href?: string }} Place
 */

const CHAPTER_IDS = PARTS.flatMap((part) => part.chapters);

/** @type {Record<string, { short: [string, string], long: [string, string], default: "short" | "long", parens?: boolean }>} */
const WORDS = {
  chapter: { short: ["Ch.", "Ch."], long: ["Chapter", "Chapters"], default: "long" },
  part: { short: ["Part", "Parts"], long: ["Part", "Parts"], default: "long" },
  equation: { short: ["Eq.", "Eqs."], long: ["Equation", "Equations"], default: "short", parens: true },
  example: { short: ["Example", "Examples"], long: ["Worked Example", "Worked Examples"], default: "long" },
  theorem: { short: ["Thm.", "Thms."], long: ["Theorem", "Theorems"], default: "long" },
  definition: { short: ["Def.", "Defs."], long: ["Definition", "Definitions"], default: "long" },
  figure: { short: ["Fig.", "Figs."], long: ["Figure", "Figures"], default: "long" },
  exercise: { short: ["Ex.", "Exs."], long: ["Exercise", "Exercises"], default: "long" },
};

/** @param {number} n */
export function romanNumeral(n) {
  let left = n;
  let out = "";
  for (const [value, digits] of /** @type {[number, string][]} */ ([
    [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
  ])) {
    for (; left >= value; left -= value) out += digits;
  }
  return out;
}

/** @param {string} id */
export function chapterNumber(id) {
  const index = CHAPTER_IDS.indexOf(id);
  if (index === -1) throw new Error(`no chapter has the ID "${id}" in book-order.mjs`);
  return index + 1;
}

/** @param {string} key */
export function partNumber(key) {
  const index = PARTS.findIndex((part) => part.key === key);
  if (index === -1) throw new Error(`no part has the key "${key}" in book-order.mjs`);
  return index + 1;
}

/**
 * @param {string} target a chapter ID, or `part:` and a part key
 * @returns {Place}
 */
export function resolvePlace(target) {
  if (target.startsWith("part:")) {
    const order = partNumber(target.slice(5));
    return { kind: "part", number: romanNumeral(order), order, title: PARTS[order - 1].title };
  }
  const order = chapterNumber(target);
  return { kind: "chapter", number: String(order), order };
}

/**
 * Formats one target ("LP-08"), a range ("LP-01..LP-10") or a list of either.
 *
 * @param {string} to
 * @param {string} [as] short, long, number or title
 * @param {(target: string) => Place} [resolve]
 * @param {(text: string, href?: string) => string} [link]
 */
export function formatRef(to, as, resolve = resolvePlace, link = (text) => text) {
  if (as && !["short", "long", "number", "title"].includes(as)) {
    throw new Error(`unknown reference style "${as}"`);
  }
  const groups = to
    .split(",")
    .map((group) => group.split("..").map((target) => resolve(target.trim())));
  const places = groups.flat();
  const { kind } = places[0];
  if (places.some((place) => place.kind !== kind)) {
    throw new Error(`"${to}" mixes different kinds of target`);
  }
  for (const group of groups) {
    if (group.length > 2 || (group.length === 2 && group[0].order >= group[1].order)) {
      throw new Error(`"${to}" is not a range in book order`);
    }
  }

  const words = WORDS[kind];
  const style = as === "short" || as === "long" ? as : words.default;
  const number = (/** @type {Place} */ place) =>
    words.parens && as !== "number" ? `(${place.number})` : place.number;

  if (places.length === 1) {
    const [place] = places;
    if (as === "number") return link(place.number, place.href);
    const label = `${words[style][0]} ${number(place)}`;
    if (as !== "title") return link(label, place.href);
    if (!place.title) throw new Error(`"${to}" has no title to show`);
    return link(`${label}: ${place.title}`, place.href);
  }

  if (as === "title") throw new Error(`"${to}" is a list, so it cannot show a title`);
  const items = groups.map((group) =>
    group.map((place) => link(number(place), place.href)).join("–")
  );
  const joined =
    style === "short" || as === "number" || items.length === 1
      ? items.join(", ")
      : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
  return as === "number" ? joined : `${words[style][1]} ${joined}`;
}

/**
 * Chapter and part references for text that lives outside the chapter files.
 *
 * @param {string} to
 * @param {string} [as]
 */
export function refText(to, as) {
  return formatRef(to, as);
}
