import { createHash } from "crypto";
import fs from "fs";
import path from "path";

/**
 * The code shown in the book. Each listing is a real file in code/<chapter slug>/, and what
 * it printed is saved beside it as <file>.out by `npm run code`. The first line of that file
 * holds a fingerprint of the code and the output, so a change to either is noticed.
 */

const CODE_DIR = path.join(process.cwd(), "code");

/** @param {string} file a path inside code/ */
function read(file) {
  return fs.readFileSync(path.join(CODE_DIR, file), "utf-8").replace(/\r\n/g, "\n").trimEnd();
}

/** @param {string} file */
function exists(file) {
  return fs.existsSync(path.join(CODE_DIR, file));
}

/** Every code file, as a path inside code/. */
export function listCodeFiles() {
  if (!fs.existsSync(CODE_DIR)) return [];
  return fs
    .readdirSync(CODE_DIR, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !/__pycache__|requirements\.\w+$/.test(path.join(entry.parentPath, entry.name)))
    .map((entry) => path.relative(CODE_DIR, path.join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .sort();
}

/** The Python files beside this one that it imports. */
export function localImports(/** @type {string} */ file) {
  if (!file.endsWith(".py")) return [];
  return [...read(file).matchAll(/^\s*(?:from|import)\s+(\w+)/gm)]
    .map(([, name]) => path.posix.join(path.posix.dirname(file), `${name}.py`))
    .filter((other) => other !== file && exists(other));
}

/** Code that cannot be run for the book says why on its first line, where readers see it. */
export function isNotRun(/** @type {string} */ file) {
  return /^(?:#|--|\/\/) Not run: \S/.test(read(file));
}

/** @param {string} file @param {string} output */
function fingerprint(file, output) {
  const files = new Set([file]);
  for (const name of files) for (const other of localImports(name)) files.add(other);
  const hash = createHash("sha256");
  for (const name of [...files].sort()) hash.update(`${name}\0${read(name)}\0`);
  return hash.update(output).digest("hex").slice(0, 16);
}

/** What the file printed when it was last run, or null if it or the output changed since. */
export function savedOutput(/** @type {string} */ file) {
  if (!exists(`${file}.out`)) return null;
  const [first, ...lines] = read(`${file}.out`).split("\n");
  const output = lines.join("\n");
  return first.endsWith(` ${fingerprint(file, output)}`) ? output : null;
}

/** @param {string} file @param {string} output */
export function saveOutput(file, output) {
  const header = `# Saved by "npm run code". Do not edit. ${fingerprint(file, output)}`;
  fs.writeFileSync(path.join(CODE_DIR, `${file}.out`), `${header}\n${output}\n`);
}

/**
 * The code and output of one listing.
 *
 * @param {string} slug
 * @param {string} name
 * @returns {{ code: string, output: string }}
 */
export function readListing(slug, name) {
  const file = `${slug}/${name}`;
  if (!exists(file)) throw new Error(`code/${file} does not exist`);
  if (isNotRun(file)) return { code: read(file), output: "" };
  if (!file.endsWith(".py")) {
    throw new Error(`code/${file} is not Python, so its first line must be a comment such as "-- Not run: needs PostgreSQL"`);
  }

  const output = savedOutput(file);
  if (output === null) throw new Error(`code/${file} has not been run since it changed; run "npm run code"`);
  if (output === "" && !listCodeFiles().some((other) => localImports(other).includes(file) && savedOutput(other))) {
    throw new Error(`code/${file} prints nothing; add a small file beside it that uses it and prints the result`);
  }
  return { code: read(file), output };
}
