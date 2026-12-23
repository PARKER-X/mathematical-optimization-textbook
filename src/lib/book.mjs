import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { PARTS } from "../data/book-order.mjs";
import { browserRun } from "./browser-runs.mjs";
import { citeSources } from "./citations.mjs";
import { listings as files, readListing } from "./listings.mjs";
import { chapterNumber, formatRef, refText, resolvePlace } from "./numbering.mjs";

/**
 * Loads every chapter, numbers its blocks and resolves its references.
 * The site, the search index and the PDF all read the book through here.
 *
 * Any problem throws, with the file and line, so a broken reference stops the build.
 */

const CONTENT_DIR = path.join(process.cwd(), "content");

/** Components that get a number, with the prefix of their anchor. */
const BLOCKS = {
  EquationBlock: { kind: "equation", prefix: "eq" },
  Definition: { kind: "definition", prefix: "def" },
  Theorem: { kind: "theorem", prefix: "thm" },
  WorkedExample: { kind: "example", prefix: "ex" },
  MermaidDiagram: { kind: "figure", prefix: "fig" },
  Exercise: { kind: "exercise", prefix: "exercise" },
};
const BLOCK_TAG = new RegExp(`<(${Object.keys(BLOCKS).join("|")})(?=[\\s>])`, "g");
const REF_TAG = /<Ref\b([^>]*)>/g;
const REF_TOKEN = /\[\[(?=#[a-z]|part:|[A-Z]{2,6}-)([^[\]|]+)(?:\|([a-z]+))?\]\]/g;

const TYPED_NUMBERS = [
  /\b(?:chapters?|chs?\.)\s*\d+/gi,
  /\b(?:eqs?\.|exs?\.|equations?|worked examples?|theorems?|definitions?|figures?|exercises?)[\s~]*\(?\d+\.\d+/gi,
  /\b(?:[Pp]arts?|PARTS?)\s+[IVX]+\b/g,
  /\bch\d{2}_\w+/g,
];

/**
 * Finds chapter, part, equation or figure numbers that were typed by hand.
 *
 * @param {string} text
 * @returns {{ line: number, match: string }[]}
 */
export function findTypedNumbers(text) {
  return TYPED_NUMBERS.flatMap((pattern) =>
    [...text.matchAll(pattern)].map((m) => ({ line: lineAt(text, m.index), match: m[0] }))
  );
}

/** @param {string} text @param {number} offset */
function lineAt(text, offset) {
  return text.slice(0, offset).split("\n").length;
}

/**
 * The attributes of an opening tag, with `{...}` values blanked out so that code
 * and diagrams inside them are never mistaken for attributes.
 *
 * @param {string} text
 * @param {number} start index just after the component name
 */
function readAttributes(text, start) {
  let depth = 0;
  let quote = "";
  let out = "";
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    const inBraces = depth > 0;
    if (quote) {
      if (c === quote && !(inBraces && text[i - 1] === "\\")) quote = "";
    } else if (c === '"' || (inBraces && (c === "'" || c === "`"))) {
      quote = c;
    } else if (c === "{") {
      depth++;
    } else if (c === "}") {
      depth--;
    } else if (c === ">" && !inBraces) {
      return out;
    }
    out += inBraces || depth > 0 ? " " : c;
  }
  return null;
}

/**
 * @param {string} text
 * @param {number} chapter
 * @param {(offset: number, message: string) => void} report
 */
function numberBlocks(text, chapter, report) {
  /** @type {Record<string, number>} */
  const counts = {};
  /** @type {Map<string, import("./numbering.mjs").Place>} */
  const labels = new Map();
  let out = "";
  let done = 0;

  for (const m of text.matchAll(BLOCK_TAG)) {
    const { kind, prefix } = BLOCKS[/** @type {keyof typeof BLOCKS} */ (m[1])];
    const start = m.index + m[0].length;
    const attributes = readAttributes(text, start);
    if (attributes === null) {
      report(m.index, `<${m[1]}> is never closed`);
      continue;
    }
    if (/\s(?:number|id)=/.test(attributes)) {
      report(m.index, `<${m[1]}> has a typed number or id; give it a label instead`);
    }

    const order = (counts[kind] = (counts[kind] ?? 0) + 1);
    const number = `${chapter}.${order}`;
    const label = /\slabel="([^"]*)"/.exec(attributes)?.[1];
    out += `${text.slice(done, start)} number="${number}"`;
    done = start;

    if (label !== undefined) {
      if (!/^[a-z][a-z0-9-]*$/.test(label)) report(m.index, `"${label}" is not a valid label`);
      if (labels.has(label)) report(m.index, `the label "${label}" is used twice in this chapter`);
      labels.set(label, { kind, number, order, href: `#${prefix}-${label}` });
      out += ` id="${prefix}-${label}"`;
    }
    if (kind === "figure") {
      const caption = /\scaption="/.exec(attributes);
      if (!caption) {
        report(m.index, "a figure needs a caption");
      } else {
        const at = start + caption.index + caption[0].length;
        out += `${text.slice(done, at)}Figure ${number}: `;
        done = at;
      }
    }
  }
  return { text: out + text.slice(done), labels };
}

/**
 * Puts the code and saved output of each listing into its tag. They go in as one-line
 * strings, so that line numbers stay the same. Brackets and braces are escaped, so that
 * they are never mistaken for tags.
 *
 * @param {string} text
 * @param {string} slug
 * @param {Map<string, string>} listings the attributes of those already read
 * @param {(offset: number, message: string) => void} report
 */
function insertListings(text, slug, listings, report) {
  const quote = (/** @type {string} */ value) =>
    JSON.stringify(value).replace(/[<>{}]/g, (c) => `\\u00${c.charCodeAt(0).toString(16)}`);
  return text.replace(/<(?:PythonCode|AnnotatedCodeExplorer)(?=\s)/g, (tag, offset) => {
    const file = /\sfile="([^"]+)"/.exec(readAttributes(text, offset + tag.length) ?? "")?.[1];
    try {
      if (!file) throw new Error(`${tag}> needs a file="..." from code/${slug}/`);
      let attributes = listings.get(file);
      if (attributes === undefined) {
        const { code, output } = readListing(slug, file);
        const values = { code, output, ...inBrowser(`${slug}/${file}`, output) };
        attributes = Object.entries(values).map(([name, value]) => ` ${name}={${quote(value)}}`).join("");
        listings.set(file, attributes);
      }
      return tag + attributes;
    } catch (error) {
      report(offset, /** @type {Error} */ (error).message);
      return tag;
    }
  });
}

/**
 * What a page needs to run a listing in the browser, or what the listing needs that the browser's Python comes without.
 *
 * @param {string} file
 * @param {string} output
 * @returns {{ run?: string, needs?: string }}
 */
function inBrowser(file, output) {
  // Code that is not run at all says so itself, and a file that prints nothing has nothing to show
  if (!output) return {};
  const record = browserRun(file);
  if (!record) throw new Error(`code/${file} has not been tried in the browser's Python since it or that changed; run "npm run code"`);
  if (record.needs) return { run: JSON.stringify({ beside: files.beside(file), packages: record.needs }) };
  return record.cannot ? { needs: record.cannot } : {};
}

/** Every chapter file as written, with the line number its body starts after. */
export function readChapters() {
  return fs
    .readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((dir) =>
      fs
        .readdirSync(path.join(CONTENT_DIR, dir.name))
        .filter((file) => /\.mdx?$/.test(file))
        .map((file) => {
          const raw = fs.readFileSync(path.join(CONTENT_DIR, dir.name, file), "utf-8");
          const { data, content } = matter(raw);
          const bodyLine = lineAt(raw, raw.lastIndexOf(content)) - 1;
          return { file: `content/${dir.name}/${file}`, raw, data, content, bodyLine };
        })
    );
}

function buildBook() {
  /** @type {Set<string>} */
  const problems = new Set();
  /** @type {Map<string, ReturnType<typeof readChapters>[number]>} */
  const files = new Map();
  /** @type {Map<string, string>} */
  const slugs = new Map();

  for (const source of readChapters()) {
    const { id, slug } = source.data;
    if (!id || !slug || !source.data.title) {
      problems.add(`${source.file}: frontmatter needs an id, a slug and a title`);
      continue;
    }
    if (files.has(id)) problems.add(`${source.file}: the ID ${id} is also used by ${files.get(id)?.file}`);
    if (slugs.has(slug)) problems.add(`${source.file}: the slug ${slug} is also used by ${slugs.get(slug)}`);
    files.set(id, source);
    slugs.set(slug, source.file);
    for (const { line, match } of findTypedNumbers(source.raw)) {
      problems.add(`${source.file}:${line}: "${match}" is a typed number; use a reference`);
    }
  }

  const order = PARTS.flatMap((part) => part.chapters);
  for (const id of files.keys()) {
    if (!order.includes(id)) problems.add(`${files.get(id)?.file}: ${id} is missing from book-order.mjs`);
  }
  order.forEach((id, i) => {
    if (!files.has(id)) problems.add(`book-order.mjs: no chapter file has the ID ${id}`);
    if (order.indexOf(id) !== i) problems.add(`book-order.mjs: ${id} is listed twice`);
  });

  const numbered = PARTS.flatMap((part) =>
    part.chapters.flatMap((id) => {
      const source = files.get(id);
      if (!source) return [];
      const report = (/** @type {number} */ offset, /** @type {string} */ message) =>
        problems.add(`${source.file}:${source.bodyLine + lineAt(source.content, offset)}: ${message}`);
      const { text, labels } = numberBlocks(source.content, chapterNumber(id), report);
      return [{ id, part, source, labels, cited: citeSources(text, report) }];
    })
  );
  const byId = new Map(numbered.map((chapter) => [chapter.id, chapter]));

  const chapters = numbered.map(({ id, part, source, labels, cited }) => {
    const { data, file, bodyLine } = source;

    /** @param {string} target @returns {import("./numbering.mjs").Place} */
    const resolve = (target) => {
      const [chapterId, label] = target.split("#");
      const other = chapterId ? byId.get(chapterId) : undefined;
      const href = other && other.id !== id ? `/chapters/${other.source.data.slug}` : "";
      if (label === undefined) {
        const place = resolvePlace(target);
        return place.kind === "chapter"
          ? { ...place, title: String(other?.source.data.title), href: href || undefined }
          : place;
      }
      if (chapterId) chapterNumber(chapterId);
      const place = (chapterId ? other?.labels : labels)?.get(label);
      if (!place) throw new Error(`no block is labelled "${label}" in ${chapterId || id}`);
      return { ...place, href: `${href}${place.href}` };
    };

    /**
     * @param {string} input
     * @param {number} firstLine
     * @param {(text: string, href?: string) => string} [link]
     */
    const resolveRefs = (input, firstLine, link) => {
      const attempt = (/** @type {number} */ line, /** @type {() => string} */ run) => {
        try {
          return run();
        } catch (error) {
          problems.add(`${file}:${firstLine + line}: ${/** @type {Error} */ (error).message}`);
          return "";
        }
      };
      return input
        .replace(REF_TAG, (tag, attributes, offset) =>
          attempt(lineAt(input, offset), () => {
            const to = /\sto="([^"]+)"/.exec(attributes)?.[1];
            if (!to || !attributes.endsWith("/")) throw new Error(`${tag} should look like <Ref to="LP-08" />`);
            return formatRef(to, /\sas="([^"]*)"/.exec(attributes)?.[1], resolve, link);
          })
        )
        .replace(REF_TOKEN, (_, to, as, offset) =>
          attempt(lineAt(input, offset), () => formatRef(to, as, resolve))
        );
    };

    const listings = new Map();
    const insert = (/** @type {string} */ input) =>
      insertListings(input, String(data.slug), listings, (offset, message) =>
        problems.add(`${file}:${bodyLine + lineAt(input, offset)}: ${message}`)
      );
    const plain = (/** @type {unknown} */ value) => resolveRefs(String(value), 0);
    const list = (/** @type {unknown} */ value) => (Array.isArray(value) ? value.map(plain) : []);

    return {
      id,
      title: String(data.title),
      slug: String(data.slug),
      part: part.key,
      partTitle: refText(`part:${part.key}`, "title"),
      partNumber: resolvePlace(`part:${part.key}`).order,
      chapterNumber: chapterNumber(id),
      description: plain(data.description ?? ""),
      learningObjectives: list(data.learningObjectives),
      prerequisites: list(data.prerequisites),
      readingTime: String(data.readingTime ?? "15 min"),
      /** MDX with references as links, for the site. */
      content: insert(resolveRefs(cited.site, bodyLine, (label, href) => (href ? `[${label}](${href})` : label))),
      /** The same MDX with references as plain text, for search and the PDF. */
      plainContent: insert(resolveRefs(cited.plain, bodyLine)),
      /** The keys of the sources it cites, in the order of its references. */
      sources: cited.sources,
    };
  });

  if (problems.size > 0) {
    throw new Error(`The book has ${problems.size} problem(s):\n  ${[...problems].join("\n  ")}`);
  }
  return chapters;
}

/** @type {ReturnType<typeof buildBook> | undefined} */
let cached;

/** Every chapter in book order. Reread on each call in development, so edits show up. */
export function loadBook() {
  if (process.env.NODE_ENV !== "production") return buildBook();
  return (cached ??= buildBook());
}
