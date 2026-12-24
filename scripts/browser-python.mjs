import { fork } from "child_process";
import fs from "fs";
import { createRequire } from "module";
import os from "os";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { browserRun, saveBrowserRuns } from "../src/lib/browser-runs.mjs";
import { isNotRun, listings, projectOf } from "../src/lib/listings.mjs";

/**
 * The second half of `npm run code`: runs each listing again in Pyodide, the Python that readers get in their
 * browser, and records whether it works there and prints the same. The first time it downloads the packages, 18 MB.
 */

/** Packages that a listing may use in the browser. PuLP comes from the book's own site, the others from Pyodide. */
const PACKAGES = new Set(["numpy", "scipy", "cvxpy", "highspy", "pulp"]);
/** The names of others as readers know them */
const NAMES = { ortools: "OR-Tools", pyomo: "Pyomo", gurobipy: "Gurobi", fastapi: "FastAPI", pydantic: "Pydantic", pandas: "pandas", multiprocessing: "several processes" };
const AT_ONCE = Math.max(1, Math.min(4, Math.floor(os.availableParallelism() / 3)));
const TIME_LIMIT = 120_000;

const clean = (/** @type {string} */ text) => text.replace(/[ \t]+$/gm, "").trimEnd();

/** @returns {Promise<number>} how many listings were tried */
export async function tryInBrowserPython(all = false) {
  const files = listings.list().filter((file) => file.endsWith(".py") && !isNotRun(file) && !projectOf(file) && listings.savedOutput(file));
  const runs = new Map(files.map((file) => [file, all ? null : browserRun(file)]));
  const queue = files.filter((file) => !runs.get(file));
  const total = queue.length;

  async function work() {
    /** @type {import("child_process").ChildProcess | null} */
    let python = null;
    for (let file = queue.shift(); file; file = queue.shift()) {
      python ??= fork(fileURLToPath(import.meta.url), { execArgv: ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON"], stdio: ["ignore", "inherit", "inherit", "ipc"] });
      const child = python;
      const run = await new Promise((resolve) => {
        const timer = setTimeout(() => child.kill(), TIME_LIMIT);
        const end = (/** @type {object} */ result) => {
          clearTimeout(timer);
          child.removeAllListeners();
          resolve(result);
        };
        child.once("message", end);
        child.once("exit", () => {
          python = null;
          end({ error: "Python stopped, or took too long" });
        });
        child.send(file);
      });
      runs.set(file, { of: listings.fingerprintOf(file), ...run });
      const lines = run.cannot ? [`needs ${run.cannot}`] : run.error ? [run.error] : (run.differs ?? []);
      console.log(`${run.cannot ? "not in browser" : run.error ? "ERROR in browser" : run.differs ? "browser differs" : "browser same   "} code/${file}${lines.map((line) => `\n        ${line}`).join("")}`);
    }
    python?.kill();
  }
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, total) }, work));
  saveBrowserRuns(runs);
  return total;
}

/** One Python that runs listings one after another, as in a page */
async function serve() {
  const [{ PythonSession, shareSessions, PULP_ARCHIVE, PYODIDE_VERSION }, { solveJson }, { default: loadHighs }] = await Promise.all([
    import("../src/lib/python/session.ts"),
    import("../src/lib/solver/highs.ts"),
    import("highs"),
  ]);
  const folder = path.dirname(createRequire(import.meta.url).resolve("pyodide"));
  const { loadPyodide, version } = await import(pathToFileURL(path.join(folder, "pyodide.mjs")).href);
  if (version !== PYODIDE_VERSION) throw new Error(`pages load Pyodide ${PYODIDE_VERSION}, but the npm package is ${version}`);
  const cache = path.resolve("node_modules/.cache/pyodide");
  fs.mkdirSync(cache, { recursive: true });
  /** @type {Set<string>} */
  let standard = new Set();
  const sessionFor = shareSessions(async () => {
    const python = await loadPyodide({ indexURL: folder, packageCacheDir: cache });
    standard = new Set(python.runPython("import sys; ' '.join(sys.stdlib_module_names)").split(" "));
    return new PythonSession(python, async () => {
      const highs = await loadHighs();
      return { archive: new Uint8Array(fs.readFileSync(`public/${PULP_ARCHIVE}`)).buffer, solve: (model, seconds, gap) => solveJson(highs, model, seconds, gap) };
    });
  });

  async function run(/** @type {string} */ file) {
    const beside = listings.beside(file);
    const code = listings.read(file);
    const session = await sessionFor({ file, code, beside });
    const modules = session.importsOf([code, ...Object.values(beside)]).map((name) => name.split(".")[0]);
    const imports = [...new Set(modules)].filter((name) => !standard.has(name) && !(`${name}.py` in beside));
    // Only these are ever downloaded, so a listing that needs anything else is not even started
    const missing = imports.filter((name) => !PACKAGES.has(name)).sort();
    if (missing.length > 0) return { cannot: missing.map((name) => NAMES[name] ?? name).join(", ").replace(/, ([^,]*)$/, " and $1") };

    let output = "";
    let errors = "";
    const finished = await session.run(
      { file: path.basename(file), code, beside },
      { onStage() {}, onOutput: (text, error) => (error ? (errors += text) : (output += text)) }
    );
    if (!finished) return { error: errors.trim().split("\n").at(-1) };
    const [saved, now] = [listings.savedOutput(file) ?? "", clean(output)].map((text) => text.split("\n"));
    const differs = Array.from({ length: Math.max(saved.length, now.length) }, (_, i) => [saved[i] ?? "", now[i] ?? ""])
      .filter(([a, b]) => a !== b)
      .map(([a, b]) => `${a.trim()}  →  ${b.trim()}`);
    return { needs: imports.sort(), ...(differs.length > 0 && { differs }) };
  }

  process.on("message", async (/** @type {string} */ file) => {
    try {
      process.send?.(await run(file));
    } catch (error) {
      // Python itself broke. The next listing gets a new one.
      console.error(String(error).slice(0, 500));
      process.exit(1);
    }
  });
}

if (process.send && process.argv[1] === fileURLToPath(import.meta.url)) await serve();
