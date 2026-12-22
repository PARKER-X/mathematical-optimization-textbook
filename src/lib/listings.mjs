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
