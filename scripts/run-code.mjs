import { spawn } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { isNotRun, listCodeFiles, savedOutput, saveOutput } from "../src/lib/listings.mjs";

/**
 * Runs the book's code and saves what it prints, for the pages to show.
 *
 *   npm run code            the files that changed since they were last run
 *   npm run code -- --all   every file, and reports any output that is no longer the same
 */

const PYTHON = path.resolve(process.platform === "win32" ? ".venv/Scripts/python.exe" : ".venv/bin/python");
const AT_ONCE = Math.max(2, Math.floor(os.availableParallelism() / 2));
const TIME_LIMIT = 120_000;

/** @returns {Promise<{ ok: boolean, output: string, errors: string }>} */
function run(file) {
  return new Promise((resolve) => {
    const child = spawn(PYTHON, [path.basename(file)], {
      cwd: path.join("code", path.dirname(file)),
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

const all = process.argv.includes("--all");
const files = listCodeFiles().filter((file) => file.endsWith(".py") && !isNotRun(file));
const queue = files.filter((file) => all || savedOutput(file) === null);
const total = queue.length;
let failed = 0;

async function work() {
  for (let file = queue.shift(); file; file = queue.shift()) {
    const before = savedOutput(file);
    const { ok, output, errors } = await run(file);
    if (!ok) {
      failed++;
      console.error(`FAILED  code/${file}\n${errors.replace(/^/gm, "        ")}`);
      continue;
    }
    if (before !== output) saveOutput(file, output);
    console.log(`${before === null ? "ran    " : before === output ? "same   " : "CHANGED"} code/${file}`);
    if (errors) console.log(errors.replace(/^/gm, "        "));
  }
}

await Promise.all(Array.from({ length: AT_ONCE }, work));
console.log(`Ran ${total} of ${files.length} files, ${failed} failed.`);
process.exitCode = failed > 0 ? 1 : 0;
