import loadHighs from "highs";
import { SolverView } from "@/components/widgets";
import { solveModel } from "@/lib/solver/highs";
import { readModel } from "@/lib/solver/read";

/**
 * A model that readers can change and solve with HiGHS. It is solved once when the site is built, so the page opens
 * with the answer, prints it, and downloads the solver only when a reader presses Solve.
 */
export async function SolverLab({ model: text }: { model: string }) {
  const start = text.split(/\s*;\s*/).filter(Boolean).join("\n");
  const result = readModel(start);
  if ("error" in result) throw new Error(`<SolverLab>: ${result.error}`);
  const { model } = result;
  return <SolverView start={start} model={model} solution={solveModel(await loadHighs(), model, { seconds: 10 })} />;
}
