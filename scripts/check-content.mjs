import fs from "fs";
import path from "path";
import DOMPurify from "dompurify";
import katex from "katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { SOURCES } from "../src/data/bibliography.mjs";
import { describeSource } from "../src/lib/citations.mjs";
import { findTypedNumbers, loadBook, readChapters } from "../src/lib/book.mjs";
import { extractHeadings, remarkHeadingIds } from "../src/lib/headings.mjs";
import { listings, projectOf } from "../src/lib/listings.mjs";
import { savedCheck, verification } from "../src/lib/verification.mjs";

/**
 * Checks every chapter before a build and stops it on any mistake a reader would see.
 *
 *   npm run check-content     everything that works offline; runs in every build
 *   npm run check-links       the same, and also opens every external link and every source
 */

/** Not allowed in a chapter once it is rebuilt. */
const QUIZZES = ["QuickCheck", "NumericCheck"];
/** Allowed only in the chapters below. */
const EXERCISES = ["Exercise", "ExpandableSolution"];

/**
 * Chapters where readers have to do something with their own hands before they can do it: a calculation, a proof, a
 * formulation or a program. History, surveys, product chapters and case studies have no exercises.
 * case-studies-prompt.md gives the reason for each chapter.
 */
const WITH_EXERCISES = new Set([
  "START-02", "FND-01", "FND-02", "FND-04", "FND-05", "FND-06",
  "LP-01", "LP-03", "LP-04", "LP-06", "LP-08", "LP-09",
  "IP-02", "IP-03", "IP-05", "IP-06", "IP-07", "IP-08",
  "NLP-02", "NLP-03", "NLP-05", "NLP-07", "NLP-11", "NLP-09",
  "NET-01", "APP-01", "APP-04", "UNC-02", "BIG-01", "DYN-01", "STO-01", "GAM-04", "BIG-06",
  "SOL-02", "SOL-03", "SOL-04",
  "PROD-14",
]);

/**
 * Chapters written before the rebuild. Those that have exercises may keep their quizzes until then, and code may
 * still stand in the text. Take an ID out when its chapter is rebuilt. Never add one.
 * PROD-14 is the exception: the owner wanted the first version of PROD-03 back as it was, quizzes and exercises included.
 */
const NOT_REBUILT = new Set([
  "START-01", "START-02", "FND-01", "FND-02", "FND-04", "FND-05", "FND-06",
  "LP-01", "LP-03", "LP-04", "LP-06", "LP-08", "LP-09", "LP-10",
  "IP-01", "IP-02", "IP-03", "IP-05", "IP-06", "IP-07", "IP-08",
  "NLP-01", "NLP-02", "NLP-03", "NLP-05", "NLP-07", "NLP-11", "NLP-09", "BIG-09",
  "NET-01", "APP-01", "APP-04", "UNC-02", "BIG-01", "DYN-01", "STO-01", "GAM-04", "BIG-06",
  "SOL-01", "SOL-02", "SOL-03", "SOL-04", "SOL-08",
  "PROD-05", "PROD-14",
]);

/** What each frontmatter field must look like. No other field is allowed. */
const isText = (value) => typeof value === "string" && value.trim() !== "";
const isList = (value) => Array.isArray(value) && value.length > 0 && value.every(isText);
const FRONTMATTER = {
  id: [(value) => /^[A-Z]{2,5}-\d{2}$/.test(value), "an ID such as LP-05"],
  title: [isText, "text"],
  slug: [(value) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value), "lowercase words joined by hyphens"],
  description: [isText, "text"],
  learningObjectives: [isList, "a list of text"],
  prerequisites: [isList, "a list of text"],
};

/** Attributes that hold code or TeX. Every other attribute is shown to readers as it is. */
const SOURCE_ATTRIBUTES = new Set(["tex", "code", "output", "run", "chart"]);

/** A formula that was typed as ordinary text, such as x_B = B^(-1) b */
const PLAIN_FORMULA = /[=^<>≤≥≠≈∈∑√×]|\b[A-Za-z](?:_\w|\*)/;

/** Facts a reader may want to look up: the year of something, and the licence of a program. */
const NEEDS_SOURCE = /\b(?:1[89]\d\d|20[0-4]\d)s?\b(?![,.]?\d)|\b(?:MIT|BSD|EPL|GPL|Apache)\b/;

/** Languages that belong in a file in code/, not in a ``` block. */
const CODE_LANGUAGES = /^(?:python|py|typescript|ts|javascript|js|sql)$/;

const parser = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkMdx)
  .use(remarkHeadingIds);

const FENCE_ADVICE = "put each $$ of a multi-line formula on a line of its own";

const problems = [];
const externalLinks = new Map();

/** The text of an attribute written as "..." or {`...`}. */
function attributeText(attribute) {
  if (typeof attribute?.value === "string") return attribute.value;
  const expression = attribute?.value?.data?.estree?.body[0]?.expression;
  if (expression?.type !== "TemplateLiteral" || expression.expressions.length > 0) return undefined;
  return expression.quasis[0].value.cooked;
}

function formulaProblem(tex, displayMode) {
  try {
    katex.renderToString(tex, { displayMode, throwOnError: true, strict: "ignore" });
  } catch (error) {
    return `broken formula: ${error.message.replace(/^KaTeX parse error: /, "")}`;
  }
  const withoutText = tex
    .replace(/\\(?:text\w*|operatorname|mathrm|begin|end)\s*\{[^}]*\}/g, " ")
    .replace(/\\[a-zA-Z]+/g, " ");
  const words = /[a-z]{3,}\s+[a-z]{3,}/i.exec(withoutText);
  return words && `"${words[0]}" is typeset as a formula; write a dollar amount as \\$40 or 40 USD`;
}

/** Line guides point at lines of a file, so they can end up past its end when it changes. */
function checkGuides(node, report) {
  const attribute = (name) => node.attributes.find((a) => a.name === name)?.value?.data?.estree?.body[0]?.expression;
  const lineCount = attribute("code")?.value.split("\n").length;
  for (const guide of attribute("guides")?.elements ?? []) {
    const { lines, startLine, endLine } = Object.fromEntries(guide.properties.map((p) => [p.key.name, p.value.value]));
    if (!(startLine >= 1 && startLine <= endLine && endLine <= lineCount)) {
      report(`the guide for ${lines} points outside the file, which has ${lineCount} lines`);
    } else if (lines !== `L${startLine}-L${endLine}` && lines !== `L${startLine}`) {
      report(`the guide says ${lines} but highlights lines ${startLine} to ${endLine}`);
    }
  }
}

/** The words of a block as readers see them, without formulas and the blocks inside it. */
function wordsOf(block) {
  if (block.type === "text" || block.type === "inlineCode") return block.value;
  if (/[mM]ath|^mdxJsxFlow/.test(block.type)) return " ";
  return (block.children ?? []).map(wordsOf).join(block.type === "tableRow" ? " " : "");
}

/** A paragraph or table row that states such a fact also says where it comes from. A list item may cite it in its sub-list. */
function checkClaims(block, parent, report) {
  const fact = NEEDS_SOURCE.exec(wordsOf(block));
  if (!fact) return;
  let cited = false;
  visit(parent.type === "listItem" ? parent : block, (node) => {
    cited ||= node.name === "Cite";
  });
  if (!cited) report(`"${fact[0]}" needs a source: add it to src/data/bibliography.mjs and cite it here with <Cite source="..." />`);
}

/** A derivation is a list of steps, and every formula in it is typeset. */
function checkDerivation(derivation, report) {
  const isStep = (node) => node.name === "Step";
  const others = derivation.children.filter((node) => !isStep(node));
  for (const node of others) report(node, "a <Derivation> holds only <Step> blocks; put this inside a step or outside");
  if (derivation.children.length - others.length < 2) report(derivation, "a <Derivation> needs at least two steps");

  visit(derivation, (node) => {
    const shown = ["text", "inlineCode"].includes(node.type) ? [node.value] : (node.attributes ?? []).map(attributeText);
    if (node === derivation || isStep(node)) {
      const titled = node.attributes.length === 1 && node.attributes[0].name === "title" && shown[0]?.trim();
      if (!titled) report(node, `<${node.name}> takes a title="..." and nothing else`);
    }
    for (const text of shown) {
      const formula = PLAIN_FORMULA.exec(text ?? "");
      if (formula) report(node, `"${formula[0]}" in a derivation is plain text; typeset the formula with $, or use words in a title`);
    }
  });
}

function checkFrontmatter(data, report) {
  for (const [field, [isValid, expected]] of Object.entries(FRONTMATTER)) {
    if (!isValid(data[field])) report(1, `frontmatter "${field}" must be ${expected}`);
  }
  for (const field of Object.keys(data)) {
    if (!(field in FRONTMATTER)) report(1, `frontmatter has an unknown field "${field}"`);
  }
}

function checkChapter(chapter, source, targets, diagrams, shownFiles) {
  const { content, id } = chapter;
  const report = (line, message) => problems.push(`${source.file}:${line}: ${message}`);
  checkFrontmatter(source.data, report);

  let tree;
  try {
    tree = parser.runSync(parser.parse(content), content);
  } catch (error) {
    report(source.bodyLine + (error.line ?? 1), `this page cannot be read: ${error.reason ?? error.message}`);
    // A formula that never closes swallows the text after it, so the error above can point far below the cause.
    const open = /^[ \t]*\$\$(?!\s*$)(?!.*\$\$)/m.exec(content);
    if (open) report(source.bodyLine + content.slice(0, open.index).split("\n").length, FENCE_ADVICE);
    return null;
  }

  const anchors = new Set();
  const pageHeadings = [];
  let quizCount = 0;
  /** Old exercises are written anew with their chapter, so nobody has to find sources for them. */
  const insideOldPractice = new Set();

  visit(tree, (node, _, parent) => {
    if (insideOldPractice.has(parent) || (NOT_REBUILT.has(id) && [...QUIZZES, ...EXERCISES].includes(node.name))) insideOldPractice.add(node);
    const line = source.bodyLine + (node.position?.start.line ?? 1);
    const raw = () => content.slice(node.position.start.offset, node.position.end.offset);
    const addAnchor = (anchor) => {
      if (anchors.has(anchor)) report(line, `two places on this page share the link target #${anchor}`);
      anchors.add(anchor);
    };

    if ((node.type === "paragraph" || node.type === "tableRow") && !insideOldPractice.has(node)) {
      checkClaims(node, parent, (message) => report(line, message));
    }

    if (node.type === "math" || node.type === "inlineMath") {
      if (node.meta || node.value.includes("$$")) {
        report(line, FENCE_ADVICE);
      } else {
        const problem = formulaProblem(node.value, node.type === "math");
        if (problem) report(line, problem);
      }
    } else if (node.type === "text") {
      if (/(?<!\\)\$/.test(raw())) report(line, "a $ that is not part of a formula; write \\$ for dollars");
      const command = /\\[a-zA-Z]{2,}/.exec(node.value);
      if (command) report(line, `${command[0]} is outside a formula`);
    } else if (node.type === "inlineCode") {
      const formula = /\\[a-zA-Z]{2,}|^\$.*\D\$$/.exec(node.value);
      if (formula) report(line, `"${node.value}" is shown as code; put the formula between $ signs without the backticks`);
    } else if (node.type === "code") {
      if (!NOT_REBUILT.has(id) && CODE_LANGUAGES.test(node.lang ?? "")) {
        report(line, `put this code in a file in code/${chapter.slug}/ and show it with <PythonCode file="..." />`);
      }
    } else if (node.type === "table") {
      for (const row of node.children) {
        if (row.children.length !== node.children[0].children.length) {
          report(
            source.bodyLine + row.position.start.line,
            `this table row has ${row.children.length} cells, not ${node.children[0].children.length}; inside a formula write \\lvert x \\rvert for |x|`
          );
        }
      }
    } else if (node.type === "heading") {
      if (node.depth === 1) report(line, "the title is the only level 1 heading; start with ##");
      const anchor = node.data?.hProperties?.id;
      if (anchor !== undefined) {
        addAnchor(anchor);
        pageHeadings.push(anchor);
      }
      if (!WITH_EXERCISES.has(id) && /^#+\s+exercises?\s*$/i.test(raw())) report(line, `${id} has no exercises, see WITH_EXERCISES in scripts/check-content.mjs`);
    } else if (node.type === "link" || node.type === "image") {
      targets.push({ url: node.url, slug: chapter.slug, report: (message) => report(line, message) });
    } else if (node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") {
      if (node.name === "Cite" && parent?.type === "heading") report(line, "cite the source in the text below, not in a heading");
      if (QUIZZES.includes(node.name)) {
        quizCount++;
        if (!NOT_REBUILT.has(id) || !WITH_EXERCISES.has(id)) report(line, `<${node.name}> is a quiz, and those are not allowed in this chapter`);
      }
      if (EXERCISES.includes(node.name) && !WITH_EXERCISES.has(id)) report(line, `${id} has no exercises, see WITH_EXERCISES in scripts/check-content.mjs`);
      if (node.name === "Derivation") {
        checkDerivation(node, (part, message) => report(source.bodyLine + part.position.start.line, message));
      }
      if (node.name === "Step" && parent?.name !== "Derivation") report(line, "a <Step> belongs directly inside a <Derivation>");
      if (node.name === "AnnotatedCodeExplorer") checkGuides(node, (message) => report(line, message));
      for (const attribute of node.attributes) {
        const text = attributeText(attribute);
        if (attribute.name === "file") shownFiles.add(`${chapter.slug}/${text}`);
        if (attribute.name === "id" && text) addAnchor(text);
        if (attribute.name === "tex") {
          const problem = text === undefined ? "tex must be plain text" : formulaProblem(text, true);
          if (problem) report(line, problem);
        }
        if (attribute.name === "chart") diagrams.push({ text, report: (message) => report(line, message) });
        if (SOURCE_ATTRIBUTES.has(attribute.name)) continue;
        const shown = text ?? attribute.value?.value ?? "";
        const tex = /\\[a-zA-Z]{3,}|[_^]\{[^}]*\}/.exec(shown);
        if (tex) report(line, `<${node.name}> shows ${tex[0]} to readers as plain text`);
        if (shown.includes("<Cite")) report(line, `<${node.name}> shows <Cite> to readers as plain text; cite the source in the text`);
      }
    }
  });

  const sidebar = extractHeadings(chapter.plainContent).map((heading) => heading.id);
  if (sidebar.join() !== pageHeadings.join()) {
    const odd = sidebar.find((anchor, i) => anchor !== pageHeadings[i]) ?? pageHeadings[sidebar.length];
    report(1, `the sidebar and the page disagree about the heading #${odd}`);
  }
  return { anchors, quizCount };
}

/** Links may only point to pages, places and files that exist. */
function checkLinks(targets, anchorsBySlug) {
  for (const { url, slug, report } of targets) {
    if (/^https?:/.test(url)) {
      if (!URL.canParse(url)) report(`${url} is not a valid address`);
      else externalLinks.set(url, report);
      continue;
    }
    const [page, anchor] = url.split("#");
    if (page && !page.startsWith("/chapters/")) {
      if (!page.startsWith("/") || !fs.existsSync(path.join("public", page))) report(`${url} does not exist`);
      continue;
    }
    const anchors = anchorsBySlug.get(page ? page.slice("/chapters/".length) : slug);
    if (!anchors) report(`${url} does not exist`);
    else if (anchor && !anchors.has(anchor)) report(`nothing on that page has the link target #${anchor}`);
  }
}

/** Every source can be found again, is listed once and is cited somewhere. */
function checkSources(cited) {
  const seenBefore = new Map();
  for (const [key, source] of Object.entries(SOURCES)) {
    const report = (message) => problems.push(`src/data/bibliography.mjs: ${key} ${message}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key)) report("should be lowercase words joined by hyphens");
    if (!isText(source.by) || !isText(source.title)) report("needs by and title");
    if (isText(source.doi) === isText(source.url)) report("needs a doi or a url, not both");
    if (source.doi && !/^10\.\d{4,}\/\S+$/.test(source.doi)) report(`has a doi that should look like 10.1287/opre.9.3.383`);
    if (source.url && !URL.canParse(source.url)) report("has a url that is not a valid address");
    if (!["record", "abstract", "text", "page"].includes(source.read)) report("must say in read what was read of it");
    if ((source.read === "page") !== /^\d{4}-\d\d-\d\d$/.test(source.seen ?? "")) report("needs the day in seen if it is a web page, and only then");
    if (!cited.has(key)) report("is not cited in any chapter");

    const address = source.doi?.toLowerCase() ?? source.url;
    if (seenBefore.has(address)) report(`is the same source as ${seenBefore.get(address)}`);
    seenBefore.set(address, key);
  }
}

/** Every file in code/ and verify/ has a use, directly or through a file that does, and has no typed numbers. */
function checkPythonFiles(folder, { list, read, localImports }, usedFiles, unused) {
  const used = new Set(usedFiles);
  for (const file of used) for (const other of localImports(file)) used.add(other);
  for (const file of list()) {
    if (!used.has(file.replace(/\.out$/, ""))) problems.push(`${folder}/${file}:1: ${unused}`);
    for (const { line, match } of findTypedNumbers(read(file))) {
      problems.push(`${folder}/${file}:${line}: "${match}" is a typed number; describe the example in words`);
    }
  }
}

/** The numbers in a rebuilt chapter were checked after its last change. An old chapter may have a script too. */
function checkNumbers(sources) {
  const files = verification.list();
  const scripts = [];
  for (const { file, data, raw } of sources) {
    const script = `${data.slug}.py`;
    if (files.includes(script)) {
      scripts.push(script);
      if (savedCheck(data.slug, raw) === null) {
        problems.push(`${file}:1: its numbers have not been checked since it or verify/${script} changed; run "npm run verify"`);
      }
    } else if (!NOT_REBUILT.has(data.id)) {
      problems.push(`${file}:1: a rebuilt chapter needs verify/${script}, which checks every number in it`);
    }
  }
  checkPythonFiles("verify", verification, scripts, "no chapter has this slug and no script uses it");
}

/** Mermaid shows no error on the page, so a broken diagram would never finish loading. */
async function checkDiagrams(diagrams) {
  // Mermaid cleans labels with DOMPurify, which needs a browser. Parsing does not need it.
  Object.assign(DOMPurify, { addHook() {}, sanitize: (html) => html });
  const { default: mermaid } = await import("mermaid");
  for (const { text, report } of diagrams) {
    try {
      await mermaid.parse(text.trim());
    } catch (error) {
      report(`broken diagram: ${error.message.split("\n").slice(0, 2).join(" ")}`);
    }
  }
}

/** The interface names chapters too: numbers come from refText(), and slugs must exist. */
function checkInterface(anchorsBySlug) {
  for (const name of fs.readdirSync("src", { recursive: true })) {
    if (!/\.tsx?$/.test(name)) continue;
    const file = `src/${name.replaceAll("\\", "/")}`;
    const text = fs.readFileSync(file, "utf-8");
    for (const { line, match } of findTypedNumbers(text)) {
      problems.push(`${file}:${line}: "${match}" is a typed number; use refText()`);
    }
    for (const match of text.matchAll(/(?:\bslug: "|\/chapters\/)([a-z0-9-]+)/g)) {
      const line = text.slice(0, match.index).split("\n").length;
      if (!anchorsBySlug.has(match[1])) problems.push(`${file}:${line}: no chapter has the slug "${match[1]}"`);
    }
  }
}

async function checkExternalLinks() {
  for (const [key, { doi }] of Object.entries(SOURCES)) {
    // Publishers turn scripts away, so ask the DOI registry whether the paper is registered.
    const url = doi ? `https://doi.org/api/handles/${encodeURIComponent(doi)}` : describeSource(key).href;
    externalLinks.set(url, (message) => problems.push(`src/data/bibliography.mjs: ${key}: ${message}`));
  }
  const waiting = [...externalLinks];
  async function openLinks() {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      const [url, report] = next;
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
        if (!response.ok) report(`${url} answers with status ${response.status}`);
      } catch (error) {
        report(`${url} cannot be opened: ${error.cause?.code ?? error.message}`);
      }
    }
  }
  const count = waiting.length;
  await Promise.all(Array.from({ length: 12 }, openLinks));
  console.log(`Opened ${count} external links and sources`);
}

try {
  const sources = new Map(readChapters().map((source) => [source.data.id, source]));
  const book = loadBook();
  const targets = [];
  const diagrams = [];
  const shownFiles = new Set();
  const checked = book.map((chapter) =>
    checkChapter(chapter, sources.get(chapter.id), targets, diagrams, shownFiles)
  );
  const anchorsBySlug = new Map(book.map(({ slug }, i) => [slug, checked[i]?.anchors]));

  // A page that cannot be read has no known links or listings, so these wait until every page can.
  if (!checked.includes(null)) {
    checkLinks(targets, anchorsBySlug);
    // A page that shows files of a project lists all of them with <FileTree>, which notices a file it does not name
    const shownProjects = new Set([...shownFiles].map(projectOf));
    const inShownProject = listings.list().filter((file) => shownProjects.has(projectOf(file) ?? projectOf(`${file.replace(/\.out$/, "")}/x`) ?? "none"));
    checkPythonFiles("code", listings, [...shownFiles, ...inShownProject.map((file) => file.replace(/\.out$/, ""))], "no page shows this file");
  }
  checkNumbers(sources.values());
  checkSources(new Set(book.flatMap(({ sources }) => sources)));
  checkInterface(anchorsBySlug);
  await checkDiagrams(diagrams);
  if (process.argv.includes("--external")) await checkExternalLinks();

  if (problems.length > 0) throw new Error(`Found ${problems.length} problem(s):\n  ${problems.join("\n  ")}`);
  const left = checked.reduce((sum, { quizCount }) => sum + quizCount, 0);
  console.log(`Checked ${book.length} chapters. Waiting for their rebuild: ${NOT_REBUILT.size}, with ${left} quizzes to remove. With exercises: ${WITH_EXERCISES.size}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
