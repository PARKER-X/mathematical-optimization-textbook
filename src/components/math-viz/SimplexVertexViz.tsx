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
import { equations, matrixForm } from "@/lib/or/basis";
import { show, showName, showPoint, showSum } from "@/lib/or/notation";
import { type LinearProgram, planOf, type Rule, simplex, type Solution } from "@/lib/or/simplex";

const WORKSHOP = "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80";

const PRESETS: Preset[] = [
  { label: "Two products", text: WORKSHOP },
  { label: "Three products", text: "max 40x1 + 50x2 + 60x3; 2x1 + x2 + 2x3 <= 100; x1 + 2x2 + 2x3 <= 80; x1 + x3 <= 30" },
  { label: "Two best corners", text: "max 40x1 + 80x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80" },
  { label: "Unbounded", text: "max 40x1 + 50x2; 2x1 - x2 <= 100; x1 - 2x2 <= 80" },
  { label: "Overtime without a limit", text: "max 40x1 + 50x2 - 8u - 15v; 2x1 + x2 - u <= 100; x1 + 2x2 - v <= 80" },
  { label: "Step of length zero", text: "max 40x1 + 50x2; x2 <= 40; 2x1 + x2 <= 100; x1 + 2x2 <= 80" },
  { label: "Cycling", text: "max x1 - 2x2 - 2x4; 0.5x1 - 3.5x2 - 2x3 + 4x4 <= 0; 0.5x1 - x2 - 0.5x3 + 0.5x4 <= 0; x1 <= 1" },
  { label: "No corner to start from", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80; x1 + x2 >= 50" },
  { label: "Impossible", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 >= 60" },
];

type View = "equations" | "tableau" | "matrices";

/** The simplex method on the reader's own problem, in exact fractions: picture, tableau and reason in step. */
export function SimplexVertexViz({ problem: initial = WORKSHOP }: { problem?: string }) {
  const { text, problem, error, start, edit } = useProblem(initial, { variables: [1, 6], constraints: 8 });
  const [rule, setRule] = useState<Rule>("largest");
  const [view, setView] = useState<View>("tableau");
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
        "Show the same step as equations, as a tableau and as matrices. The numbers are the same three times.",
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
      <Choice
        label="Show this step as"
        value={view}
        options={{ equations: "Equations", tableau: "Tableau", matrices: "Matrices" }}
        onChange={setView}
      />
      <AtStep step={at} last={last}>
        {(step) => {
          const Shown = { equations: Equations, tableau: Tableau, matrices: Matrices }[view];
          return <Shown problem={problem} solution={solution} step={step} />;
        }}
      </AtStep>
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

interface StepProps {
  problem: LinearProgram;
  solution: Solution;
  step: number;
}

/** The basic variables and the objective, written with the variables that are zero. */
function Equations({ solution: { columns, steps }, step }: StepProps) {
  const { phase, basis, rows, rhs, reducedCosts, value } = steps[step];
  const outside = columns.map((_, j) => j).filter((j) => !basis.includes(j) && (phase === 1 || columns[j].kind !== "artificial"));
  const names = outside.map((j) => columns[j].name);
  const line = (name: string, start: Fraction, coefficients: Fraction[]) => {
    const rest = showSum(coefficients, names);
    const joined = rest === "0" ? "" : rest.startsWith("−") ? ` − ${rest.slice(1)}` : ` + ${rest}`;
    return { name, text: `${show(start)}${joined}` };
  };
  const lines = [
    line(phase === 1 ? "W" : "Z", value, outside.map((j) => reducedCosts[j])),
    ...basis.map((basic, i) => line(columns[basic].name, rhs[i], outside.map((j) => rows[i][j].negated()))),
  ];
  return (
    <div className="space-y-1.5 print:break-inside-avoid">
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Equations of this step">
        <table className="font-mono text-xs text-ink">
          <tbody>
            {lines.map(({ name, text }) => (
              <tr key={name} className="first:border-b first:border-hairline">
                <th scope="row" className="py-1.5 pr-2 text-right">{showName(name)}</th>
                <td className="whitespace-nowrap py-1.5">= {text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-muted">
        The variables on the right are all zero now, so the first number of each line is its present value.
      </p>
    </div>
  );
}

/** The same step worked out from the original data and the list of basic variables. */
function Matrices({ problem, solution, step }: StepProps) {
  const { columns, steps } = solution;
  const { phase, basis, move } = steps[step];
  const { B, inverse, rhs, prices, reducedCosts, rows } = matrixForm(problem, solution, steps[step]);
  const { b, costs } = equations(problem, solution, phase);
  const outside = columns.map((_, j) => j).filter((j) => !basis.includes(j) && (phase === 1 || columns[j].kind !== "artificial"));
  const names = basis.map((j) => showName(columns[j].name)).join(", ");
  const entering = move.kind === "pivot" || move.kind === "unbounded" ? move.entering : null;
  const column = (values: Fraction[]) => values.map((value) => [value]);
  const line = "flex flex-wrap items-center gap-x-2 gap-y-1";
  return (
    <div className="space-y-3 font-mono text-xs text-ink print:break-inside-avoid">
      <p className={line}>B = <Matrix rows={B} label="The basis matrix" /> with the columns of {names}</p>
      <p className={line}>B⁻¹ = <Matrix rows={inverse} label="Its inverse" /></p>
      <p className={line}>values: B⁻¹ b = B⁻¹ <Matrix rows={column(b)} label="The right-hand sides" /> = <Matrix rows={column(rhs)} label="The values of the basic variables" /></p>
      <p className={line}>prices: yᵀ = <Matrix rows={[basis.map((j) => costs[j])]} label="Their costs" /> B⁻¹ = <Matrix rows={[prices]} label="The prices" /></p>
      <p className={line}>
        reduced costs c̄ⱼ = cⱼ − yᵀAⱼ: {outside.map((j) => `${showName(columns[j].name)}: ${show(reducedCosts[j])}`).join(", ") || "none"}
      </p>
      {entering !== null && (
        <p className={line}>direction for {showName(columns[entering].name)}: d = B⁻¹Aⱼ = <Matrix rows={column(rows.map((row) => row[entering]))} label="The direction" /></p>
      )}
    </div>
  );
}

function Matrix({ rows, label }: { rows: Fraction[][]; label: string }) {
  return (
    <span role="img" aria-label={`${label}: ${rows.map((row) => row.map(show).join(", ")).join("; ")}`} className="inline-grid gap-x-3 rounded-sm border-x-[1.5px] border-ink px-1.5 py-0.5 text-right" style={{ gridTemplateColumns: `repeat(${rows[0]?.length ?? 1}, auto)` }}>
      {rows.flatMap((row, i) => row.map((value, j) => <span key={`${i} ${j}`}>{show(value)}</span>))}
    </span>
  );
}

/** Laid out as in the text: the objective row holds the reduced costs with their signs turned round. */
function Tableau({ problem, solution, step }: StepProps) {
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
