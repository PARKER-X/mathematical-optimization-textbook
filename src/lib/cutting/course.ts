import fs from "fs";
import path from "path";
import type { CutOptLesson } from "../../data/cutopt-course.ts";

const PRODUCT = "code/four-shippable-or-micro-saas-blueprints/cutopt";
const RUNS = "src/data/cutopt-course-runs.json";

/** Turns "from the line that begins like this to the one that begins like that" into line numbers. */
export function linesOf(code: string, from: string, to: string, file = "the file"): { startLine: number; endLine: number } {
  const lines = code.split("\n");
  const start = lines.findIndex((line) => line.startsWith(from));
  const end = lines.findIndex((line, i) => i >= start && line.startsWith(to));
  if (start === -1 || end === -1) throw new Error(`no lines from "${from}" to "${to}" in ${file}`);
  return { startLine: start + 1, endLine: end + 1 };
}

/** The lessons with the real files and the saved outputs. Throws if a guide or an output has lost its place. */
export function fillLessons(lessons: CutOptLesson[]) {
  const runs: Record<string, { command: string; output: string }> = JSON.parse(fs.readFileSync(RUNS, "utf-8"));
  return lessons.map(({ run, files, ...lesson }, i) => {
    if (!runs[run]) throw new Error(`${RUNS} has no "${run}"`);
    const { command, output } = runs[run];
    const shown = files.map(({ file, guides }) => {
      const code = fs.readFileSync(path.join(PRODUCT, file), "utf-8").replace(/\r\n/g, "\n").trimEnd();
      const lineGuides = guides.map(({ from, to, title, explanation }) => {
        const { startLine, endLine } = linesOf(code, from, to, file);
        return { lines: startLine === endLine ? `L${startLine}` : `L${startLine}-L${endLine}`, startLine, endLine, title, explanation };
      });
      return { file, code, lineGuides };
    });
    return { ...lesson, ...shown[0], id: i + 1, command, simulatedOutput: output, files: shown };
  });
}
