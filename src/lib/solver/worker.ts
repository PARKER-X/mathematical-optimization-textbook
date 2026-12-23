import type { Reply, Request } from "./client.ts";
import { solveModel } from "./highs.ts";
import { loadSolver } from "./load.ts";

const reply = (message: Reply) => self.postMessage(message);

self.onmessage = async ({ data: { model, seconds, gap } }: MessageEvent<Request>) => {
  try {
    const highs = await loadSolver();
    reply({ type: "ready" });
    reply({ type: "solved", solution: solveModel(highs, model, { seconds, gap, onProgress: (progress) => reply({ type: "progress", progress }) }) });
  } catch (error) {
    reply({ type: "error", message: `The solver stopped with an error. Details: ${error instanceof Error ? error.message : error}` });
  }
};
