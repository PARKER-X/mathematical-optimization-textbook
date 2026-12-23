import { createHash } from "crypto";
import fs from "fs";
import path from "path";

/**
 * Python files in one folder, each with what it printed saved beside it as <file>.out. The
 * first line of that file holds a fingerprint of everything the output depends on, so any
 * change since the last run is noticed. Nothing here needs Python.
 *
 * @param {string} folder
 * @param {string} command the command that runs the files
 */
export function savedRuns(folder, command) {
  const root = path.join(process.cwd(), folder);

  /** @param {string} file a path inside the folder */
  function read(file) {
    return fs.readFileSync(path.join(root, file), "utf-8").replace(/\r\n/g, "\n").trimEnd();
  }

  /** Every file, as a path inside the folder. */
  function list() {
    if (!fs.existsSync(root)) return [];
    return fs
      .readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && !/__pycache__|requirements\.\w+$/.test(path.join(entry.parentPath, entry.name)))
      .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
      .sort();
  }

  /** The other Python files beside this one. */
  function siblings(/** @type {string} */ file) {
    const beside = path.posix.dirname(file);
    return fs
      .readdirSync(path.join(root, beside))
      .filter((name) => name.endsWith(".py"))
      .map((name) => path.posix.join(beside, name))
      .filter((other) => other !== file);
  }

  /** The Python files beside this one that it imports. */
  function localImports(/** @type {string} */ file, code = file.endsWith(".py") ? read(file) : "") {
    if (!file.endsWith(".py")) return [];
    const modules = [...code.matchAll(/^\s*(?:from|import)\s+(\w+)/gm)].map((match) => `${match[1]}.py`);
    return siblings(file).filter((other) => modules.includes(path.posix.basename(other)));
  }

  /** @param {string} file @param {string} output @param {string} input @param {string} code */
  function fingerprint(file, output, input, code) {
    const files = new Map([[file, code]]);
    for (const [name, text] of files) {
      for (const other of localImports(name, text)) if (!files.has(other)) files.set(other, read(other));
    }
    const hash = createHash("sha256");
    for (const name of [...files.keys()].sort()) hash.update(`${name}\0${files.get(name)}\0`);
    return hash.update(input).update(output).digest("hex").slice(0, 16);
  }

  /**
   * What the file printed when it was last run, or null if anything changed since.
   *
   * @param {string} file
   * @param {string} [input] text the file read, if any
   */
  function savedOutput(file, input = "", code = read(file)) {
    if (!fs.existsSync(path.join(root, `${file}.out`))) return null;
    const [first, ...lines] = read(`${file}.out`).split("\n");
    const output = lines.join("\n");
    return first.endsWith(` ${fingerprint(file, output, input, code)}`) ? output : null;
  }

  /** Stands for the file, those it imports and its output, or null if anything changed since it was run. */
  function fingerprintOf(/** @type {string} */ file) {
    return savedOutput(file) === null ? null : (read(`${file}.out`).split("\n")[0].split(" ").at(-1) ?? null);
  }

  /** The text of every file beside this one that it needs, by name. */
  function beside(/** @type {string} */ file) {
    const files = new Set([file]);
    for (const name of files) for (const other of localImports(name)) files.add(other);
    files.delete(file);
    return Object.fromEntries([...files].map((name) => [path.posix.basename(name), read(name)]));
  }

  /** @param {string} file @param {string} output @param {string} [input] */
  function saveOutput(file, output, input = "") {
    const header = `# Saved by "${command}". Do not edit. ${fingerprint(file, output, input, read(file))}`;
    fs.writeFileSync(path.join(root, `${file}.out`), `${header}\n${output}\n`);
  }

  return { read, list, siblings, localImports, beside, savedOutput, fingerprintOf, saveOutput };
}
