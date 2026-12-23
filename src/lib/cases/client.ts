import type { Report } from "./check-model.ts";
import type { StudyName } from "./studies.ts";

/** Tests a typed model against a case in a worker. The first call downloads HiGHS. */

export type Request = { study: StudyName; text: string };
export type Reply = { type: "checked"; report: Report } | { type: "error"; message: string };

let worker: Worker | null = null;

export function check(request: Request, onReply: (reply: Reply) => void): { stop: () => void } {
  // A test cannot be interrupted from outside, so an unfinished one goes with its worker
  const current = (worker ??= new Worker("/workers/cases/worker.js", { type: "module" }));
  const end = () => {
    current.terminate();
    if (worker === current) worker = null;
  };
  current.onmessage = ({ data }: MessageEvent<Reply>) => {
    if (data.type === "error") end();
    onReply(data);
  };
  current.onerror = (event) => {
    event.preventDefault();
    end();
    onReply({ type: "error", message: "The solver could not be loaded. Check your connection and try again." });
  };
  current.postMessage(request);
  return { stop: end };
}
