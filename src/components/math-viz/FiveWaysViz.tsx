"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Choice } from "@/components/kit/Controls";
import { Remark, Widget } from "@/components/kit/Widget";
import { type Library, LISTINGS, type Part, PARTS } from "@/lib/or/five-ways";

const NAMES: Record<Library, string> = { pulp: "PuLP", pyomo: "Pyomo", scipy: "SciPy", highspy: "highspy", cvxpy: "CVXPY" };
const WORDS: Record<Part, string | Record<Library, string>> = {
  data: { pulp: "Tables with names. The cost table also says which routes exist.", pyomo: "Tables with names. Pyomo can use them as sets directly.", highspy: "Tables with names, as in PuLP.", scipy: "Arrays. The order of the names is a promise that you must keep yourself.", cvxpy: "Arrays, as in SciPy." },
  variables: { pulp: "One variable for each route. Without the lower bound, amounts could be negative.", pyomo: "The kind of number is written with the variable: zero or more.", scipy: "There are no variables, only columns. This comment is all that says which one is which.", highspy: "Each variable gets its factor in the goal at once.", cvxpy: "A whole table of variables in one line." },
  goal: { pulp: "What you add first without a comparison is the goal.", pyomo: "An expression over all routes. To minimize is the default.", scipy: "The first argument. SciPy always minimizes.", highspy: "The factors came with the variables. Here only the direction is left to say.", cvxpy: "Cell times cell, then the sum." },
  limits: { pulp: "One loop for the depots and one for the shops. Give each limit a name.", pyomo: "A rule is called once for each member of the set.", scipy: "Two patterns of ones. SciPy knows only “at most”, so the rows of the shops change their signs.", highspy: "Like PuLP. Keep what comes back, because you need it for the price.", cvxpy: "One line for all depots, and one for all shops." },
  solve: "Call the engine, then check the status before you read anything.",
  read: "Print only what is not zero. In a large plan, almost everything is.",
  prices: { pulp: "Called pi. South has −1: one more unit in the south changes the cost by −1.", pyomo: "You must ask for the prices before you solve.", scipy: "The shops have −4, −4 and −9, because their rows changed the signs.", highspy: "Same signs as in PuLP.", cvxpy: "Never negative. They only say how much a limit hurts." },
};
const START = { library: "pulp" as Library, part: "variables" as Part };

export function FiveWaysViz() {
  const [{ library, part }, set] = useState(START);
  const words = WORDS[part];

  return (
    <Widget
      title="One model, five libraries"
      about="Two depots supply three shops at the lowest cost. Choose a part of the model, and find it in each library."
      result={NAMES[library]}
      onReset={() => set(START)}
      tries={[
        "Choose “limits” and go through all five libraries. In which two are there no loops?",
        "Choose “prices”. The same shop has 4 in four libraries and −4 in one. Find the reason in the limits.",
        "Imagine that a new shop is added. Which lines must change in PuLP, and which in SciPy?",
      ]}
    >
      <Choice label="Library" value={library} options={NAMES} onChange={(value) => set({ library: value, part })} />
      <Choice label="Part of the model" value={part} options={PARTS} onChange={(value) => set({ library, part: value })} />
      <Remark>{typeof words === "string" ? words : words[library]}</Remark>
      <pre tabIndex={0} aria-label={`The program for ${NAMES[library]}`} className="overflow-x-auto border border-hairline py-2 text-xs leading-relaxed">
        <code className="block w-max min-w-full font-mono">
          {LISTINGS[library].map(([name, line], i) => (
            <span key={i} className={clsx("block border-l-4 px-3", name === part ? "border-[#f47230] bg-[#f47230]/20 font-semibold text-ink dark:border-[#e76624] dark:bg-[#e76624]/30" : "border-transparent text-muted")}>{line || " "}</span>
          ))}
        </code>
      </pre>
    </Widget>
  );
}
