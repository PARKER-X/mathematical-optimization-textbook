import { spawn } from "child_process";
import fs from "fs";
import net from "net";
import { formulaText, writeOutFormulas } from "../src/lib/formula-text.mjs";
import { extractHeadings } from "../src/lib/headings.mjs";
import { loadBook } from "../src/lib/book.mjs";
import { startChrome, until } from "./pdf/chrome.mjs";
import { EDITION, PDF, textOfBook } from "./pdf/edition.mjs";
import { joinPdfs, readPdf } from "./pdf/join.mjs";

/**
 * Makes the PDF of the whole book from the pages of the built site, so it shows what a reader of the site sees.
 * `npm run pdf` builds the site first. It needs an installed Chrome or Edge.
 *
 * Chapters are printed one at a time and joined afterwards. As one page, the book would need more memory than
 * most computers have.
 */

const TABS = 3;
const TITLE = "Mathematical Optimization";

/** In a page: React has taken over and the diagrams are drawn. */
const READY = `Object.keys(document.querySelector("article") ?? {}).some((key) => key.startsWith("__react")) &&
  !document.body.textContent.includes("Rendering diagram...")`;

/** In a page: the formulas, by the TeX they were typeset from. */
const FORMULAS = `[...document.querySelectorAll("article .katex")].map((formula) => formula.querySelector("annotation")?.textContent ?? "")`;

/** In a page: gives each formula a text for screen readers, and every place that a link may lead to a name. */
const prepare = (/** @type {string[]} */ texts) => `(async () => {
  const texts = ${JSON.stringify(texts)};
  document.querySelectorAll("article .katex").forEach((formula, i) => {
    formula.setAttribute("role", "img");
    formula.setAttribute("aria-label", texts[i]);
    formula.querySelector(".katex-html")?.removeAttribute("aria-hidden");
  });
  // Chrome names only the places that a link on the same page leads to
  const links = document.createElement("nav");
  links.style.display = "none";
  for (const { id } of document.querySelectorAll("article [id]:not(svg *)")) {
    links.append(Object.assign(document.createElement("a"), { href: "#" + id }));
  }
  document.body.append(links);
  document.head.append(Object.assign(document.createElement("style"), { id: "footer" }));
  await document.fonts.ready;
})()`;

/** In a page: prints a title and the page numbers below each page. */
const setFooter = (/** @type {string} */ title, /** @type {number} */ pagesBefore, number = "counter(page)") => `(() => {
  const root = getComputedStyle(document.documentElement);
  const style = "font: 8pt " + root.getPropertyValue("--font-inter") + "; color: #57534e;";
  document.getElementById("footer").textContent =
    "html { counter-reset: page ${pagesBefore} }" +
    "@page { @bottom-left { content: " + ${JSON.stringify(JSON.stringify(title))} + "; " + style + " }" +
    "@bottom-right { content: ${number}; " + style + " } }";
})()`;

/** In a page: the start of each formula or table that is wider than the paper. */
const TOO_WIDE = `(() => {
  const edge = document.querySelector("article").getBoundingClientRect().right + 1;
  return [...document.querySelectorAll("article :is(.katex-display, table)")]
    .filter((block) => block.scrollWidth > block.clientWidth + 1 || block.getBoundingClientRect().right > edge)
    .map((block) => block.textContent.replace(/\\s+/g, " ").slice(0, 60));
})()`;

/** Between the margins that src/app/globals.css gives an A4 page */
const PAPER_WIDTH = Math.floor(((210 - 2 * 18) / 25.4) * 96);

const escape = (/** @type {string} */ text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** The title page and the contents. @param {ReturnType<typeof loadBook>} book @param {number[]} firstPages */
function frontPages(book, firstPages) {
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const rows = book.map(({ slug, chapterNumber, title, partNumber, partTitle }, i) => {
    const part = book[i - 1]?.partNumber === partNumber ? "" : `<h2>${escape(partTitle)}</h2>`;
    return `${part}<a class="row" href="/chapters/${slug}"><span>${chapterNumber}</span><span>${escape(title)}</span><i></i><span>${firstPages[i]}</span></a>`;
  });
  return `
    <style>
      body { font-family: var(--font-inter); }
      .cover { height: 250mm; display: flex; flex-direction: column; justify-content: center; break-after: page; }
      .cover h1 { font: 800 44pt/1.05 var(--font-fraunces); letter-spacing: -0.02em; }
      .cover p { max-width: 125mm; margin-top: 7mm; font-size: 13pt; line-height: 1.5; }
      .cover p.small { margin-top: 28mm; font-size: 9pt; color: #57534e; }
      h2.contents { font: 800 24pt var(--font-fraunces); margin: 0 0 4mm; }
      h2 { font: 700 11pt var(--font-fraunces); margin: 5mm 0 1.5mm; break-after: avoid; }
      .row { display: flex; gap: 3mm; align-items: baseline; font-size: 9.5pt; line-height: 1.75; break-inside: avoid; }
      .row span:first-child { width: 6mm; text-align: right; color: #57534e; }
      .row i { flex: 1; border-bottom: 1px dotted #a8a29e; }
    </style>
    <main>
      <div class="cover">
        <h1>${TITLE}</h1>
        <p>First principles of linear, integer, mixed-integer and nonlinear programming, from mathematical foundations to optimization products.</p>
        <p class="small">${book.length} chapters. Edition of ${date}.<br>Printed from the interactive edition${
          site ? ` at <a href="${escape(site)}">${escape(site.replace(/^https?:\/\//, ""))}</a>` : ""
        }, where you can change the figures, solve your own models and run the code.</p>
      </div>
      <h2 class="contents">Contents</h2>
      ${rows.join("\n")}
    </main>`;
}

/** @type {() => Promise<number>} */
const freePort = () =>
  new Promise((resolve) => {
    const server = net.createServer().listen(0, () => {
      const { port } = /** @type {net.AddressInfo} */ (server.address());
      server.close(() => resolve(port));
    });
  });

const started = Date.now();
const book = loadBook();
const origin = `http://localhost:${await freePort()}`;
const site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", new URL(origin).port], { stdio: "ignore" });
process.once("exit", () => site.kill());
await until("the built site to start", async () => (await fetch(origin)).ok);
const chrome = await startChrome();

/** Page counts, in book order. Printing a chapter with its page numbers waits for those before it. */
const counts = book.map(() => {
  /** @type {(count: number) => void} */
  let set = () => {};
  const known = new Promise((resolve) => (set = resolve));
  return { known: /** @type {Promise<number>} */ (known), set };
});
const pagesBefore = async (/** @type {number} */ index) => (await Promise.all(counts.slice(0, index).map(({ known }) => known))).reduce((sum, count) => sum + count, 0);

/** @type {Buffer[]} */
const files = [];
/** @type {string[]} */
const tooWide = [];
let nextChapter = 0;
await Promise.all(
  Array.from({ length: TABS }, async () => {
    const tab = await chrome.openTab();
    await tab.showAsPaper(PAPER_WIDTH);
    while (nextChapter < book.length) {
      const index = nextChapter++;
      const { slug, chapterNumber, title } = book[index];
      await tab.open(`${origin}/chapters/${slug}`, READY);
      await tab.run(prepare((await tab.run(FORMULAS)).map(formulaText)));
      tooWide.push(...(await tab.run(TOO_WIDE)).map((/** @type {string} */ text) => `Chapter ${chapterNumber}: ${text}`));
      counts[index].set(readPdf(await tab.print({ tagged: false })).pages.length);
      await tab.run(setFooter(`Chapter ${chapterNumber}. ${title}`, await pagesBefore(index)));
      files[index] = await tab.print();
      if (index % 10 === 9) console.log(`Printed ${index + 1} of ${book.length} chapters`);
    }
  })
);

const tab = await chrome.openTab();
await tab.open(`${origin}/chapters/${book[0].slug}`, READY);
const firstPages = await Promise.all(book.map(async (_, index) => (await pagesBefore(index)) + 1));
await tab.run(`document.body.innerHTML = ${JSON.stringify(frontPages(book, firstPages))}`);
await tab.run(prepare([]));
await tab.run(setFooter(TITLE, 0, "counter(page, lower-roman)"));
await tab.run(`document.getElementById("footer").textContent += "@page :first { @bottom-left { content: none } @bottom-right { content: none } }"`);
const front = await tab.print();
await chrome.close();
site.kill();
if (tooWide.length > 0) {
  throw new Error(`Too wide for the paper, so give these several lines, or a table fewer columns:\n  ${tooWide.join("\n  ")}`);
}

/** @type {import("./pdf/join.mjs").Bookmark[]} */
const bookmarks = [];
for (const { slug, chapterNumber, title, partTitle, plainContent } of book) {
  if (bookmarks[bookmarks.length - 1]?.title !== partTitle) bookmarks.push({ title: partTitle, target: slug, children: [] });
  /** @type {import("./pdf/join.mjs").Bookmark[]} */
  const sections = [];
  for (const { id, level, text } of extractHeadings(plainContent)) {
    const above = level === 3 && sections.length > 0 ? /** @type {typeof sections} */ (sections[sections.length - 1].children) : sections;
    above.push({ title: writeOutFormulas(text), target: `${slug}#${id}`, children: [] });
  }
  bookmarks[bookmarks.length - 1].children?.push({ title: `${chapterNumber}. ${title}`, target: slug, children: sections });
}

const pdf = joinPdfs({
  title: TITLE,
  parts: [{ name: "front", file: front, numbering: "roman" }, ...book.map(({ slug }, i) => ({ name: slug, file: files[i] }))],
  bookmarks,
  resolveLink: (address) => {
    if (!address.startsWith(origin)) return undefined;
    // A link to another page of the site, such as its start page, has no place in the book
    return /^\/chapters\/(.+)$/.exec(address.slice(origin.length))?.[1] ?? null;
  },
});
fs.writeFileSync(PDF, pdf);

const pages = readPdf(front).pages.length + (await pagesBefore(book.length));
const megabytes = Math.round(pdf.length / 1e6);
fs.writeFileSync(EDITION, `${JSON.stringify({ date: new Date().toISOString().slice(0, 10), pages, megabytes, text: textOfBook() }, null, 2)}\n`);
console.log(`Made ${PDF}: ${pages} pages, ${megabytes} MB, in ${Math.round((Date.now() - started) / 1000)} seconds`);
