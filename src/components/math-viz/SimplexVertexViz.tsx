"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { Choice } from "@/components/kit/Controls";
import { LpPicture, PlanDot, type Scale } from "@/components/kit/LpPicture";
import { DASHED_INK, ORANGE } from "@/components/kit/Plot";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { AtStep, Steps } from "@/components/kit/Steps";
import { Columns, Widget } from "@/components/kit/Widget";
import { explainStep } from "@/lib/or/explain";
import type { Fraction } from "@/lib/or/fraction";
import { show, showName, showPoint } from "@/lib/or/notation";
import { type LinearProgram, planOf, type Rule, simplex, type Solution } from "@/lib/or/simplex";

const WORKSHOP = "max 40x1 + 30x2; 2x1 + x2 <= 10; x1 + 2x2 <= 11";

const PRESETS: Preset[] = [
  { label: "Workshop", text: WORKSHOP },
  { label: "Two best corners", text: "max 40x1 + 20x2; 2x1 + x2 <= 10; x1 + 2x2 <= 11" },
  { label: "Step of length zero", text: "max 3x1 + 2x2; x1 <= 4; x1 + x2 <= 4; 2x1 + x2 <= 8" },
  { label: "Unbounded", text: "max 2x1 + x2; x1 - 2x2 <= 2; -x1 + x2 <= 3" },
  { label: "Two phases", text: "min 2x1 + 3x2; x1 + x2 >= 4; x1 + 3x2 >= 6" },
  { label: "Impossible", text: "max 40x1 + 30x2; 2x1 + x2 <= 10; x1 >= 6" },
  { label: "Three variables", text: "max 5x1 + 4x2 + 3x3; 2x1 + 3x2 + x3 <= 5; 4x1 + x2 + 2x3 <= 11; 3x1 + 4x2 + 2x3 <= 8" },
  { label: "Cycling", text: "max 10x1 - 57x2 - 9x3 - 24x4; 0.5x1 - 5.5x2 - 2.5x3 + 9x4 <= 0; 0.5x1 - 1.5x2 - 0.5x3 + x4 <= 0; x1 <= 1" },
];

/** The simplex method on the reader's own problem, in exact fractions: picture, tableau and reason in step. */
export function SimplexVertexViz({ problem: initial = WORKSHOP }: { problem?: string }) {
  const { text, problem, error, start, edit } = useProblem(initial, { variables: [1, 6], constraints: 8 });
  const [rule, setRule] = useState<Rule>("largest");
  const [step, setStep] = useState(0);
  const solution = useMemo(() => problem && simplex(problem, rule), [problem, rule]);

  if (!problem || !solution) throw new Error(`SimplexVertexViz cannot read its problem: ${start}`);
  const last = solution.steps.length - 1;
  const at = Math.min(step, last);

  return (
    <Widget
      title="The simplex method, step by step"
      about="Change the problem and watch the method walk from corner to corner. All numbers are exact."
      tries={[
        "Type your own problem, or change one number in this one and step through it again.",
        "Choose “Step of length zero”. In the second step the basis changes, but the point stays where it is.",
        "Choose “Cycling” and go to the end: the method would go round for ever. Then switch to Bland's rule, which reaches the optimum.",
      ]}
    >
      <Columns>
        <div className="space-y-3 md:order-last print:order-last">
          <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={(value) => { edit(value); setStep(0); }} />
          <Choice
            label="Which column enters?"
            value={rule}
            options={{ largest: "Largest reduced cost (Dantzig)", first: "First that improves (Bland)" }}
            onChange={(value: Rule) => { setRule(value); setStep(0); }}
          />
        </div>
        {problem.names.length === 2 ? (
          <AtStep step={at} last={last}>
            {(step) => (
              <LpPicture
                problem={problem}
                label={`The feasible region and the steps so far. The method is at ${showPoint(planOf(solution.steps[step], 2))}.`}
                lines={problem.constraints.map(({ relation }, i) => (relation === "=" ? null : `${showName(`${relation === "<=" ? "s" : "e"}${i + 1}`)} = 0`))}
              >
                {(scale) => <Walk scale={scale} problem={problem} solution={solution} step={step} />}
              </LpPicture>
            )}
          </AtStep>
        ) : (
          <p className="self-center rounded-md bg-[var(--bg-subtle)] p-4 text-xs text-muted">
            With {problem.names.length} variables there is no flat picture. The tableau below works the same way.
          </p>
        )}
      </Columns>

      <Steps
        step={at}
        last={last}
        onStep={setStep}
        explain={(step) => (
          <>
            <p className="font-mono text-xs font-semibold">{where(problem, solution, step)}</p>
            <p>{explainStep(problem, solution, step)}</p>
          </>
        )}
      />
      <AtStep step={at} last={last}>{(step) => <Tableau problem={problem} solution={solution} step={step} />}</AtStep>
    </Widget>
  );
}

function where({ names }: LinearProgram, { steps }: Solution, step: number) {
  const { phase, value } = steps[step];
  const plan = planOf(steps[step], names.length);
  const goal = phase === 1 ? `Phase one: W = ${show(value)}` : `Z = ${show(value)}`;
  return names.length === 1 ? `${goal} at ${showName(names[0])} = ${show(plan[0])}` : `${goal} at (${names.map(showName).join(", ")}) = ${showPoint(plan)}`;
}

function Walk({ scale, problem, solution, step }: { scale: Scale; problem: LinearProgram; solution: Solution; step: number }) {
  const { phase, value, move } = solution.steps[step];
  const visited = solution.steps.slice(0, step + 1).map((one) => planOf(one, 2));
  const here = visited[step];
  const objective = phase === 2 ? scale.line(problem.objective, value) : [];
  return (
    <>
      {objective.length === 2 && <polyline points={scale.path(objective)} strokeWidth={1.5} className={DASHED_INK} />}
      <polyline points={scale.path(visited)} strokeWidth={3} strokeLinejoin="round" className={clsx("fill-none", ORANGE)} />
      {move.kind === "unbounded" && (
        <polyline points={scale.path([here, edgeOfView(scale, here, solution.direction!)])} strokeWidth={3} strokeDasharray="2 6" strokeLinecap="round" className={ORANGE} />
      )}
      {visited.slice(0, -1).map((point, i) => (
        <circle key={i} cx={scale.x(point[0].toNumber())} cy={scale.y(point[1].toNumber())} r={4} strokeWidth={1.5} className={clsx("fill-surface", ORANGE)} />
      ))}
      <PlanDot scale={scale} at={here} label={showPoint(here)} />
    </>
  );
}

function edgeOfView(scale: Scale, from: Fraction[], direction: Fraction[]) {
  const steps = direction.flatMap((d, axis) =>
    d.sign > 0 ? [((axis === 0 ? scale.width : scale.height) - from[axis].toNumber()) / d.toNumber()] : []
  );
  const length = Math.min(...steps).toPrecision(6);
  return from.map((value, axis) => value.plus(direction[axis].times(Number(length))));
}

/** Laid out as in the text: the objective row holds the reduced costs with their signs turned round. */
function Tableau({ problem, solution, step }: { problem: LinearProgram; solution: Solution; step: number }) {
  const { columns, steps } = solution;
  const { phase, basis, rows, rhs, reducedCosts, value, move } = steps[step];
  const entering = "entering" in move ? move.entering : -1;
  const leaving = "leaving" in move ? move.leaving : -1;
  const ratios = move.kind === "pivot" ? move.ratios : [];
  const improves = phase === 2 && problem.goal === "max" ? "negative" : "positive";
  const cell = "px-2.5 py-1.5 text-right";
  const chosen = "bg-[#f47230]/15 dark:bg-[#e76624]/20";

  return (
    <div className="space-y-1.5 print:break-inside-avoid">
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Tableau of this step">
        <table className="w-full min-w-max border-collapse font-mono text-xs text-ink">
          <thead>
            <tr className="border-b border-[var(--border-color)] align-bottom">
              <th scope="col" className="px-2.5 py-1.5 text-left">Basic</th>
              {columns.map(({ name }, j) => (
                <th key={j} scope="col" className={clsx(cell, j === entering && chosen)}>
                  {j === entering && <span className="block font-sans text-[10px] font-semibold">enters ↓</span>}
                  {showName(name)}
                </th>
              ))}
              <th scope="col" className={clsx(cell, "border-l border-hairline")}>RHS</th>
              <th scope="col" className={cell}>Ratio</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-hairline">
              <th scope="row" className="px-2.5 py-1.5 text-left">{phase === 1 ? "W" : "Z"}</th>
              {reducedCosts.map((cost, j) => (
                <td key={j} className={clsx(cell, j === entering && chosen)}>{show(cost.negated())}</td>
              ))}
              <td className={clsx(cell, "border-l border-hairline font-semibold")}>{show(value)}</td>
              <td className={clsx(cell, "text-muted")}>–</td>
            </tr>
            {rows.map((row, i) => (
              <tr key={i} className={clsx("border-b border-hairline", i === leaving && chosen)}>
                <th scope="row" className="px-2.5 py-1.5 text-left">{showName(columns[basis[i]].name)}</th>
                {row.map((entry, j) => (
                  <td key={j} className={clsx(cell, j === entering && i !== leaving && chosen, j === entering && i === leaving && "font-bold underline underline-offset-4")}>
                    {show(entry)}
                  </td>
                ))}
                <td className={clsx(cell, "border-l border-hairline font-semibold")}>{show(rhs[i])}</td>
                <td className={cell}>
                  {ratios[i] ? show(ratios[i]) : <span className="text-muted">–</span>}
                  {i === leaving && <span className="ml-1.5 font-sans text-[10px] font-semibold">← leaves</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-muted">
        A {improves} number in the {phase === 1 ? "W" : "Z"} row marks a column that would {phase === 1 ? "bring W, the sum of the artificial variables, down" : "improve Z"}.
      </p>
    </div>
  );
}
