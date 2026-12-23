/**
 * How the search index and a query are split into words. Both use this file, so that they agree.
 */

const GREEK = new Map(
  Object.entries({
    α: "alpha", β: "beta", γ: "gamma", δ: "delta", ε: "epsilon", ζ: "zeta", η: "eta", θ: "theta", ι: "iota", κ: "kappa",
    λ: "lambda", μ: "mu", ν: "nu", ξ: "xi", π: "pi", ρ: "rho", σ: "sigma", τ: "tau", φ: "phi", χ: "chi", ψ: "psi", ω: "omega",
  })
);

/** Lower case without accents, and Greek letters by name: "Erdős" becomes "erdos" and "λ" becomes "lambda" */
const fold = (/** @type {string} */ word) =>
  word.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[α-ω]/g, (letter) => GREEK.get(letter) ?? letter);

/** A number such as 13.1 or 85,900, a kind of queue such as M/M/1, or a plain word */
const WORD =
  /(?<![\p{L}\p{N}])(?:\d+(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)+|[\p{L}\d](?:\/[\p{L}\d])+(?![\p{L}\p{N}]))|[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu;

/** The words of a text and where they are in it. */
export function wordsOf(/** @type {string} */ text) {
  return Array.from(text.matchAll(WORD), ({ 0: word, index }) => ({
    word: fold(word).replace(/,/g, ""),
    start: index,
    end: index + word.length,
  }));
}

const LITTLE = new Set("a an and are as at be by can do does for from how i in is it of on or that the this to vs what when where which why with".split(" "));

/** The words that a query looks for: all but the little ones, unless there are no others. */
export function wantedWords(/** @type {string} */ query) {
  const words = [...new Set(wordsOf(query).map(({ word }) => word))];
  const main = words.filter((word) => !LITTLE.has(word));
  return main.length > 0 ? main : words;
}

/** Words that start with the same two letters share a file, and so do numbers with the same first digit. */
export function fileOf(/** @type {string} */ word) {
  const start = /^(?:[a-z][a-z0-9]?|\d)/.exec(word);
  return start ? start[0] : "other";
}

/** Whether a word of a query also finds longer words. One letter or a number would find too many. */
export const findsLonger = (/** @type {string} */ word) => word.length > 1 && !/^\d/.test(word);
