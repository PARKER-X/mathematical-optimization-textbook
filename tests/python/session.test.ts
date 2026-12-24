import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { downloadSize } from "../../src/lib/python/download.ts";
import { type Listing, PULP_ARCHIVE, PYODIDE_VERSION, type PythonSession, shareSessions, solverCopy } from "../../src/lib/python/session.ts";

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

test("a listing never meets the other copy of HiGHS in its Python", async () => {
  assert.equal(solverCopy(["numpy", "scipy.optimize"]), "scipy");
  assert.equal(solverCopy(["scipy.sparse", "scipy.linalg"]), null);
  assert.equal(solverCopy(["json", "highspy"]), "highspy");

  let started = 0;
  const python = () => {
    let copy: string | null = null;
    const suits = ({ code }: Listing) => !code || !copy || copy === code;
    return { suits, run: ({ code }: Listing) => (copy ??= code || null), number: ++started };
  };
  const sessionFor = shareSessions(async () => python() as unknown as PythonSession);
  const numbers: number[] = [];
  for (const code of ["", "scipy", "", "scipy", "highspy", "highspy", "scipy"]) {
    const listing = { file: "a.py", code, beside: {} };
    const session = (await sessionFor(listing)) as unknown as ReturnType<typeof python>;
    session.run(listing);
    numbers.push(session.number);
  }
  assert.deepEqual(numbers, [1, 1, 1, 1, 2, 2, 3]);
});
