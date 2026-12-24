import fs from "fs";
import path from "path";
import { readChapters } from "../src/lib/book.mjs";

/**
 * Checks the built site: a chapter downloads only the interactives it shows. `npm run build` runs this last.
 *
 * src/components/widgets.tsx loads each interactive from a file of its own. That stops working without any
 * warning when something every page uses imports an interactive as well.
 */

const MANIFEST = ".next/react-loadable-manifest.json";
/** @type {Record<string, { files: string[] }>} */
const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));

/** Name of each interactive, with the files it needs besides those of every page */
const widgets = new Map(
  Object.entries(manifest).flatMap(([key, { files }]) => {
    const match = /components[\\/]widgets\.tsx -> .*\/(\w+)$/.exec(key);
    return match ? [[match[1], files.filter((file) => file.endsWith(".js"))]] : [];
  })
);
if (widgets.size === 0) throw new Error(`${MANIFEST} lists nothing from src/components/widgets.tsx. Did Next.js change its format?`);

/** @type {string[]} */
const problems = [];
for (const [name, files] of widgets) {
  if (files.length === 0) problems.push(`${name} is part of every page. Import it only in src/components/widgets.tsx.`);
}

/** Those that chapters use through another component */
const SHOWN_BY = {
  SolverView: "SolverLab",
  PythonCell: "PythonCode",
  CutOptApp: "CutOptScreen",
  CutOptLessons: "CutOptCourse",
  Sorter: "(?:CaseSort|CaseNames)",
  ModelTest: "CaseModel",
  PlanByHand: "CasePlan",
  Challenges: "CaseChallenges",
  FieldMapViz: "FieldMap",
  AdvisorViz: "Advisor",
};

const chapters = readChapters();
for (const { data, content } of chapters) {
  const used = [...widgets].filter(([name]) => new RegExp(`<${SHOWN_BY[/** @type {keyof typeof SHOWN_BY} */ (name)] ?? name}\\b`).test(content));
  const expected = new Set(used.flatMap(([, files]) => files));
  const html = fs.readFileSync(path.join(".next/server/app/chapters", `${data.slug}.html`), "utf8");
  for (const [name, files] of widgets) {
    const extra = files.filter((file) => !expected.has(file) && html.includes(file));
    if (extra.length > 0) problems.push(`${data.slug} downloads ${name} but does not show it.`);
  }
}

if (problems.length > 0) {
  console.error(`Found ${problems.length} problem(s):\n${problems.map((problem) => `  ${problem}`).join("\n")}`);
  process.exit(1);
}
console.log(`Checked ${chapters.length} pages: each downloads only the interactives it shows.`);
