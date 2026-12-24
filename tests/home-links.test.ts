import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { readChapters } from "../src/lib/book.mjs";

const page = fs.readFileSync("src/components/home/HomeClient.tsx", "utf8");
const slugOf = new Map(readChapters().map(({ data }) => [data.id as string, data.slug as string]));

test("every chapter that the homepage links to exists", () => {
  const slugs = new Set(slugOf.values());
  const used = [...page.matchAll(/slug: "([^"]+)"|\/chapters\/([a-z][\w-]*)/g)].map((match) => match[1] ?? match[2]);
  assert.ok(used.length > 50);
  for (const slug of used) assert.ok(slugs.has(slug), slug);
});

test("a link with a chapter number leads to that chapter", () => {
  const pairs = [...page.matchAll(/ch\("([A-Z]+-\d+)"\)\}[^\n]*?`,\s*(?:title: [^\n]*\s*desc: [^\n]*\s*)?slug: "([^"]+)"|\bid: "([A-Z]+-\d+)", slug: "([^"]+)"/g)];
  assert.ok(pairs.length > 35, String(pairs.length));
  for (const [, a, b, c, d] of pairs) assert.equal(b ?? d, slugOf.get(a ?? c), a ?? c);
});
