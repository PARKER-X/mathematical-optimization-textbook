import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { type Library, LISTINGS, type Part, PARTS } from "../../src/lib/or/five-ways.ts";

test("the listings are the programs that run, and each of them has every part", () => {
  for (const library of Object.keys(LISTINGS) as Library[]) {
    const file = readFileSync(new URL(`../../code/implementing-linear-programming/in_${library}.py`, import.meta.url), "utf8");
    const rows = LISTINGS[library];
    assert.equal(rows.map(([, line]) => line).join("\n"), file.replaceAll("\r", "").trimEnd());
    for (const part of Object.keys(PARTS) as Part[]) assert.ok(rows.some(([name]) => name === part), `${library} has no ${part}`);
  }
});
