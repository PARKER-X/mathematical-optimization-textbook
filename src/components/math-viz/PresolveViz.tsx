"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { AtStep, Steps } from "@/components/kit/Steps";
import { Facts, Remark, Widget } from "@/components/kit/Widget";
import { show, showConstraint, showName, showPoint, showSum } from "@/lib/or/notation";
import { asProblem, presolve, type Presolved, type Reduced } from "@/lib/or/presolve";
import { type LinearProgram, simplex } from "@/lib/or/simplex";

const FIRST = "max 40x1 + 50x2 + 30x3 - 5x4; 2x1 + x2 + x3 <= 100; x1 + 2x2 + x4 <= 80; x3 = 10; x1 + x2 + x3 + x4 <= 500";

const PRESETS: Preset[] = [
  { label: "Workshop with extras", text: FIRST },
  { label: "Nothing is left", text: "max 3x1 + 2x2 + 4x3; 2x1 <= 30; x1 + x2 + x3 <= 60; x3 = 5; x2 <= 20" },
  { label: "No plan", text: "max x1 + x2; x1 + x2 <= 10; x1 >= 4; x2 >= 7" },
  { label: "No limit", text: "max x1 + 2x2; x2 - x1 <= 4; x2 <= 10" },
];

const CHANGED = "rounded bg-[#f47230]/20 dark:bg-[#e76624]/30";

/** Makes the reader's problem smaller, one reduction at a time, and compares the answer with the full problem. */
export function PresolveViz() {
  const { text, problem, error, edit } = useProblem(FIRST, { variables: [1, 5], constraints: 6 });
  const [step, setStep] = useState(0);
  const found = useMemo(() => problem && { ...presolve(problem), full: simplex(problem) }, [problem]);

  const change = (to: string) => { edit(to); setStep(0); };
  const frame = {
    title: "Make the model smaller first",
    about: "Each step removes a row or a variable, or finds a better bound. None of them changes the best value.",
    tries: [
      "Step through the example. The row with 500 looks harmless, but it can go only after two better bounds have been found.",
      "Choose “Nothing is left”. Presolve finds the best plan alone, and the simplex method has nothing to do.",
      "Choose “No plan”. The contradiction is found by adding up bounds, without any step of the simplex method.",
      "Add a row to your problem that can never bind, such as x1 + x2 <= 9999, and watch it go.",
    ],
  };
  const editor = <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={change} />;
  if (!problem || !found) return <Widget {...frame}>{editor}</Widget>;

  const { start, steps, status, full } = found;
  const last = steps.length;
  const model = (step: number) => (step === 0 ? start : steps[step - 1].after);
  const end = model(last);
  const small = status === "infeasible" || status === "unbounded" ? null : simplex(asProblem(problem, end));
  const count = ({ rows, fixed }: Reduced) => [rows.filter(Boolean).length, fixed.filter((one) => !one).length];
  const [before, after] = [count(start), count(end)];

  return (
    <Widget {...frame} result={status === "infeasible" ? "No plan exists" : status === "unbounded" ? "No limit" : `${after[0]} of ${before[0]} rows left`} onReset={() => change(FIRST.split("; ").join("\n"))}>
      <AtStep step={Math.min(step, last)} last={last}>
        {(step) => <Model problem={problem} model={model(step)} before={step === 0 ? start : model(step - 1)} move={step === 0 ? null : steps[step - 1].move} />}
      </AtStep>
      <Steps step={Math.min(step, last)} last={last} onStep={setStep} explain={(step) => <p>{step === 0 ? "The problem as it is written. Every variable starts at zero and has no upper bound yet." : explain(problem, model(step - 1), steps[step - 1])}</p>} />
      <Facts
        items={[
          { label: "Rows", value: `${before[0]} → ${after[0]}` },
          { label: "Variables", value: `${before[1]} → ${after[1]}` },
          { label: "Best value, small model", value: small?.value && small.status === "optimal" ? show(small.value) : "none", note: small?.x && small.status === "optimal" ? `at ${showPoint(small.x)}` : undefined },
          { label: "Best value, full model", value: full.value && full.status === "optimal" ? show(full.value) : "none", note: full.x && full.status === "optimal" ? `at ${showPoint(full.x)}` : undefined },
        ]}
      />
      {status === "smaller" && last === 0 && <Remark>Nothing can be removed here. Every row and every variable is needed.</Remark>}
      {editor}
    </Widget>
  );
}

/** The rows, with the removed ones crossed out, and the bounds of each variable */
function Model({ problem, model, before, move }: { problem: LinearProgram; model: Reduced; before: Reduced; move: Presolved["steps"][number]["move"] | null }) {
  const { names, objective, goal, constraints } = problem;
  const row = move && "row" in move ? move.row : -1;
  const column = move && "column" in move ? move.column : -1;
  return (
    <div className="grid gap-4 sm:grid-cols-[1.5fr_1fr] print:grid-cols-[1.5fr_1fr] print:break-inside-avoid">
      <div className="overflow-x-auto font-mono text-[13px] text-ink" tabIndex={0} role="group" aria-label="The rows after this step">
        <p className="whitespace-nowrap py-0.5">{goal === "max" ? "Maximize" : "Minimize"} {showSum(objective, names)}</p>
        {constraints.map((given, i) => {
          const now = model.rows[i];
          return (
            <p key={i} className="whitespace-nowrap py-0.5 pl-4">
              {now ? (
                <span className={clsx("px-1", i === row && CHANGED)}>{showConstraint(now, names)}</span>
              ) : (
                <>
                  <s className={clsx("px-1", before.rows[i] ? CHANGED : "text-muted")}>{showConstraint(before.rows[i] ?? given, names)}</s>
                  <span className="sr-only"> (removed)</span>
                </>
              )}
            </p>
          );
        })}
      </div>
      <div className="font-mono text-[13px] text-ink" role="group" aria-label="The bounds after this step">
        {names.map((name, j) => (
          <p key={name} className="py-0.5">
            <span className={clsx("px-1", j === column && move?.kind !== "infeasible" && CHANGED)}>
              {model.fixed[j]
                ? `${showName(name)} = ${show(model.lower[j])}, done`
                : model.upper[j]
                  ? `${show(model.lower[j])} ≤ ${showName(name)} ≤ ${show(model.upper[j]!)}`
                  : `${showName(name)} ≥ ${show(model.lower[j])}`}
            </span>
          </p>
        ))}
      </div>
    </div>
  );
}

function explain(problem: LinearProgram, before: Reduced, { move, after }: Presolved["steps"][number]): string {
  const name = "column" in move ? showName(problem.names[move.column]) : "";
  const row = "row" in move ? before.rows[move.row]! : null;
  const line = row && showConstraint(row, problem.names);
  switch (move.kind) {
    case "bound":
      return `${line} contains only ${name}. So it is a bound and not a row. The bound is noted, and the row goes.`;
    case "redundant": {
      const { least, most } = move;
      if (row!.relation === "=") return `Within the bounds, the left side of ${line} can only be ${show(least!)}. The row is always true and goes.`;
      return row!.relation === "<="
        ? `Within the bounds, the left side of ${line} is never more than ${show(most!)}. The row can never be broken, so it goes.`
        : `Within the bounds, the left side of ${line} is never less than ${show(least!)}. The row can never be broken, so it goes.`;
    }
    case "tighter": {
      const bound = move.side === "upper" ? `at most ${show(after.upper[move.column]!)}` : `at least ${show(after.lower[move.column])}`;
      return `Look at ${line} and let all other variables help as much as they can. Even then ${name} is ${bound}. This bound was hidden in the row.`;
    }
    case "fixed":
      return `Both bounds of ${name} are ${show(after.lower[move.column])}. Put this number into every row, and the variable is gone.`;
    case "at lower":
      return `More ${name} does not help the objective, and less of it can break no row. So ${name} goes to its lower bound, ${show(after.lower[move.column])}.`;
    case "at upper":
      return `More ${name} helps the objective, and no row is in the way. So ${name} goes to its upper bound, ${show(after.upper[move.column]!)}.`;
    case "infeasible": {
      const { least, most } = move;
      const above = least && least.compare(row!.rhs) > 0 && row!.relation !== ">=";
      return `Within the bounds, the left side of ${line} is ${above ? `at least ${show(least!)}` : `at most ${show(most!)}`}. The row cannot be satisfied, so no plan exists.`;
    }
    case "unbounded":
      return `More ${name} helps the objective, no row is in the way, and there is no upper bound. If there is any plan at all, the value has no limit.`;
  }
}
