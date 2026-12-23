import { fileOf, findsLonger, wantedWords, wordsOf } from "./words.mjs";

/** @typedef {import("./build.mjs").Index} Index */
/** @typedef {import("./build.mjs").Words} Words */
/**
 * @typedef {object} Result
 * @property {string} href
 * @property {string} chapter such as "Ch. 13 · Duality Theory", or "Chapter 13" for the chapter itself
 * @property {string} heading
 * @property {string} [under] the heading of the section it belongs to
 * @property {string} slug
 * @property {number} section its place in the chapter
 */

const SHOWN = 12;
const SHOWN_PER_CHAPTER = 3;

/** Whether a word of the text is one that the query looks for */
const matches = (/** @type {string} */ word, /** @type {string} */ wanted) =>
  word === wanted || (findsLonger(wanted) && word.startsWith(singular(wanted)));

/** "constraints" also finds "constraint" */
const singular = (/** @type {string} */ word) => (/[^s]s$/.test(word) && word.length > 3 ? word.slice(0, -1) : word);

/**
 * @param {(name: string) => Promise<unknown>} load gives a file of the index. Each is asked for once.
 */
export function createSearch(load) {
  /** @type {Map<string, Promise<any>>} */
  const files = new Map();
  /** @returns {Promise<any>} */
  const get = (/** @type {string} */ name) => {
    const file = files.get(name) ?? load(name);
    files.set(name, file);
    // Lets a later search try again
    file.catch(() => files.delete(name));
    return file;
  };

  /** @type {Promise<{ files: Set<string>, sections: Result[] }> | undefined} */
  let opened;
  const open = () =>
    (opened ??= get("index").then(
      (/** @type {Index} */ index) => ({
        files: new Set(index.files),
        sections: index.chapters.flatMap(({ slug, number, title, sections }) => {
          let under = "";
          return sections.map(([id, level, heading], section) => {
            if (level === 2) under = heading;
            return {
              href: `/chapters/${slug}${id && `#${id}`}`,
              chapter: level === 1 ? `Chapter ${number}` : `Ch. ${number} · ${title}`,
              heading,
              ...(level === 3 && under ? { under } : {}),
              slug,
              section,
            };
          });
        }),
      }),
      (error) => {
        opened = undefined;
        throw error;
      }
    ));

  return {
    open,

    /**
     * The sections that fit a query best. Those with all of its words come first; if there are none, those with
     * the most of them.
     *
     * @param {string} query
     * @returns {Promise<Result[]>}
     */
    async find(query) {
      const wanted = wantedWords(query);
      const { files: withWords, sections } = await open();

      /** For each section: how many of the words it has, and its score. @type {Map<number, { words: number, score: number }>} */
      const found = new Map();
      const lists = await Promise.all(
        wanted.map(async (word) => (withWords.has(fileOf(word)) ? /** @type {Words} */ (await get(`words/${fileOf(word)}`)) : {}))
      );
      wanted.forEach((word, i) => {
        /** @type {Map<number, number>} */
        const best = new Map();
        for (const [candidate, uses] of Object.entries(lists[i])) {
          if (!matches(candidate, word)) continue;
          // "dual" finds "duality" too, but a section with "dual" itself is better
          const closeness = candidate === word ? 1 : (0.7 * Math.min(word.length, candidate.length)) / Math.max(word.length, candidate.length);
          for (let k = 0; k < uses.length; k += 2) best.set(uses[k], Math.max(best.get(uses[k]) ?? 0, uses[k + 1] * closeness));
        }
        const rarity = Math.log(1 + sections.length / best.size);
        for (const [section, points] of best) {
          const { words, score } = found.get(section) ?? { words: 0, score: 0 };
          found.set(section, { words: words + 1, score: score + points * rarity });
        }
      });

      const most = Math.max(0, ...Array.from(found.values(), ({ words }) => words));
      /** @type {Map<string, number>} */
      const perChapter = new Map();
      return [...found]
        .filter(([, { words }]) => words === most)
        .sort(([a, { score: scoreA }], [b, { score: scoreB }]) => scoreB - scoreA || a - b)
        .map(([section]) => sections[section])
        .filter(({ slug }) => {
          const count = (perChapter.get(slug) ?? 0) + 1;
          perChapter.set(slug, count);
          return count <= SHOWN_PER_CHAPTER;
        })
        .slice(0, SHOWN);
    },

    /** The part of a result's text that shows most of the query, as pieces for `mark`. */
    async excerpt(/** @type {Result} */ { slug, section }, /** @type {string} */ query) {
      const text = /** @type {string[]} */ (await get(`text/${slug}`))[section];
      return mark(excerptOf(text, query), query);
    },
  };
}

/** Cuts a text into pieces and says which of them the query looks for. */
export function mark(/** @type {string} */ text, /** @type {string} */ query) {
  const wanted = wantedWords(query);
  /** @type {{ text: string, found: boolean }[]} */
  const pieces = [];
  let end = 0;
  for (const word of wordsOf(text)) {
    if (!wanted.some((one) => matches(word.word, one))) continue;
    pieces.push({ text: text.slice(end, word.start), found: false }, { text: text.slice(word.start, word.end), found: true });
    end = word.end;
  }
  pieces.push({ text: text.slice(end), found: false });
  return pieces.filter((piece) => piece.text);
}

const EXCERPT = 180;

function excerptOf(/** @type {string} */ text, /** @type {string} */ query) {
  const wanted = wantedWords(query);
  const words = wordsOf(text);
  const hits = words.flatMap(({ word, start, end }) => {
    const found = wanted.filter((one) => matches(word, one));
    return found.length > 0 ? [{ start, end, found }] : [];
  });

  // The stretch that starts at a hit and shows the most different words of the query, then the most hits
  let best = { start: 0, value: 0 };
  hits.forEach(({ start }, i) => {
    const inside = [];
    for (let k = i; k < hits.length && hits[k].end <= start + EXCERPT * 0.8; k++) inside.push(hits[k]);
    const value = new Set(inside.flatMap(({ found }) => found)).size * 100 + inside.length;
    if (value > best.value) best = { start, value };
  });

  // Some words before it for context, cut between words
  const from = best.start <= 50 ? 0 : (words.find(({ start }) => start >= best.start - 40)?.start ?? 0);
  if (text.length <= from + EXCERPT) return (from > 0 ? "… " : "") + text.slice(from);
  const last = words.filter(({ end }) => end <= from + EXCERPT).pop();
  return `${from > 0 ? "… " : ""}${text.slice(from, last && last.end > from ? last.end : from + EXCERPT)} …`;
}
