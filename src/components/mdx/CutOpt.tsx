import React from "react";
import fs from "fs";
import path from "path";
import loadHighs from "highs";
import { SIX_GATES } from "../../../code/four-shippable-or-micro-saas-blueprints/cutopt/frontend/src/example";
import { CutOptApp } from "@/components/widgets";
import { fullCuts, modelOf, planFrom } from "@/lib/cutting/plan";
import { solveModel } from "@/lib/solver/highs";

const STYLES = "code/four-shippable-or-micro-saas-blueprints/cutopt/frontend/src/app.css";

/** The app's own style sheet, fitted to a column of a page instead of a whole window */
function styles(): string {
  const css = fs.readFileSync(path.join(process.cwd(), STYLES), "utf-8").replaceAll(":root", ":host").replace("color-scheme: light dark;", "");
  return `${css}\n:host { display: block; background: none; font-size: 15px; }\n.editor { grid-template-columns: minmax(0, 1fr); gap: 1rem; }`;
}

/** The first order is planned when the site is built, so the page opens with a plan and prints it. */
export async function CutOptScreen() {
  const cuts = fullCuts(SIX_GATES)!;
  const plan = planFrom(SIX_GATES, cuts, solveModel(await loadHighs(), modelOf(SIX_GATES, cuts), { gap: 0 }));
  return <CutOptApp css={styles()} first={{ id: "here", name: "Six gates", job: SIX_GATES, plan, version: 1 }} />;
}
