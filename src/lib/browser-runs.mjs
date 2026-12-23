import { createHash } from "crypto";
import fs from "fs";
import { listings } from "./listings.mjs";

/**
 * Which listings also run in a reader's browser, as tried by `npm run code`. A page shows a Run button only for
 * those. The record says what it was made with, so a change to a listing or to the way it is run is noticed.
 *
 * @typedef {object} BrowserRun
 * @property {string} of fingerprint of the listing and its output
 * @property {string[]} [needs] the packages it uses, if it runs
 * @property {string[]} [differs] lines that are not as in the saved output, for whoever reviews the change
 * @property {string} [cannot] why it does not run, in words for readers
 * @property {string} [error] the last line of the error, if there is no other reason
 */

const FILE = "src/data/browser-runs.json";

/** Everything besides the listing itself that its output in the browser depends on */
const MADE_WITH = ["src/lib/python/session.ts", "src/lib/python/pulp_highs.py", "src/lib/solver/highs.ts", "node_modules/highs/package.json"];

export function environment() {
  const hash = createHash("sha256");
  for (const file of MADE_WITH) hash.update(fs.readFileSync(file, "utf-8").replace(/\r\n/g, "\n"));
  return hash.digest("hex").slice(0, 16);
}

/** @returns {{ environment: string, listings: Record<string, BrowserRun> }} */
function read() {
  return fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf-8")) : { environment: "", listings: {} };
}

/** @type {ReturnType<typeof read> | null} */
let current = null;

/** The record of one listing, or null if it or anything it was tried with changed since. */
export function browserRun(/** @type {string} */ file) {
  if (!current) {
    current = read();
    if (current.environment !== environment()) current = { environment: "", listings: {} };
  }
  const run = current.listings[file];
  return run && run.of === listings.fingerprintOf(file) ? run : null;
}

/** Saves the records of every listing there is. */
export function saveBrowserRuns(/** @type {Map<string, BrowserRun>} */ runs) {
  const record = { environment: environment(), listings: Object.fromEntries([...runs].sort(([a], [b]) => (a < b ? -1 : 1))) };
  const text = `${JSON.stringify(record, null, 2)}\n`;
  if (!fs.existsSync(FILE) || fs.readFileSync(FILE, "utf-8").replace(/\r\n/g, "\n") !== text) fs.writeFileSync(FILE, text);
  current = null;
}
