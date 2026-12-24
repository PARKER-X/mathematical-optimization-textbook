"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { LpPicture, PlanDot } from "@/components/kit/LpPicture";
import { ORANGE } from "@/components/kit/Plot";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { AtStep, Steps } from "@/components/kit/Steps";
import { Columns, Widget } from "@/components/kit/Widget";
import { explainStep } from "@/lib/or/explain";
import { ZERO } from "@/lib/or/fraction";
import { show, showConstraint, showName, showPoint } from "@/lib/or/notation";
import { type LinearProgram, planOf, simplex, type Solution } from "@/lib/or/simplex";

const CLINIC = "min 200x1 + 300x2; x1 + x2 >= 6; x1 <= 4";

const PRESETS: Preset[] = [
  { label: "Clinic", text: CLINIC },
  { label: "Dough", text: "min 5x1 + 2x2; x1 + x2 >= 4; 2x1 + x2 = 6" },
  { label: "Six nurses, four beds", text: "min 200x1 + 300x2; x1 + x2 >= 6; x1 + x2 <= 4" },
  { label: "Two promises", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80; x1 >= 10; x2 >= 25" },
  { label: "A row too many", text: "min 4x1 + 6x2 + 5x3 + 3x4; x1 + x2 = 100; x3 + x4 = 80; x1 + x3 = 90; x2 + x4 = 90" },
];

/** Phase one from outside the region to its first corner, with what is still missing in each limit, and then phase two. */
export function PhaseOneViz({ problem: initial = CLINIC }: { problem?: string }) {
  const { text, problem, error, start, edit } = useProblem(initial, { variables: [1, 4], constraints: 5 });
  const [step, setStep] = useState(0);
  const solution = useMemo(() => problem && simplex(problem), [problem]);
  if (!problem || !solution) throw new Error(`PhaseOneViz cannot read its problem: ${start}`);
  const last = solution.steps.length - 1;
  const at = Math.min(step, last);
  const first = solution.steps.findIndex(({ phase }) => phase === 2);

  return (
    <Widget
      title="From outside to the first corner"
      about="Phase one starts by doing nothing and counts what is missing. Each step makes the total smaller, until nothing is missing or it cannot get smaller."
      result={solution.status === "infeasible" ? `At least ${show(solution.steps[last].value)} missing` : first > 0 ? `First corner after ${first - 1} ${first === 2 ? "step" : "steps"}` : "Nothing was missing"}
      onReset={() => { edit(start); setStep(0); }}
      tries={[
        "Step through the clinic. The orange path begins outside the region and enters it at a corner.",
        "Choose “Six nurses, four beds”. The path stops outside, and the last step gives the proof that no plan exists.",
        "Choose “A row too many” and go to the end of phase one. One missing amount is zero but still in the basis, because its row repeats the others.",
        "Change the costs in your problem. Phase one does not look at them, so its steps stay the same.",
      ]}
    >
      <AtStep step={at} last={last}>
        {(step) => (
          <Columns>
            {problem.names.length === 2 ? (
              <LpPicture
                problem={problem}
                label={`The region and the path so far, which is at ${showPoint(planOf(solution.steps[step], 2))}.`}
                lines={problem.constraints.map((one) => showConstraint(one, problem.names))}
              >
                {(scale) => {
                  const visited = solution.steps.slice(0, step + 1).map((one) => planOf(one, 2));
                  return (
                    <>
                      <polyline points={scale.path(visited)} strokeWidth={3} strokeLinejoin="round" className={clsx("fill-none", ORANGE)} />
                      {visited.slice(0, -1).map((point, i) => <circle key={i} cx={scale.x(point[0].toNumber())} cy={scale.y(point[1].toNumber())} r={4} strokeWidth={1.5} className={clsx("fill-surface", ORANGE)} />)}
                      <PlanDot scale={scale} at={visited[step]} label={showPoint(visited[step])} />
                    </>
                  );
                }}
              </LpPicture>
            ) : (
              <p className="self-center font-mono text-sm text-ink">{problem.names.map((name, j) => <span key={name} className="block">{showName(name)} = {show(planOf(solution.steps[step], problem.names.length)[j])}</span>)}</p>
            )}
            <Missing problem={problem} solution={solution} step={step} />
          </Columns>
        )}
      </AtStep>
      <Steps
        step={at}
        last={last}
        onStep={setStep}
        explain={(step) => (
          <>
            <p className="font-mono text-xs font-semibold">{solution.steps[step].phase === 1 ? `Phase one: ${show(solution.steps[step].value)} missing in all` : `Phase two: Z = ${show(solution.steps[step].value)}`}</p>
            <p>{explainStep(problem, solution, step)}</p>
          </>
        )}
      />
      <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={(value) => { edit(value); setStep(0); }} />
    </Widget>
  );
}

/** One bar for each artificial variable */
function Missing({ problem, solution: { columns, steps }, step }: { problem: LinearProgram; solution: Solution; step: number }) {
  const { basis, rhs, phase, value: total } = steps[step];
  const artificial = columns.flatMap(({ kind, name }, j) => (kind === "artificial" ? [{ j, name, row: Number(name.slice(1)) - 1 }] : []));
  if (artificial.length === 0) return <p className="self-center text-[13px] text-ink">Doing nothing satisfies every limit here, so there is nothing for phase one to do.</p>;
  return (
    <div className="space-y-3 self-center text-xs text-ink">
      <p className="font-semibold">What is missing</p>
      {artificial.map(({ j, name, row }) => {
        const value = basis.includes(j) ? rhs[basis.indexOf(j)] : ZERO;
        const all = problem.constraints[row].rhs.abs().toNumber();
        return (
          <div key={j}>
            <p className="flex justify-between gap-3">
              <span className="font-mono">{showConstraint(problem.constraints[row], problem.names)}</span>
              <span className="whitespace-nowrap font-mono font-semibold">{showName(name)} = {show(value)}</span>
            </p>
            <div className="mt-1 h-2.5 rounded-sm border border-hairline bg-paper">
              <div className="h-full bg-[#f47230] dark:bg-[#e76624]" style={{ width: `${all ? Math.min(100, (100 * value.toNumber()) / all) : 0}%` }} />
            </div>
            {value.sign === 0 && basis.includes(j) && (phase === 2 || total.sign === 0) && <p className="mt-1 text-muted">Still in the basis, at zero.</p>}
          </div>
        );
      })}
    </div>
  );
}
