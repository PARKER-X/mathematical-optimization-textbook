import type { Listing } from "./session.ts";

/** Runs listings in a worker, one after another. All listings of a page share one Python, so only the first waits for it. */

export type Reply = { type: "stage"; stage: string } | { type: "output"; text: string; error: boolean } | { type: "end"; how: "finished" | "failed" } | { type: "error"; message: string };

export interface Run {
  /** Also ends when the reader stops it */
  ended: Promise<void>;
  stop: () => void;
}

let worker: Worker | null = null;
let last: Promise<void> = Promise.resolve();
let unfinished = 0;

export function runPython(listing: Listing, onReply: (reply: Reply) => void): Run {
  let end = () => {};
  let stopped = false;
  if (unfinished++ > 0) onReply({ type: "stage", stage: "Waiting for the listing before it" });
  const ended = last.then(
    () =>
      new Promise<void>((resolve) => {
        if (stopped) return resolve();
        const current = (worker ??= new Worker("/workers/python/worker.js", { type: "module" }));
        // Python cannot be interrupted from outside, so an unfinished run goes with its worker
        end = () => {
          current.terminate();
          if (worker === current) worker = null;
          resolve();
        };
        current.onmessage = ({ data }: MessageEvent<Reply>) => {
          onReply(data);
          if (data.type === "error") end();
          if (data.type === "end") {
            // From here on the worker belongs to the next run
            end = () => {};
            resolve();
          }
        };
        current.onerror = (event) => {
          event.preventDefault();
          onReply({ type: "error", message: "Python could not be started." });
          end();
        };
        current.postMessage(listing);
      })
  );
  last = ended.then(() => void unfinished--);
  return {
    ended,
    stop: () => {
      stopped = true;
      end();
    },
  };
}
