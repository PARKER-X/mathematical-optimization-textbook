import { solveModel } from "../solver/highs.ts";
import { loadSolver } from "../solver/load.ts";
import { checkModel } from "./check-model.ts";
import type { Reply, Request } from "./client.ts";
import { studyOf } from "./studies.ts";

const reply = (message: Reply) => self.postMessage(message);

self.onmessage = async ({ data: { study, text } }: MessageEvent<Request>) => {
  try {
    const highs = await loadSolver();
    reply({ type: "checked", report: checkModel((model) => solveModel(highs, model, { seconds: 10 }), studyOf(study), text) });
  } catch (error) {
    reply({ type: "error", message: `The test stopped with an error. Details: ${error instanceof Error ? error.message : error}` });
  }
};
