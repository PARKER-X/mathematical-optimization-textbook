"use client";

import React, { useState } from "react";
import { Choice } from "@/components/kit/Controls";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { chooseTools, type Project } from "@/lib/or/tools";

const START: Project = { model: "straight", size: "usual", use: "study", pay: "no" };

export function ToolsViz() {
  const [project, set] = useState(START);
  const change = (part: Partial<Project>) => set({ ...project, ...part });
  const { language, engine, why, next, license } = chooseTools(project);

  return (
    <Widget
      title="Which tools for your project?"
      about="Describe the project. You get a language to write the model in, an engine that solves it, and the reasons. It is a first choice, and a test on your own data can change it."
      result={engine}
      onReset={() => set(START)}
      tries={[
        "Go through the six kinds of model. Which part changes more often, the language or the engine?",
        "Change only the size. What gets slow first with a large model?",
        "Say that you want to sell the program and can pay. Which question comes up that a student does not have?",
      ]}
    >
      <Columns>
        <div className="space-y-3">
          <Choice label="The model" value={project.model} options={{ straight: "straight formulas", whole: "straight, whole numbers", bowl: "one bowl", valleys: "many valleys", jobs: "jobs in an order", routes: "routes" }} onChange={(model) => change({ model })} />
          <Choice label="Size" value={project.size} options={{ usual: "up to some 10,000 variables", large: "far more" }} onChange={(size) => change({ size })} />
          <Choice label="What it is for" value={project.use} options={{ study: "learn or plan at work", sell: "a product to sell" }} onChange={(use) => change({ use })} />
          <Choice label="Money for a license" value={project.pay} options={{ no: "no", yes: "yes" }} onChange={(pay) => change({ pay })} />
        </div>
        <div className="space-y-3">
          <Facts items={[{ label: "Write it in", value: language }, { label: "Solve it with", value: engine }]} />
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink">{why.map((reason) => <li key={reason}>{reason}</li>)}</ul>
          <Remark><b>If this is not enough:</b> {next}</Remark>
          <Remark><b>License:</b> {license}</Remark>
        </div>
      </Columns>
    </Widget>
  );
}
