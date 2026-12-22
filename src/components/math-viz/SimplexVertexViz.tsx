"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { explainStep } from "@/lib/or/explain";
import type { Fraction } from "@/lib/or/fraction";
import { show, showName, showPoint } from "@/lib/or/notation";
import { type LinearProgram, planOf, type Rule, simplex, type Solution } from "@/lib/or/simplex";
import { LpPicture, OBJECTIVE, PATH, PlanDot, type Scale } from "./LpPicture";
import { type Preset, ProblemEditor, useProblem } from "./ProblemEditor";
import { Stepper } from "./Stepper";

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
  const at = Math.min(step, solution.steps.length - 1);
  const now = solution.steps[at];
  const plan = planOf(now, problem.names.length);

  return (
    <div className="not-prose my-7 space-y-4 rounded-xl border border-hairline bg-surface p-4 sm:p-5">
      <div>
        <h4 className="text-sm font-semibold text-ink">The simplex method, step by step</h4>
        <p className="text-xs text-muted">Change the problem and watch the method walk from corner to corner. All numbers are exact.</p>
      </div>

      <div className="grid gap-5 md:grid-cols-[1.35fr_1fr]">
        <div className="space-y-3 md:order-last">
          <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={(value) => { edit(value); setStep(0); }} />
          <label className="flex flex-wrap items-center gap-2 text-xs text-ink">
            Column that enters
            <select
              value={rule}
              onChange={(event) => { setRule(event.target.value as Rule); setStep(0); }}
              className="rounded border border-hairline bg-paper px-2 py-1 text-xs"
            >
              <option value="largest">largest reduced cost (Dantzig)</option>
              <option value="first">first that improves (Bland)</option>
            </select>
          </label>
        </div>
        {problem.names.length === 2 ? (
          <LpPicture
            problem={problem}
            label={`The feasible region and the steps so far. The method is at ${showPoint(plan)}.`}
            lines={problem.constraints.map(({ relation }, i) => (relation === "=" ? null : `${showName(`${relation === "<=" ? "s" : "e"}${i + 1}`)} = 0`))}
          >
            {(scale) => <Walk scale={scale} problem={problem} solution={solution} step={at} />}
          </LpPicture>
        ) : (
          <p className="self-center rounded-md bg-[var(--bg-subtle)] p-4 text-xs text-muted">
            With {problem.names.length} variables there is no flat picture. The tableau below works the same way.
          </p>
        )}
      </div>

      <Stepper step={at} last={solution.steps.length - 1} onStep={setStep} />
      <div aria-live="polite" className="space-y-1 text-[13px] leading-relaxed text-ink">
        <p className="font-mono text-xs font-semibold">
          {now.phase === 1 ? `Phase one: W = ${show(now.value)}` : `Z = ${show(now.value)}`} at {problem.names.length > 1 ? `(${problem.names.map(showName).join(", ")})` : showName(problem.names[0])} = {problem.names.length > 1 ? showPoint(plan) : show(plan[0])}
        </p>
        <p>{explainStep(problem, solution, at)}</p>
      </div>
      <Tableau problem={problem} solution={solution} step={at} />
    </div>
  );
}

function Walk({ scale, problem, solution, step }: { scale: Scale; problem: LinearProgram; solution: Solution; step: number }) {
  const { phase, value, move } = solution.steps[step];
  const visited = solution.steps.slice(0, step + 1).map((one) => planOf(one, 2));
  const here = visited[step];
  const objective = phase === 2 ? scale.line(problem.objective, value) : [];
  return (
    <>
      {objective.length === 2 && <polyline points={scale.path(objective)} strokeWidth={1.5} className={OBJECTIVE} />}
      <polyline points={scale.path(visited)} strokeWidth={3} strokeLinejoin="round" className={clsx("fill-none", PATH)} />
      {move.kind === "unbounded" && (
        <polyline points={scale.path([here, edgeOfView(scale, here, solution.direction!)])} strokeWidth={3} strokeDasharray="2 6" strokeLinecap="round" className={PATH} />
      )}
      {visited.slice(0, -1).map((point, i) => (
        <circle key={i} cx={scale.x(point[0].toNumber())} cy={scale.y(point[1].toNumber())} r={4} strokeWidth={1.5} className={clsx("fill-surface", PATH)} />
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
    <div className="space-y-1.5">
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
