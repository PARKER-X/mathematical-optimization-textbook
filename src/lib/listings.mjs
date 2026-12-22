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

/** Every code file, as a path inside code/. */
export function listCodeFiles() {
  if (!fs.existsSync(CODE_DIR)) return [];
  return fs
    .readdirSync(CODE_DIR, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !/__pycache__|requirements\.\w+$/.test(path.join(entry.parentPath, entry.name)))
    .map((entry) => path.relative(CODE_DIR, path.join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .sort();
}

/** The other Python files in the same folder. */
function siblings(/** @type {string} */ file) {
  const folder = path.posix.dirname(file);
  return fs
    .readdirSync(path.join(CODE_DIR, folder))
    .filter((name) => name.endsWith(".py"))
    .map((name) => `${folder}/${name}`)
    .filter((other) => other !== file);
}

/** The Python files in the same folder that this one imports. */
export function localImports(/** @type {string} */ file, code = read(file)) {
  if (!file.endsWith(".py")) return [];
  const modules = [...code.matchAll(/^\s*(?:from|import)\s+(\w+)/gm)].map((match) => `${match[1]}.py`);
  return siblings(file).filter((other) => modules.includes(path.posix.basename(other)));
}

/** Code that cannot be run for the book says why on its first line, where readers see it. */
export function isNotRun(/** @type {string} */ file, code = read(file)) {
  return /^(?:#|--|\/\/) Not run: \S/.test(code);
}

/** @param {string} file @param {string} code @param {string} output */
function fingerprint(file, code, output) {
  const files = new Map([[file, code]]);
  for (const [name, text] of files) {
    for (const other of localImports(name, text)) if (!files.has(other)) files.set(other, read(other));
  }
  const hash = createHash("sha256");
  for (const name of [...files.keys()].sort()) hash.update(`${name}\0${files.get(name)}\0`);
  return hash.update(output).digest("hex").slice(0, 16);
}

/** What the file printed when it was last run, or null if it or the output changed since. */
export function savedOutput(/** @type {string} */ file, code = read(file)) {
  if (!fs.existsSync(path.join(CODE_DIR, `${file}.out`))) return null;
  const [first, ...lines] = read(`${file}.out`).split("\n");
  const output = lines.join("\n");
  return first.endsWith(` ${fingerprint(file, code, output)}`) ? output : null;
}

/** @param {string} file @param {string} output */
export function saveOutput(file, output) {
  const header = `# Saved by "npm run code". Do not edit. ${fingerprint(file, read(file), output)}`;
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
  if (!fs.existsSync(path.join(CODE_DIR, file))) throw new Error(`code/${file} does not exist`);
  const code = read(file);
  if (isNotRun(file, code)) return { code, output: "" };
  if (!file.endsWith(".py")) {
    throw new Error(`code/${file} is not Python, so its first line must be a comment such as "-- Not run: needs PostgreSQL"`);
  }

  const output = savedOutput(file, code);
  if (output === null) throw new Error(`code/${file} has not been run since it changed; run "npm run code"`);
  if (output === "" && !siblings(file).some((other) => localImports(other).includes(file) && savedOutput(other))) {
    throw new Error(`code/${file} prints nothing; add a small file beside it that uses it and prints the result`);
  }
  return { code, output };
}
