import { visit } from "unist-util-visit";

/**
 * Section headings and their link targets. The page and its sidebar both use
 * these functions, so a sidebar link always matches the heading it points to.
 */

/** Drops markdown from a heading but keeps its $formulas$. */
function headingText(/** @type {string} */ markdown) {
  return markdown
    .replace(/^#+\s+/, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`/g, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .trim();
}

function headingId(/** @type {string} */ text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

/**
 * The level 2 and 3 headings of a chapter, in order.
 *
 * @param {string} mdx
 */
export function extractHeadings(mdx) {
  /** @type {{ id: string, text: string, level: 2 | 3 }[]} */
  const headings = [];
  let inCodeBlock = false;
  for (const line of mdx.split(/\r?\n/)) {
    if (line.trim().startsWith("```")) inCodeBlock = !inCodeBlock;
    const match = inCodeBlock ? null : /^(#{2,3})\s+\S/.exec(line.trim());
    if (!match) continue;
    const text = headingText(line.trim());
    headings.push({ id: headingId(text), text, level: match[1].length === 2 ? 2 : 3 });
  }
  return headings;
}

/** Remark plugin that gives level 2 and 3 headings the IDs used by extractHeadings. */
export function remarkHeadingIds() {
  return (/** @type {import("mdast").Root} */ tree, /** @type {import("vfile").VFile} */ file) => {
    visit(tree, "heading", (node) => {
      if (node.depth !== 2 && node.depth !== 3) return;
      const source = String(file).slice(node.position?.start.offset, node.position?.end.offset);
      node.data = { ...node.data, hProperties: { id: headingId(headingText(source)) } };
    });
  };
}
