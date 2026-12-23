"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { button, Choice, Slider } from "@/components/kit/Controls";
import { LpPicture, PlanDot, viewOf } from "@/components/kit/LpPicture";
import { DASHED_INK, ORANGE } from "@/components/kit/Plot";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { atBasis, equations, firstToRunOut, ratios } from "@/lib/or/basis";
import { Fraction, ZERO } from "@/lib/or/fraction";
import { show, showName, showPoint } from "@/lib/or/notation";
import { type LinearProgram, simplex } from "@/lib/or/simplex";

const WORKSHOP = "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80";

const PRESETS: Preset[] = [
  { label: "Two products", text: WORKSHOP },
  { label: "One more limit", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80; x1 + x2 <= 55" },
  { label: "Nothing in the way", text: "max 40x1 + 50x2; 2x1 - x2 <= 100; x1 - 2x2 <= 80" },
  { label: "Step of length zero", text: "max 40x1 + 50x2; x2 <= 40; 2x1 + x2 <= 100; x1 + 2x2 <= 80" },
];

/** The slider goes a quarter past the point where the first variable runs out, to show what is wrong there. */
const TO_THE_END = 20;
const TOO_FAR = 25;

/** Raise one variable from zero by hand, watch the others pay for it, and stop where the first one runs out. */
export function EdgeWalkViz({ problem: initial = WORKSHOP }: { problem?: string }) {
  const { text, problem, error, edit } = useProblem(initial, { variables: [2, 2], constraints: 6 });
  const start = useMemo(() => problem && firstCorner(problem), [problem]);
  /** The corners so far, as lists of basic variables. Empty for the first corner. */
  const [walked, setWalked] = useState<number[][]>([]);
  const [chosen, setChosen] = useState<number | null>(null);
  const [notch, setNotch] = useState(TO_THE_END / 2);

  const restart = () => {
    setWalked([]);
    setChosen(null);
    setNotch(TO_THE_END / 2);
  };
  const editor = <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={(value) => { edit(value); restart(); }} />;
  const frame = {
    title: "Walk along an edge",
    about: "Every corner has two variables at zero. Raise one of them and watch what the others pay for it.",
    tries: [
      "Drag past the point where the first variable runs out. The plan leaves the region, and the table shows which limit it breaks.",
      "Stop there, make it the new corner, and go on until no variable adds to Z. You have then carried out the simplex method by hand.",
      "Start again and raise the other variable first. The way is different, and the last corner is the same.",
    ],
  };
  if (!problem || !start) {
    return (
      <Widget {...frame}>
        {editor}
        <Remark>No plan satisfies all of these limits, so there is no corner to start from.</Remark>
      </Widget>
    );
  }

  const { all, names } = start;
  const bases = [start.basis, ...walked];
  const corner = atBasis(all, bases[bases.length - 1])!;
  const outside = names.map((_, j) => j).filter((j) => !corner.basis.includes(j));
  const best = outside.reduce((a, b) => (gain(problem, corner.reducedCosts[b]).compare(gain(problem, corner.reducedCosts[a])) > 0 ? b : a));
  const entering = chosen !== null && outside.includes(chosen) ? chosen : best;
  const cost = corner.reducedCosts[entering];
  const runsOut = ratios(corner, entering);
  const first = firstToRunOut(corner, entering);
  const limit = first === null ? null : runsOut[first]!;

  // Without a limit, or with one at zero, the slider still needs a length
  const view = viewOf(problem, 1.3);
  const length = limit && limit.sign > 0 ? limit : Fraction.of(Math.max(...view) / 2);
  const amount = length.times(notch).over(TO_THE_END);
  const now = corner.rhs.map((value, i) => value.minus(amount.times(corner.rows[i][entering])));
  const plan = [0, 1].map((j) => valueOf(j, corner.basis, now, entering, amount));
  const value = corner.value.plus(cost.times(amount));
  const broken = now.flatMap((value, i) => (value.sign < 0 ? [i] : []));
  const at = limit ? amount.compare(limit) : -1;
  const done = outside.every((j) => gain(problem, corner.reducedCosts[j]).sign <= 0);
  const name = (j: number) => showName(names[j]);
  const visited = bases.map((basis) => {
    const { rhs } = atBasis(all, basis)!;
    return [0, 1].map((j) => valueOf(j, basis, rhs));
  });

  return (
    <Widget {...frame} result={`Z = ${show(value)}`} onReset={() => { edit(initial.split(/\s*;\s*/).join("\n")); restart(); }}>
      <Columns>
        <div className="space-y-4 md:order-last print:order-last">
          <Choice
            label="Raise which variable from zero?"
            value={String(entering)}
            options={Object.fromEntries(outside.map((j) => [String(j), `${name(j)}: ${signed(corner.reducedCosts[j])} each`]))}
            onChange={(j) => { setChosen(Number(j)); setNotch(TO_THE_END / 2); }}
          />
          <Slider label={`Amount of ${name(entering)}`} value={notch} shown={show(amount)} min={0} max={TOO_FAR} onChange={setNotch} />
          <div className="flex flex-wrap gap-1.5 print:hidden">
            <button type="button" className={clsx(button, "disabled:opacity-40")} disabled={!limit || at === 0} onClick={() => setNotch(limit!.sign > 0 ? TO_THE_END : 0)}>
              Go to where {first === null ? "one runs out" : `${name(corner.basis[first])} runs out`}
            </button>
            <button
              type="button"
              className={clsx(button, "disabled:opacity-40")}
              disabled={at !== 0}
              onClick={() => { setWalked([...walked, corner.basis.map((j, i) => (i === first ? entering : j))]); setChosen(null); setNotch(0); }}
            >
              Make this the new corner
            </button>
            <button type="button" className={clsx(button, "disabled:opacity-40")} disabled={walked.length === 0} onClick={restart}>
              First corner
            </button>
          </div>
        </div>
        <LpPicture
          problem={problem}
          view={view}
          label={`The feasible region. The plan is ${showPoint(plan)}, ${broken.length > 0 ? "outside the region" : "inside the region"}.`}
          lines={problem.constraints.map(({ relation }, i) => (relation === "=" ? null : `${showName(`${relation === "<=" ? "s" : "e"}${i + 1}`)} = 0`))}
        >
          {(scale) => (
            <>
              <polyline points={scale.path(visited)} strokeWidth={3} strokeLinejoin="round" className={clsx("fill-none", ORANGE)} />
              <polyline points={scale.path([visited[visited.length - 1], plan])} strokeWidth={broken.length > 0 ? 1.5 : 3} className={broken.length > 0 ? DASHED_INK : ORANGE} />
              {visited.map((point, i) => (
                <circle key={i} cx={scale.x(point[0].toNumber())} cy={scale.y(point[1].toNumber())} r={4} strokeWidth={1.5} className={clsx("fill-surface", ORANGE)} />
              ))}
              <PlanDot scale={scale} at={plan} label={showPoint(plan)} />
            </>
          )}
        </LpPicture>
      </Columns>

      <div className="overflow-x-auto print:break-inside-avoid" tabIndex={0} role="group" aria-label="What the other variables do">
        <table className="w-full border-collapse text-xs text-ink">
          <thead>
            <tr className="border-b border-[var(--border-color)] text-left align-bottom">
              {["Variable", "At the corner", `For each ${name(entering)}`, "Runs out at", "Now"].map((head, i) => (
                <th key={head} scope="col" className={clsx("px-1.5 py-1.5 align-bottom sm:px-2.5", i > 0 && "text-right")}>{head}</th>
              ))}
            </tr>
          </thead>
          <tbody className="font-mono">
            {corner.basis.map((j, i) => (
              <tr key={j} className={clsx("border-b border-hairline", i === first && "bg-[#f47230]/15 dark:bg-[#e76624]/20")}>
                <th scope="row" className="px-1.5 py-1.5 text-left sm:px-2.5">{name(j)}</th>
                <td className="px-1.5 py-1.5 sm:px-2.5 text-right">{show(corner.rhs[i])}</td>
                <td className="px-1.5 py-1.5 sm:px-2.5 text-right">{signed(corner.rows[i][entering].negated())}</td>
                <td className="px-1.5 py-1.5 sm:px-2.5 text-right">{runsOut[i] ? show(runsOut[i]) : <span className="font-sans text-muted">never</span>}</td>
                <td className={clsx("px-1.5 py-1.5 text-right sm:px-2.5 font-semibold", now[i].sign < 0 && "text-red-700 dark:text-red-400")}>{show(now[i])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div aria-live="polite"><Remark>{remark()}</Remark></div>

      {editor}
    </Widget>
  );

  function remark() {
    const worth = `Each unit of ${name(entering)} ${cost.sign === 0 ? "leaves Z as it is" : `${cost.sign > 0 ? "adds" : "takes"} ${show(cost.abs())} ${cost.sign > 0 ? "to" : "off"} Z`}.`;
    if (broken.length > 0) {
      const which = broken.map((i) => `${name(corner.basis[i])} = ${show(now[i])}`).join(" and ");
      return `Too far: ${which}, and no variable may be below zero. ${name(corner.basis[first!])} ran out first, at ${show(limit!)}, so this edge ends there.`;
    }
    if (done && amount.sign === 0) return `No variable at zero would improve Z from here, so ${showPoint(plan)} with Z = ${show(value)} is optimal. The simplex method stops.`;
    if (first === null) return `${worth} No other variable shrinks, so nothing ever stops it${gain(problem!, cost).sign > 0 ? ": this problem is unbounded." : "."}`;
    const leaving = name(corner.basis[first]);
    if (at === 0 && limit!.sign === 0) return `${worth} But ${leaving} is zero already, so there is no room at all. The new corner is the same point with ${name(entering)} in the place of ${leaving}.`;
    if (at === 0) return `${worth} Here ${leaving} runs out, and the plan stands on the next corner. ${name(entering)} takes the place of ${leaving} among the variables that are not zero.`;
    return `${worth} It can grow to ${show(limit!)}, where ${leaving} is the first to run out.`;
  }
}

/** The corner where the simplex method starts on the real objective, or null if there is no plan. */
function firstCorner(problem: LinearProgram) {
  const solution = simplex(problem);
  const step = solution.steps.find(({ phase }) => phase === 2);
  if (!step) return null;
  const real = solution.columns.map((_, j) => j).filter((j) => solution.columns[j].kind !== "artificial");
  if (step.basis.some((j) => !real.includes(j))) return null;
  const { A, b, costs } = equations(problem, solution);
  return {
    basis: step.basis,
    all: { A: A.map((row) => real.map((j) => row[j])), b, costs: real.map((j) => costs[j]) },
    names: real.map((j) => solution.columns[j].name),
  };
}

function valueOf(j: number, basis: number[], values: Fraction[], entering = -1, amount = ZERO) {
  if (j === entering) return amount;
  const row = basis.indexOf(j);
  return row < 0 ? ZERO : values[row];
}

/** Positive if it improves the objective. */
function gain({ goal }: LinearProgram, cost: Fraction) {
  return goal === "max" ? cost : cost.negated();
}

function signed(value: Fraction) {
  return `${value.sign > 0 ? "+" : ""}${show(value)}`;
}
