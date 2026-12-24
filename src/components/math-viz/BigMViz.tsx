"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { Slider } from "@/components/kit/Controls";
import { LpPicture, PlanDot } from "@/components/kit/LpPicture";
import { BLUE, DASHED_INK, Dot, HALO, Inside, Plot, type Position } from "@/components/kit/Plot";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { dot, Fraction, sum } from "@/lib/or/fraction";
import { show, showConstraint, showName, showPoint } from "@/lib/or/notation";
import { penalized, penaltyCurve } from "@/lib/or/penalty";

const CLINIC = "min 200x1 + 300x2; x1 + x2 >= 6; x1 <= 4";

const PRESETS: Preset[] = [
  { label: "Clinic", text: CLINIC },
  { label: "Dough", text: "min 5x1 + 2x2; x1 + x2 >= 4; 2x1 + x2 = 6" },
  { label: "Six nurses, four beds", text: "min 200x1 + 300x2; x1 + x2 >= 6; x1 + x2 <= 4" },
  { label: "Two promises", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80; x1 >= 10; x2 >= 25" },
];

/** The best plan for each price M of a missing unit, and the M from which on nothing is missing. */
export function BigMViz() {
  const { text, problem, error, start, edit } = useProblem(CLINIC, { variables: [2, 2], constraints: 4 });
  /** Position of the slider, from 0 to 100 */
  const [part, setPart] = useState(40);
  const found = useMemo(() => {
    if (!problem) return null;
    const penalty = penalized(problem);
    return { penalty, pieces: penalty.rows.length ? penaltyCurve(penalty) : null };
  }, [problem]);
  if (!problem || !found) throw new Error("BigMViz cannot read its first problem");

  const frame = {
    title: "How large must M be?",
    about: "Every missing unit costs M. Move M and see which plan is cheapest when gaps may stay but have to be paid for.",
    onReset: () => { edit(start); setPart(40); },
    tries: [
      "Start with M = 0 and go up. At first it is cheapest to do nothing and pay. Each time M passes the cost of closing a gap, the plan jumps to another corner.",
      "Find the smallest M for which nothing is missing. From there on the line is flat, and a larger M changes nothing.",
      "Choose “Six nurses, four beds”. The line never becomes flat, however large M is. Its slope is the smallest number that must be missing.",
    ],
  };
  const editor = <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={(value) => { edit(value); setPart(40); }} />;
  const { penalty, pieces } = found;
  if (!pieces) {
    return (
      <Widget {...frame}>
        <Remark>{penalty.rows.length ? "Without a price for what is missing, or with a very large one, this problem has no best plan. Choose one that has." : "Doing nothing satisfies every limit here, so nothing can be missing."}</Remark>
        {editor}
      </Widget>
    );
  }

  const final = pieces[pieces.length - 1];
  const settled = final.slope.sign === 0;
  const threshold = pieces.length > 1 ? final.from : Fraction.of(1);
  const largest = Number((threshold.toNumber() * 1.6 || 1).toPrecision(3));
  const M = Fraction.of(Number(((part / 100) * largest).toPrecision(3)));
  // At a kink two plans are equally good. Take the one with less missing.
  const now = pieces.findLast(({ from }) => from.compare(M) <= 0)!;
  const variables = problem.names.length;
  const plan = now.x.slice(0, variables);
  const gaps = now.x.slice(variables);
  const real = dot(problem.objective, plan);
  const value = real.plus(now.slope.times(M));
  const max = problem.goal === "max";
  const points = [...pieces.map(({ from, x, slope }): Position => [from.toNumber(), dot(problem.objective, x.slice(0, variables)).plus(slope.times(from)).toNumber()])];
  const end = dot(problem.objective, final.x.slice(0, variables)).plus(final.slope.times(Fraction.of(largest))).toNumber();
  points.push([largest, end]);
  const heights = points.map(([, y]) => y);
  const [low, high] = [Math.min(0, ...heights), Math.max(0, ...heights)];

  return (
    <Widget {...frame} result={settled ? `Nothing is missing from M = ${show(threshold)}` : `Always at least ${show(final.slope.abs())} missing`}>
      <Columns>
        <LpPicture problem={problem} label={`The region and the best plan for M = ${show(M)}, which is ${showPoint(plan)}.`} lines={problem.constraints.map((one) => showConstraint(one, problem.names))}>
          {(scale) => <PlanDot scale={scale} at={plan} label={showPoint(plan)} />}
        </LpPicture>
        <Plot x={[0, largest]} y={[low * 1.1, high * 1.15 || 1]} names={["M", max ? "profit minus penalties" : "cost with penalties"]} height={320} label={`The best value for each M. At M = ${show(M)} it is ${show(value)}.`}>
          {(scale) => (
            <>
              <polyline points={scale.points(points)} strokeWidth={2} className={clsx("fill-none", BLUE)} />
              {pieces.slice(1).map(({ from }, i) => <circle key={i} cx={scale.x(from.toNumber())} cy={scale.y(points[i + 1][1])} r={3.5} strokeWidth={1.5} className={clsx("fill-surface", BLUE)} />)}
              {settled && pieces.length > 1 && (
                <>
                  <Inside scale={scale}><line x1={scale.x(threshold.toNumber())} x2={scale.x(threshold.toNumber())} y1={scale.y(low)} y2={scale.y(points[pieces.length - 1][1])} strokeWidth={1.5} className={DASHED_INK} /></Inside>
                  <text x={scale.x(threshold.toNumber()) - 5} y={scale.y(low) - 8} textAnchor="end" className={clsx("fill-ink text-[10px]", HALO)}>large enough from here</text>
                </>
              )}
              <Dot scale={scale} at={[M.toNumber(), value.toNumber()]} label={show(value)} below={!max} />
            </>
          )}
        </Plot>
      </Columns>
      <Slider label="M, the price of one missing unit" value={part} shown={show(M)} min={0} max={100} onChange={setPart} />
      <Facts
        items={[
          { label: "Best plan", value: showPoint(plan) },
          { label: "Missing", value: penalty.rows.map((row, i) => `${showName(`a${row + 1}`)} = ${show(gaps[i])}`).join(", ") },
          { label: max ? "Real profit" : "Real cost", value: show(real) },
          { label: max ? "Minus penalties" : "Plus penalties", value: show(sum(gaps).times(M)) },
        ]}
      />
      <Remark>
        {sum(gaps).sign === 0
          ? "Nothing is missing, so this is the best plan of the real problem."
          : settled
            ? `Leaving gaps is still cheaper than closing them, so this is not a plan for the real problem. M is too small.`
            : `No plan satisfies all limits. Whatever M is, the plan with the smallest gap is only the least bad one.`}
      </Remark>
      {editor}
    </Widget>
  );
}
