import { spawn } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { readChapters } from "../src/lib/book.mjs";
import { isNotRun, listings, projectOf, projectOutput, projects, saveProjectOutput } from "../src/lib/listings.mjs";
import { savedRuns } from "../src/lib/saved-runs.mjs";
import { saveCheck, savedCheck, verification } from "../src/lib/verification.mjs";
import { PULP_ARCHIVE } from "../src/lib/python/session.ts";
import { tryInBrowserPython } from "./browser-python.mjs";

/**
 * Runs the book's Python files and saves what they print.
 *
 *   npm run code              the listings that changed since they were last run, and again in the browser's Python
 *   npm run verify            the chapters whose numbers may have changed since they were last checked
 *   npm run code -- --all     every listing, and reports any output that is no longer the same
 *   npm run verify -- --all   the same for every chapter that has a script in verify/
 *   npm run trusted           the answers of trusted solvers that the tests of src/lib/or/ compare with
 */

const PYTHON = path.resolve(process.platform === "win32" ? ".venv/Scripts/python.exe" : ".venv/bin/python");
const trusted = savedRuns("tests/or", "npm run trusted");
const AT_ONCE = Math.max(2, Math.floor(os.availableParallelism() / 2));
const TIME_LIMIT = 120_000;

const jobs = {
  code: () => [
    ...projects().flatMap(({ folder, shows }) => [
      {
        name: `code/${folder}, its tests`,
        folder: path.join("code", folder),
        args: ["-m", "pytest", "--no-header", "--disable-warnings"],
        saved: () => projectOutput(folder),
        // How long the tests took is different every time
        save: (output) => saveProjectOutput(folder, folder, /\d+ passed/.exec(output)?.[0] ?? output),
      },
      ...shows.map((file) => ({
        name: `code/${file}`,
        folder: path.join("code", folder),
        args: ["-m", `scripts.${path.basename(file, ".py")}`],
        saved: () => projectOutput(folder, file),
        save: (output) => saveProjectOutput(folder, file, output),
      })),
    ]),
    ...listings
      .list()
      .filter((file) => file.endsWith(".py") && !isNotRun(file) && !projectOf(file))
      .map((file) => ({
        name: `code/${file}`,
        folder: path.join("code", path.dirname(file)),
        args: [path.basename(file)],
        saved: () => listings.savedOutput(file),
        save: (output) => listings.saveOutput(file, output),
      })),
  ],

  verify: () => {
    const scripts = verification.list();
    return readChapters()
      .filter(({ data }) => scripts.includes(`${data.slug}.py`))
      .map(({ file, data, raw }) => ({
        name: `verify/${data.slug}.py`,
        folder: "verify",
        args: ["-c", "import book, sys; book.verify(*sys.argv[1:])", data.slug, file],
        saved: () => savedCheck(data.slug, raw),
        save: (output) => saveCheck(data.slug, raw, output),
      }));
  },

  trusted: () => [
    {
      name: "tests/or/trusted.py",
      folder: "tests/or",
      args: ["trusted.py"],
      saved: () => trusted.savedOutput("trusted.py"),
      save: (output) => trusted.saveOutput("trusted.py", output),
    },
  ],
};

/** @returns {Promise<{ ok: boolean, output: string, errors: string }>} */
function run({ folder, args }) {
  return new Promise((resolve) => {
    const child = spawn(PYTHON, args, {
      cwd: folder,
      env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1", PYTHONHASHSEED: "0", PYTHONUTF8: "1" },
      timeout: TIME_LIMIT,
    });
    let output = "";
    let errors = "";
    child.stdout.setEncoding("utf-8").on("data", (text) => (output += text));
    child.stderr.setEncoding("utf-8").on("data", (text) => (errors += text));
    child.on("error", (error) => (errors += error.message));
    child.on("close", (code, signal) => {
      if (signal) errors += `stopped after ${TIME_LIMIT / 1000} seconds`;
      output = output.replace(/\r\n/g, "\n").replace(/[ \t]+$/gm, "").trimEnd();
      if (output.toLowerCase().includes(process.cwd().toLowerCase())) {
        errors += "the output contains a path from this computer";
        code = 1;
      }
      resolve({ ok: code === 0, output, errors: errors.replace(/\r\n/g, "\n").trim() });
    });
  });
}

if (!fs.existsSync(PYTHON)) {
  console.error("The book's Python packages are not installed. The README explains how, under \"Code Listings\".");
  process.exit(1);
}

const files = jobs[process.argv[2]]();
const all = process.argv.includes("--all");
const queue = files.filter((job) => all || job.saved() === null);
const total = queue.length;
let failed = 0;

async function work() {
  for (let job = queue.shift(); job; job = queue.shift()) {
    const before = job.saved();
    const { ok, output, errors } = await run(job);
    if (!ok) {
      failed++;
      console.error(`FAILED  ${job.name}\n${errors.replace(/^/gm, "        ")}`);
      continue;
    }
    if (before !== output) job.save(output);
    console.log(`${before === null ? "ran    " : before === output ? "same   " : "CHANGED"} ${job.name}`);
    if (errors) console.log(errors.replace(/^/gm, "        "));
  }
}

await Promise.all(Array.from({ length: AT_ONCE }, work));
console.log(`Ran ${total} of ${files.length} files, ${failed} failed.`);
process.exitCode = failed > 0 ? 1 : 0;

if (process.argv[2] === "code" && failed === 0) {
  const { ok, output, errors } = await run({ folder: ".", args: ["scripts/pack-pulp.py", `public/${PULP_ARCHIVE}`] });
  if (output) console.log(output);
  if (ok) console.log(`Tried ${await tryInBrowserPython(all)} of them in the browser's Python.`);
  else {
    console.error(errors);
    process.exitCode = 1;
  }
}
