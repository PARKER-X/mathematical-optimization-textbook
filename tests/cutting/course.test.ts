import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CUTOPT_LESSONS } from "../../src/data/cutopt-course.ts";
import { fillLessons, linesOf } from "../../src/lib/cutting/course.ts";
import { listings } from "../../src/lib/listings.mjs";

const lessons = fillLessons(CUTOPT_LESSONS);

test("every lesson finds its files, its output and the lines it explains", () => {
  assert.equal(lessons.length, 16);
  for (const { badge, id, files, simulatedOutput } of lessons) {
    assert.equal(Number(badge.slice(0, 2)), id);
    assert.ok(simulatedOutput);
    for (const { file, lineGuides } of files) {
      assert.ok(lineGuides.length, `${file} is not explained`);
      assert.equal(new Set(lineGuides.map((guide) => guide.lines)).size, lineGuides.length);
    }
  }
});

test("the lessons show every file of the product once", () => {
  const product = "four-shippable-or-micro-saas-blueprints/cutopt/";
  const all = listings.list().filter((file: string) => file.startsWith(product) && !/__init__\.py$|\.out$|-lock\.json$|uv\.lock$/.test(file));
  const shown = lessons.flatMap(({ files }) => files.map(({ file }) => product + file));
  assert.deepEqual(shown.sort(), all.sort());
});

test("npm run verify runs the commands with the same files", () => {
  const runs: Record<string, { files: string[] }> = JSON.parse(readFileSync("src/data/cutopt-course-runs.json", "utf-8"));
  assert.deepEqual(Object.values(runs).map(({ files }) => files), lessons.map(({ files }) => files.map(({ file }) => file)));
});

test("a guide that lost its place is an error", () => {
  assert.deepEqual(linesOf("a\n  b\nc", "a", "c"), { startLine: 1, endLine: 3 });
  assert.throws(() => linesOf("a\nb", "b", "a"));
});
