import type { Model, Progress, Solution } from "./model.ts";

/** Solves a model in a worker, so the page keeps working. The first call downloads HiGHS. */

export type Request = { model: Model; seconds?: number; gap?: number };
export type Reply = { type: "ready" } | { type: "progress"; progress: Progress } | { type: "solved"; solution: Solution } | { type: "error"; message: string };

let worker: Worker | null = null;

export function solve(request: Request, onReply: (reply: Reply) => void): { stop: () => void } {
  // A solve cannot be interrupted from outside, so an unfinished one goes with its worker
  const current = (worker ??= new Worker("/workers/solver/worker.js", { type: "module" }));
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
