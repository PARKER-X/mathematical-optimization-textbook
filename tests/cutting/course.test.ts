import assert from "node:assert/strict";
import { test } from "node:test";
import { CUTOPT_LESSONS } from "../../src/data/cutopt-course.ts";
import { fillLessons, linesOf } from "../../src/lib/cutting/course.ts";

test("every lesson finds its file, its output and the lines it explains", () => {
  const lessons = fillLessons(CUTOPT_LESSONS);
  assert.equal(lessons.length, 12);
  for (const { title, file, badge, id, lineGuides, simulatedOutput, stepByStepWalkthrough } of lessons) {
    assert.ok(title.startsWith(file.split("/").at(-1)!), `${title} is about ${file}`);
    assert.equal(Number(badge.slice(0, 2)), id);
    assert.ok(simulatedOutput);
    assert.equal(stepByStepWalkthrough.length, 4);
    assert.equal(new Set(lineGuides.map((guide) => guide.lines)).size, lineGuides.length);
  }
});

test("a guide that lost its place is an error", () => {
  assert.deepEqual(linesOf("a\n  b\nc", "a", "c"), { startLine: 1, endLine: 3 });
  assert.throws(() => linesOf("a\nb", "b", "a"));
});
