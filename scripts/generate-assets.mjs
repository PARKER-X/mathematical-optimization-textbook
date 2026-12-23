import fs from "fs";
import path from "path";
import { loadBook } from "../src/lib/book.mjs";
import { buildIndex } from "../src/lib/search/build.mjs";
import { sectionsOf } from "../src/lib/search/sections.mjs";
import { buildWorkers } from "./build-workers.mjs";
import { checkEdition } from "./pdf/edition.mjs";

/** Makes the files that the site loads besides its pages: the solver, Python and the search index. */

const SEARCH = "public/search";

buildWorkers();

const book = loadBook().map((chapter) => ({ ...chapter, sections: sectionsOf(chapter) }));
fs.rmSync(SEARCH, { recursive: true, force: true });
for (const [name, content] of buildIndex(book)) {
  const file = path.join(SEARCH, `${name}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(content));
}
console.log(`Indexed ${book.reduce((sum, { sections }) => sum + sections.length, 0)} sections of ${book.length} chapters for the search`);

checkEdition();
