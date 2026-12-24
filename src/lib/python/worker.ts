import type { loadPyodide as Load } from "pyodide";
import { solveJson } from "../solver/highs.ts";
import { loadSolver } from "../solver/load.ts";
import type { Reply } from "./client.ts";
import { type Listing, PULP_ARCHIVE, PYODIDE_URL, PythonSession, shareSessions } from "./session.ts";

/** Enough for any listing. An endless loop that prints would fill the page otherwise. */
const MOST_OUTPUT = 100_000;

const reply = (message: Reply) => self.postMessage(message);
async function start() {
  reply({ type: "stage", stage: "Loading Python" });
  const { loadPyodide }: { loadPyodide: typeof Load } = await import(`${PYODIDE_URL}pyodide.mjs`);
  return new PythonSession(await loadPyodide({ indexURL: PYODIDE_URL }), async () => {
    const [response, highs] = await Promise.all([fetch(`/${PULP_ARCHIVE}`), loadSolver()]);
    if (!response.ok) throw new Error(`${PULP_ARCHIVE}: ${response.status}`);
    return { archive: await response.arrayBuffer(), solve: (model, seconds, gap) => solveJson(highs, model, seconds, gap) };
  });
}

const sessionFor = shareSessions(start);

self.onmessage = async ({ data: listing }: MessageEvent<Listing>) => {
  let printed = 0;
  try {
    const finished = await (await sessionFor(listing)).run(listing, {
      onStage: (stage) => reply({ type: "stage", stage }),
      onOutput: (text, error) => {
        if (printed > MOST_OUTPUT) return;
        printed += text.length;
        if (printed > MOST_OUTPUT) reply({ type: "error", message: "Stopped, because it printed too much." });
        else reply({ type: "output", text, error });
      },
    });
    reply({ type: "end", how: finished ? "finished" : "failed" });
  } catch (error) {
    // Python itself broke or could not be loaded. The page then drops this worker and the next run starts a new one.
    console.error(error);
    const crashed = error instanceof Error && "pyodide_fatal_error" in error;
    reply({
      type: "error",
      message: crashed ? "Python itself stopped working in the middle of this run. Press Run to start it again." : "Python or a package could not be loaded. Check your connection and try again.",
    });
  }
};
