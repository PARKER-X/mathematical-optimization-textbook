import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { formulaText } from "../formula-text.mjs";
import { remarkHeadingIds } from "../headings.mjs";

/** @typedef {{ id: string, level: 1 | 2 | 3, heading: string, text: string }} Section */

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath).use(remarkMdx).use(remarkHeadingIds);

/** Blocks that show their name and number above the title */
const NUMBERED = new Map([["Definition", "Definition"], ["Theorem", "Theorem"], ["WorkedExample", "Worked Example"], ["Exercise", "Exercise"]]);

/** Attributes that a reader sees as text. What a program printed is left out, since it is mostly numbers. */
const SHOWN = ["title", "file", "code", "tex", "caption", "problem", "model"];

/** Quizzes go when a chapter is rebuilt */
const SKIPPED = new Set(["QuickCheck", "NumericCheck"]);

/** The words that a reader sees in a part of a chapter. @returns {string} */
function textOf(/** @type {any} */ node) {
  switch (node.type) {
    case "text":
    case "inlineCode":
    case "code":
      return node.value;
    case "inlineMath":
      return formulaText(node.value);
    case "math":
      return ` ${formulaText(node.value)} `;
    case "mdxJsxFlowElement":
    case "mdxJsxTextElement": {
      if (SKIPPED.has(node.name)) return "";
      const attributes = new Map(
        node.attributes.map((/** @type {any} */ { name, value }) => [name, typeof value === "string" ? value : value?.data?.estree?.body[0]?.expression?.value])
      );
      const shown = SHOWN.flatMap((name) => {
        const value = attributes.get(name);
        return typeof value !== "string" ? [] : [name === "tex" ? formulaText(value) : value];
      });
      const name = NUMBERED.get(node.name);
      return ` ${[...(name ? [`${name} ${attributes.get("number")}:`] : []), ...shown, ...node.children.map(textOf)].join(" ")} `;
    }
    default: {
      const text = (node.children ?? []).map(textOf).join("");
      return ["paragraph", "heading", "listItem", "tableCell", "blockquote"].includes(node.type) ? `${text} ` : text;
    }
  }
}

const tidy = (/** @type {string} */ text) => text.replace(/\s+/g, " ").trim();

/**
 * A chapter cut at its headings. The first section is the start of the chapter, under its title.
 *
 * @param {{ title: string, description: string, learningObjectives: string[], plainContent: string }} chapter
 * @returns {Section[]}
 */
export function sectionsOf({ title, description, learningObjectives, plainContent }) {
  const tree = parser.runSync(parser.parse(plainContent), plainContent);
  /** @type {Section[]} */
  const sections = [{ id: "", level: 1, heading: title, text: `${[description, ...learningObjectives].join(" ")} ` }];
  for (const node of /** @type {any[]} */ (/** @type {any} */ (tree).children)) {
    const id = node.data?.hProperties?.id;
    if (id) sections.push({ id, level: node.depth, heading: tidy(textOf(node)), text: "" });
    else sections[sections.length - 1].text += `${textOf(node)} `;
  }
  return sections.map((section) => ({ ...section, text: tidy(section.text) }));
}
