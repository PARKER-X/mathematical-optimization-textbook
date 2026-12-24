import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { advise, type Features } from "../../src/lib/or/advisor.ts";

const ids = new Set(
  readdirSync("content", { recursive: true, encoding: "utf-8" })
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => /^id: (\S+)/m.exec(readFileSync(join("content", file), "utf-8"))![1])
);
const all: Features[] = (["amounts", "choices", "both"] as const).flatMap((decide) =>
  (["straight", "bowl", "valleys", "simulation"] as const).flatMap((shape) =>
    (["known", "once", "again"] as const).flatMap((chance) =>
      (["small", "large", "huge"] as const).flatMap((size) => (["proof", "soon"] as const).map((need) => ({ decide, shape, chance, size, need }))))));

test("every description gets a method, reasons and chapters that exist", () => {
  assert.equal(all.length, 216);
  for (const features of all) {
    const { model, method, promise, why, first, read } = advise(features);
    assert.ok(model && method && promise && first && why.length >= 2);
    assert.ok(read.length > 0 && read.every((id) => ids.has(id)), read.join(" "));
  }
});

test("a proof is promised only where a method gives one", () => {
  for (const features of all) {
    const { promise } = advise(features);
    if (features.shape === "simulation") assert.ok(!promise.includes("proof"));
    if (features.size === "huge" && features.decide !== "amounts") assert.ok(!promise.includes("proof"));
    if (features.need === "proof" && features.size === "small" && features.chance === "known" && features.shape !== "simulation") assert.match(promise, /with a proof/);
  }
});
