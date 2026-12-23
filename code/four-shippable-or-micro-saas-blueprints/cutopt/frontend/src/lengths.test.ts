import assert from "node:assert/strict";
import { test } from "node:test";
import { readLength, readPrice, writeLength } from "./lengths.ts";

test("lengths as people write them", () => {
  const inches: [string, number][] = [["45", 45], ["45.5", 45.5], ["45,5", 45.5], ["45 1/2", 45.5], ["45-1/2", 45.5], ["3/8", 0.375], ["1/64", 1 / 64], ["20'", 240], ["6' 3 1/2\"", 75.5], ["6’ 1/2”", 72.5], [" 12 in", 12]];
  for (const [text, value] of inches) assert.equal(readLength(text, "in"), value * 64, text);
  assert.equal(readLength("6000", "mm"), 60_000);
  assert.equal(readLength("3.2", "mm"), 32);
});

test("what is not a length", () => {
  for (const text of ["", "0", "-3", "abc", "1/0", "1/3", "4 5", "1/2/3", "'", "10.01", "45 1/", "."]) {
    assert.equal(readLength(text, "in"), null, text);
  }
  assert.equal(readLength("3.25", "mm"), null);
  assert.equal(readLength("6'", "mm"), null);
});

test("what is written can be read again", () => {
  for (let steps = 1; steps < 700; steps++) {
    for (const unit of ["in", "mm"] as const) assert.equal(readLength(writeLength(steps, unit), unit), steps);
  }
  assert.equal(writeLength(45 * 64 + 48, "in"), "45 3/4");
});

test("prices", () => {
  assert.equal(readPrice("64"), 6400);
  assert.equal(readPrice("0.29"), 29);
  assert.equal(readPrice("0"), 0);
  for (const text of ["", "-1", "1.005", "x"]) assert.equal(readPrice(text), null, text);
});
