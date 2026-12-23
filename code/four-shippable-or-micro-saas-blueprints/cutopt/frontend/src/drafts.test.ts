import assert from "node:assert/strict";
import { test } from "node:test";
import { paste, PIECE, toDraft, toJob, type Draft } from "./drafts.ts";
import { SIX_GATES } from "./example.ts";

const draft = toDraft(SIX_GATES);

test("a job survives the form", () => {
  assert.deepEqual(toJob(draft), SIX_GATES);
  assert.deepEqual(toJob({ ...draft, pieces: [...draft.pieces, { name: "", length: " ", quantity: "" }] }), SIX_GATES);
});

test("one sentence for each mistake", () => {
  const mistakes: [Partial<Draft>, RegExp][] = [
    [{ blade: "thin" }, /^The saw blade needs/],
    [{ pieces: [] }, /at least one piece/],
    [{ bars: [] }, /at least one bar/],
    [{ pieces: [{ name: "Post", length: "81 1/3", quantity: "6" }] }, /^Post needs a length/],
    [{ pieces: [{ name: "Post", length: "81", quantity: "0" }] }, /^How many of Post/],
    [{ pieces: [{ name: "", length: "81", quantity: "1" }] }, /^Every piece needs a name/],
    [{ bars: [{ name: "Bar", length: "240", price: "", available: "" }] }, /^Bar needs a price/],
    [{ bars: [{ name: "Bar", length: "240", price: "64", available: "few" }] }, /^How many of Bar/],
  ];
  for (const [change, sentence] of mistakes) assert.match(String(toJob({ ...draft, ...change })), sentence);
});

test("cells from a spreadsheet", () => {
  const rows = paste("Post\t81\t6\r\nFoot\t11 1/4\t12\r\n", [{ name: "old", length: "1", quantity: "1" }], 0, PIECE);
  assert.deepEqual(rows, [{ name: "Post", length: "81", quantity: "6" }, { name: "Foot", length: "11 1/4", quantity: "12" }]);
  assert.equal(paste("Post", [], 0, PIECE), null);
});
