import { SOURCES } from "../data/bibliography.mjs";

/**
 * Turns <Cite source="..." /> into numbers and adds the list of references to the end of a
 * chapter. Numbers follow the order in which the chapter first mentions each source.
 */

const CITE_TAG = /<Cite\b([^>]*)>/g;
const MONTHS = "January February March April May June July August September October November December".split(" ");

/** The parts of a reference, in the order they are shown. */
export function describeSource(/** @type {string} */ key) {
  const { by, title, in: container, from, year, doi, url, seen } = SOURCES[key];
  const [y, month, day] = (seen ?? "").split("-").map(Number);
  return {
    by: year ? `${by} (${year})` : by,
    title,
    container,
    from,
    href: doi ? `https://doi.org/${doi}` : String(url),
    address: doi ? `doi:${doi}` : decodeURI(String(url)).replace(/^https?:\/\/(?:www\.)?|\/$/g, ""),
    seen: seen && `read ${day} ${MONTHS[month - 1]} ${y}`,
  };
}

function plainReference(/** @type {string} */ key) {
  const { by, title, container, from, address, seen } = describeSource(key);
  return [by, container ? `“${title}”` : title, container, from, address, seen].filter(Boolean).join(". ") + ".";
}

/**
 * @param {string} text the chapter
 * @param {(offset: number, message: string) => void} report
 * @returns {{ site: string, plain: string, sources: string[] }} the chapter for the website and as
 *   text for search and the PDF, and the keys of its sources in order
 */
export function citeSources(text, report) {
  /** @type {Map<string, number>} how often each source is mentioned */
  const mentions = new Map();
  /** @type {string[]} */
  const plainTags = [];

  const site = text.replace(CITE_TAG, (tag, attributes, offset) => {
    const list = /^ source="([^"]+)" \/$/.exec(attributes)?.[1];
    if (!list) {
      report(offset, `${tag} should look like <Cite source="kuhn-1955" />`);
      plainTags.push("");
      return "";
    }
    const numbers = [];
    const tags = [];
    for (const key of list.split(",").map((part) => part.trim())) {
      if (!Object.hasOwn(SOURCES, key)) {
        report(offset, `no source in src/data/bibliography.mjs has the key "${key}"`);
        continue;
      }
      const count = (mentions.get(key) ?? 0) + 1;
      mentions.set(key, count);
      const number = [...mentions.keys()].indexOf(key) + 1;
      numbers.push(number);
      tags.push(`<Cite number="${number}" id="${mentionId(number, count)}" />`);
    }
    plainTags.push(`[${numbers.join(", ")}]`);
    return tags.join("");
  });

  const sources = [...mentions.keys()];
  if (sources.length === 0) return { site, plain: text, sources };

  let next = 0;
  const heading = "\n\n## References\n\n";
  return {
    site: `${site}${heading}<References sources={${JSON.stringify([...mentions])}} />\n`,
    plain: `${text.replace(CITE_TAG, () => plainTags[next++])}${heading}${sources
      .map((key, i) => `${i + 1}. ${plainReference(key)}`)
      .join("\n")}\n`,
    sources,
  };
}

/** The link target of the nth mention of a source, so its reference can point back to it. */
export function mentionId(/** @type {number} */ number, /** @type {number} */ nth) {
  return nth === 1 ? `cite-${number}` : `cite-${number}-${nth}`;
}
