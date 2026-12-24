"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { LpPicture, PlanDot, viewOf } from "@/components/kit/LpPicture";
import { DASHED_INK } from "@/components/kit/Plot";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { signed } from "@/lib/or/dual";
import { type Fraction, ONE, ZERO } from "@/lib/or/fraction";
import { show, showName, showPoint } from "@/lib/or/notation";
import type { LinearProgram } from "@/lib/or/simplex";
import { basicSolutions, countChoices, toStandardForm } from "@/lib/or/standard-form";

const WORKSHOP = "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80";

const PRESETS: Preset[] = [
  { label: "Workshop", text: WORKSHOP },
  { label: "Not enough pump casings", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80; x2 <= 10" },
  { label: "Three lines through one corner", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80; x1 + x2 <= 60" },
  { label: "Lines that never meet", text: "max 40x1 + 50x2; x1 + x2 <= 60; x1 + x2 >= 20; x1 <= 50" },
  { label: "No corner at all", text: "max 40x1 + 50x2; x1 + x2 <= 20; x1 >= 30" },
];

/** Each choice of basic variables is one row of the table and one point where two lines cross. */
export function BasisPickerViz({ problem: initial = WORKSHOP }: { problem?: string }) {
  const { text, problem, error, start, edit } = useProblem(initial, { variables: [2, 2], constraints: 4 });
  const [picked, setPicked] = useState(0);
  if (!problem) throw new Error(`BasisPickerViz cannot read its problem: ${start}`);

  // As it is written, with one more variable per limit. Lower limits stay limits here, so that every line is in the picture.
  const program = withSlacks(problem);
  const all = basicSolutions(program);
  const at = Math.min(picked, all.length - 1);
  const now = all[at];
  const outside = program.names.map((_, j) => j).filter((j) => !now.basis.includes(j));
  const feasible = all.filter((one) => one.feasible);
  const corners = new Set(feasible.map(({ x }) => x!.map(String).join(" "))).size;
  const best = feasible.length ? feasible.reduce((a, b) => ((b.value!.compare(a.value!) > 0) === (problem.goal === "max") && !b.value!.equals(a.value!) ? b : a)) : null;
  const names = (list: number[]) => list.map((j) => showName(program.names[j])).join(", ");

  // Room for the points outside the region too, but not for those far away
  const [width, height] = viewOf(problem);
  const seen = all.flatMap(({ x }) => (x ? [x.slice(0, 2).map((value) => value.toNumber())] : []));
  const view = [width, height].map((size, axis) => Number((Math.max(size, ...seen.map((point) => point[axis]).filter((value) => value <= 4.5 * size).map((value) => value * 1.08))).toPrecision(3))) as [number, number];

  const inView = (x: Fraction[]) => view.every((size, axis) => x[axis].sign >= 0 && x[axis].toNumber() <= size);

  return (
    <Widget
      title="Choose a basis, get a point"
      about="Pick a row. The variables that are not chosen are zero, and that fixes the point: it is where their two lines cross."
      result={`${feasible.length} of ${all.length} are feasible`}
      onReset={() => { edit(start); setPicked(0); }}
      tries={[
        "Go through all rows. The points that need a negative variable lie outside the region, and the others are exactly its corners.",
        "Choose “Three lines through one corner”. Several rows now give the same point, because there are more lines than needed.",
        "Choose “Lines that never meet”. For some pairs of zeros there is no point at all, so the other columns are not a basis.",
      ]}
    >
      <Columns>
        <LpPicture
          problem={problem}
          view={view}
          label={now.x ? `The region and the point ${showPoint(now.x.slice(0, 2))} where ${names(outside)} are zero.` : `The lines where ${names(outside)} are zero do not cross.`}
          lines={problem.constraints.map(({ relation }, i) => (relation === "=" ? null : `${showName(`${relation === "<=" ? "s" : "e"}${i + 1}`)} = 0`))}
        >
          {(scale) => (
            <>
              {outside.map((j) => {
                const { coefficients, rhs } = lineOf(problem, j);
                return <polyline key={j} points={scale.path(scale.line(coefficients, rhs))} strokeWidth={2.5} className={DASHED_INK} />;
              })}
              {all.map(({ x, feasible }, i) =>
                x && i !== at && inView(x) ? <circle key={i} cx={scale.x(x[0].toNumber())} cy={scale.y(x[1].toNumber())} r={4.5} strokeWidth={1.5} className={clsx("stroke-ink", feasible ? "fill-ink" : "fill-surface")} /> : null
              )}
              {now.x && inView(now.x) && <PlanDot scale={scale} at={now.x.slice(0, 2)} label={showPoint(now.x.slice(0, 2))} />}
            </>
          )}
        </LpPicture>
        <div className="max-h-80 overflow-auto print:max-h-none" role="group" aria-label="All choices of basic variables" tabIndex={0}>
          <table className="w-full border-collapse text-xs text-ink">
            <thead>
              <tr className="border-b border-[var(--border-color)] text-left">
                <th scope="col" className="px-1.5 py-1.5">Basic</th>
                <th scope="col" className="px-1.5 py-1.5">Their values</th>
                <th scope="col" className="px-1.5 py-1.5 text-right">Z</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {all.map(({ basis, x, feasible, value }, i) => (
                <tr key={i} onClick={() => setPicked(i)} className={clsx("cursor-pointer border-b border-hairline", i === at && "bg-[#f47230]/15 dark:bg-[#e76624]/20")}>
                  <th scope="row" className="px-1.5 py-1 text-left font-normal">
                    <button type="button" aria-pressed={i === at} onClick={() => setPicked(i)} className="whitespace-nowrap font-semibold underline-offset-4 hover:underline">{names(basis)}</button>
                  </th>
                  <td className="px-1.5 py-1">
                    {x ? basis.map((j, k) => <React.Fragment key={j}>{k > 0 && ", "}<span className={clsx(x[j].sign < 0 && "font-bold text-red-700 dark:text-red-400")}>{show(x[j])}</span></React.Fragment>) : <span className="text-muted">no basis</span>}
                  </td>
                  <td className="px-1.5 py-1 text-right">{feasible ? show(value!) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Columns>
      <div aria-live="polite"><Remark>{remark()}</Remark></div>
      <Remark>
        There are {countChoices(program.names.length, program.constraints.length)} ways to choose {program.constraints.length} of {program.names.length} variables.{" "}
        {best ? `They give ${corners} ${corners === 1 ? "corner" : "corners"}, and the best value at a corner is ${show(best.value!)}.` : "None of them gives a point that satisfies all limits, so there is no plan."}
      </Remark>
      <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={(value) => { edit(value); setPicked(0); }} />
    </Widget>
  );

  function remark() {
    const zeros = `${names(outside)} ${outside.length === 1 ? "is" : "are"} zero.`;
    if (!now.x) return `${zeros} That does not fix a point: the columns of ${names(now.basis)} depend on each other, and in the picture the two dashed lines are parallel.`;
    const negative = now.basis.filter((j) => now.x![j].sign < 0);
    if (negative.length) return `${zeros} The point is ${showPoint(now.x.slice(0, 2))}, but ${names(negative)} would be negative, so it is not feasible.`;
    const idle = now.basis.filter((j) => now.x![j].sign === 0);
    return `${zeros} The point is the corner ${showPoint(now.x.slice(0, 2))}, worth ${show(now.value!)}.${idle.length ? ` The basic variable ${names(idle)} is zero as well, so other rows of the table give the same corner.` : ""}`;
  }
}

/** The line on which a variable of the problem with slacks is zero */
function lineOf(problem: LinearProgram, j: number) {
  if (j < 2) return { coefficients: [0, 1].map((k) => (k === j ? ONE : ZERO)), rhs: ZERO };
  return problem.constraints.filter(({ relation }) => relation !== "=")[j - 2];
}

function withSlacks(problem: LinearProgram) {
  return toStandardForm(signed(problem), { shifting: false }).at(-1)!.program;
}
