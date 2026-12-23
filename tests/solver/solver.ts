import loadHighs from "highs";
import { solveModel } from "../../src/lib/solver/highs.ts";
import type { Model, Options } from "../../src/lib/solver/model.ts";
import { readModel } from "../../src/lib/solver/read.ts";

const highs = await loadHighs();
export const version = highs.version.string;
export const solve = (model: Model, options?: Options) => solveModel(highs, model, options);

export function modelOf(text: string): Model {
  const result = readModel(text);
  if ("error" in result) throw new Error(result.error);
  return result.model;
}
