import type { default as Load, Highs } from "highs";

let highs: Promise<Highs> | null = null;

/** HiGHS, for a worker. The download is 1.4 MB. */
export function loadSolver(): Promise<Highs> {
  // Put there by scripts/build-workers.mjs, with the .wasm file beside it
  highs ??= import(new URL("../highs/highs.mjs", import.meta.url).href).then(({ default: load }: { default: typeof Load }) => load());
  // A failed download is tried again next time
  highs.catch(() => (highs = null));
  return highs;
}
