import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { downloadSize } from "../../src/lib/python/download.ts";
import { PULP_ARCHIVE, PYODIDE_VERSION } from "../../src/lib/python/session.ts";

test("readers get the Python that the listings were tried in", () => {
  assert.equal(JSON.parse(fs.readFileSync("node_modules/pyodide/package.json", "utf8")).version, PYODIDE_VERSION);
});

test("the PuLP in the browser is the one that made the printed output", () => {
  const pulp = /^pulp==(\S+)/m.exec(fs.readFileSync("code/requirements.txt", "utf8"))![1];
  assert.equal(PULP_ARCHIVE, `python/pulp-${pulp}.zip`);
  assert.ok(fs.existsSync(`public/${PULP_ARCHIVE}`));
});

test("a package brings others along, and each counts once", () => {
  assert.equal(downloadSize([]), 6);
  assert.equal(downloadSize(["cvxpy"]), downloadSize(["numpy", "scipy", "cvxpy"]));
  assert.ok(downloadSize(["scipy", "pulp"]) > downloadSize(["scipy"]));
});
