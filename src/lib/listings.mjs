import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import { savedRuns } from "./saved-runs.mjs";

/** The code shown in the book. Each listing is a real file in code/<chapter slug>/. */
export const listings = savedRuns("code", "npm run code");

/** Code that cannot be run for the book says why on its first line, where readers see it. */
export function isNotRun(/** @type {string} */ file, code = listings.read(file)) {
  return /^(?:#|--|\/\/) Not run: \S/.test(code);
}

/**
 * A project is a folder in code/ with a pyproject.toml: a whole application, whose files import each other by
 * folder. Its files are not run one by one. Its tests are, and so are the programs scripts/show_*.py, which print
 * something for the page. Both start from the folder of the project.
 *
 * @param {string} file a path inside code/
 * @returns {string | null} the folder of its project, as a path inside code/
 */
export function projectOf(file) {
  const parts = file.split("/");
  for (let n = parts.length - 1; n > 0; n--) {
    const folder = parts.slice(0, n).join("/");
    if (fs.existsSync(path.join("code", folder, "pyproject.toml"))) return folder;
  }
  return null;
}

/** Every project, each with its own list of programs that print something. */
export function projects() {
  const files = listings.list();
  const folders = files.filter((file) => file.endsWith("/pyproject.toml")).map((file) => path.posix.dirname(file));
  return folders.map((folder) => ({ folder, shows: files.filter((file) => file.startsWith(`${folder}/scripts/show_`) && file.endsWith(".py")) }));
}

/** Stands for all Python files of a project, as far as the output of one of them can depend on them. */
function projectFingerprint(/** @type {string} */ folder, /** @type {string} */ file) {
  const hash = createHash("sha256").update(file);
  for (const other of listings.list()) {
    if (!other.startsWith(`${folder}/`) || !/\.(py|toml)$/.test(other)) continue;
    if (other !== file && other.includes("/scripts/show_")) continue;
    hash.update(`${other}\0${listings.read(other)}\0`);
  }
  return hash.digest("hex").slice(0, 16);
}

/** What the tests of a project, or one of its programs, printed last, or null if a Python file changed since. */
export function projectOutput(/** @type {string} */ folder, file = folder) {
  if (!fs.existsSync(path.join("code", `${file}.out`))) return null;
  const [first, ...lines] = listings.read(`${file}.out`).split("\n");
  return first.endsWith(` ${projectFingerprint(folder, file)}`) ? lines.join("\n") : null;
}

export function saveProjectOutput(/** @type {string} */ folder, /** @type {string} */ file, /** @type {string} */ output) {
  fs.writeFileSync(path.join("code", `${file}.out`), `# Saved by "npm run code". Do not edit. ${projectFingerprint(folder, file)}\n${output}\n`);
}

/**
 * The code and output of one listing.
 *
 * @param {string} slug
 * @param {string} name
 * @returns {{ code: string, output: string }}
 */
export function readListing(slug, name) {
  const { read, siblings, localImports, savedOutput } = listings;
  const file = `${slug}/${name}`;
  if (!fs.existsSync(path.join("code", file))) throw new Error(`code/${file} does not exist`);
  const code = read(file);
  const project = projectOf(file);
  if (project) {
    const printed = file.includes("/scripts/show_") ? projectOutput(project, file) : "";
    if (projectOutput(project) === null || printed === null) throw new Error(`code/${project} changed since its tests were run; run "npm run code"`);
    return { code, output: printed };
  }
  if (isNotRun(file, code)) return { code, output: "" };
  if (!file.endsWith(".py")) {
    throw new Error(`code/${file} is not Python, so its first line must be a comment such as "-- Not run: needs PostgreSQL"`);
  }

  const output = savedOutput(file, "", code);
  if (output === null) throw new Error(`code/${file} has not been run since it changed; run "npm run code"`);
  if (output === "" && !siblings(file).some((other) => localImports(other).includes(file) && savedOutput(other))) {
    throw new Error(`code/${file} prints nothing; add a small file beside it that uses it and prints the result`);
  }
  return { code, output };
}
