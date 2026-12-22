import { savedRuns } from "./saved-runs.mjs";

/**
 * The numbers printed in the book. verify/<chapter slug>.py works out every number in that
 * chapter; verify/book.py explains how. The chapter's text is part of the fingerprint, so a
 * change to the text, the script or anything it imports means checking again.
 */
export const verification = savedRuns("verify", "npm run verify");

const lines = (/** @type {string} */ raw) => raw.replace(/\r\n/g, "\n");

/** What the last check of a chapter found, or null if anything changed since. */
export function savedCheck(/** @type {string} */ slug, /** @type {string} */ raw) {
  return verification.savedOutput(`${slug}.py`, lines(raw));
}

/** @param {string} slug @param {string} raw @param {string} output */
export function saveCheck(slug, raw, output) {
  verification.saveOutput(`${slug}.py`, output, lines(raw));
}
