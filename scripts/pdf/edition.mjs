import { createHash } from "crypto";
import fs from "fs";
import { loadBook } from "../../src/lib/book.mjs";

export const PDF = "public/mathematical-optimization-textbook.pdf";

/** What the site says about the PDF, and which text it was made from. */
export const EDITION = "src/data/book-pdf.json";

/** Changes when a word, formula, listing or source of any chapter does. */
export function textOfBook() {
  const chapters = loadBook().map(({ chapterNumber, title, description, content }) => [chapterNumber, title, description, content]);
  return createHash("sha1").update(JSON.stringify(chapters).replace(/\\r\\n/g, "\\n")).digest("hex");
}

/** Reminds whoever builds the site when the PDF no longer matches it. */
export function checkEdition() {
  const { date, text } = JSON.parse(fs.readFileSync(EDITION, "utf8"));
  if (text !== textOfBook()) {
    console.warn(`Note: the book PDF is of ${date} and the chapters have changed since. "npm run pdf" makes a new one.`);
  }
}
