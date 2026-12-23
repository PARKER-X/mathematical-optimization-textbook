import { fileOf, wordsOf } from "./words.mjs";

/**
 * Makes the files of the search index. A browser loads `index.json` when a reader opens the search, then only the
 * words that start like those in the query, then the text of the chapters it shows. So a search costs about the
 * same however long the book gets.
 */

/** @typedef {import("./sections.mjs").Section} Section */
/** @typedef {{ slug: string, number: number, title: string, sections: [id: string, level: number, heading: string][] }} IndexedChapter */
/** @typedef {{ files: string[], chapters: IndexedChapter[] }} Index `files` are those with words */
/** @typedef {Record<string, number[]>} Words For each word: section, points, section, points… */

/** How much a word counts for a section, on top of up to 22 points for how often its text uses the word */
const IN_HEADING = 20;
const IN_TITLE = 15;
/** Every section of "Duality Theory" is a little about duality */
const IN_TITLE_OF_CHAPTER = 3;
/** The title of a cited paper says little about the chapter */
const IN_REFERENCES = 0.4;

/**
 * @param {{ slug: string, chapterNumber: number, title: string, sections: Section[] }[]} book
 * @returns {Map<string, unknown>} the content of each file by its name, without .json
 */
export function buildIndex(book) {
  const texts = book.map(({ sections }) => sections.map(({ text }) => wordsOf(text).map(({ word }) => word)));
  const lengths = texts.flat().map((words) => words.length);
  const average = lengths.reduce((sum, length) => sum + length, 0) / lengths.length;

  /** @type {Map<string, Map<string, number[]>>} */
  const files = new Map();
  let place = 0;
  book.forEach(({ chapterNumber, title, sections }, i) => {
    const titleWords = wordsOf(`Chapter ${chapterNumber} ${title}`).map(({ word }) => word);
    sections.forEach(({ id, level, heading }, k) => {
      /** @type {Map<string, number>} */
      const uses = new Map();
      for (const word of texts[i][k]) uses.set(word, (uses.get(word) ?? 0) + 1);
      // The usual BM25 formula: each further use of a word counts less, and more so in a long section
      const slowness = 1.2 * (0.25 + (0.75 * texts[i][k].length) / average);
      const most = 22 * (id === "references" ? IN_REFERENCES : 1);
      const points = new Map(Array.from(uses, ([word, count]) => [word, (most * count) / (count + slowness)]));
      const give = (/** @type {string[]} */ words, /** @type {number} */ extra) =>
        new Set(words).forEach((word) => points.set(word, (points.get(word) ?? 0) + extra));
      give(titleWords, level === 1 ? IN_HEADING + IN_TITLE : IN_TITLE_OF_CHAPTER);
      if (level !== 1) give(wordsOf(heading).map(({ word }) => word), IN_HEADING);

      for (const [word, value] of points) {
        const file = files.get(fileOf(word)) ?? new Map();
        files.set(fileOf(word), file);
        const places = file.get(word) ?? [];
        places.push(place, Math.max(1, Math.round(value)));
        file.set(word, places);
      }
      place++;
    });
  });

  /** @type {Index} */
  const index = {
    files: [...files.keys()].sort(),
    chapters: book.map(({ slug, chapterNumber, title, sections }) => ({
      slug,
      number: chapterNumber,
      title,
      sections: sections.map(({ id, level, heading }) => [id, level, heading]),
    })),
  };
  return new Map([
    ["index", index],
    ...Array.from(files, ([name, words]) => /** @type {[string, unknown]} */ ([`words/${name}`, Object.fromEntries(words)])),
    ...book.map(({ slug, sections }) => /** @type {[string, unknown]} */ ([`text/${slug}`, sections.map(({ text }) => text)])),
  ]);
}
