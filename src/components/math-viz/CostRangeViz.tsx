"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { Choice, Slider } from "@/components/kit/Controls";
import { LpPicture, PlanDot } from "@/components/kit/LpPicture";
import { PiecesPlot, PiecesTable } from "@/components/kit/PiecesPlot";
import { DASHED_INK, type Position } from "@/components/kit/Plot";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { costCurve } from "@/lib/or/cost-curve";
import { dot, Fraction, ONE, ZERO } from "@/lib/or/fraction";
import { show, showConstraint, showName, showPoint } from "@/lib/or/notation";
import type { LinearProgram } from "@/lib/or/simplex";

const APEX = "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80";

const PRESETS: Preset[] = [
  { label: "Apex workshop", text: APEX },
  { label: "With 10 casings", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80; x2 <= 10" },
  { label: "Clinic", text: "min 200x1 + 300x2; x1 + x2 >= 6; x1 <= 4" },
];

/** The curve of one coefficient of the objective, from zero to a little past its last corner. */
function study(problem: LinearProgram, j: number) {
  const { objective } = problem;
  const here = objective[j];
  const size = here.abs().toNumber() || Math.max(...objective.map((one) => one.abs().toNumber())) || 1;
  const from = Math.min(0, 2 * here.toNumber());
  const base: LinearProgram = { ...problem, objective: objective.map((one, k) => (k === j ? ZERO : one)) };
  const direction = objective.map((_, k) => (k === j ? ONE : ZERO));
  const wide = costCurve(base, direction, Fraction.of(from), Fraction.of(6 * size));
  if (!wide) return null;
  const to = Number(Math.min(6 * size, Math.max(1.5 * size, 1.25 * wide[wide.length - 1].from.toNumber())).toPrecision(2));
  const pieces = costCurve(base, direction, Fraction.of(from), Fraction.of(to))!;
  return { from, to, pieces, base, step: 10 ** Math.floor(Math.log10((to - from) / 40)) };
}

/** The best plan for every value of one profit or cost. Between two corners of the curve the plan does not change. */
export function CostRangeViz() {
  const { text, problem, error, start, edit } = useProblem(APEX, { variables: [2, 2], constraints: 4 });
  const [chosen, setChosen] = useState(0);
  const [cost, setCost] = useState<number | null>(null);
  const found = useMemo(() => problem && study(problem, chosen), [problem, chosen]);
  if (!problem) throw new Error(`CostRangeViz cannot read its problem: ${start}`);

  const name = showName(`c${chosen + 1}`);
  const max = problem.goal === "max";
  const frame = {
    title: "How far can a profit move before the plan changes?",
    about: "Change one coefficient of the objective. The dashed line joins all plans that are worth as much as the best one.",
    onReset: () => { edit(start); setChosen(0); setCost(null); },
    tries: [
      "Move the profit of a valve between 25 and 100. The dashed line turns around the corner, and the plan stays.",
      "Stop at 25. The dashed line lies on an edge of the region, and two corners are equally good.",
      "Watch the slope of the curve. It is the number of valves in the best plan, and it can only grow.",
    ],
  };
  const controls = (
    <Choice label="Change the coefficient of" value={String(chosen)} options={{ "0": showName(problem.names[0]), "1": showName(problem.names[1]) }} onChange={(value) => { setChosen(Number(value)); setCost(null); }} />
  );
  const editor = <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={(value) => { edit(value); setCost(null); }} />;
  if (!found) {
    return <Widget {...frame}>{controls}<Remark>For some values of this coefficient the problem has no best plan, so there is no curve to draw. Change the problem.</Remark>{editor}</Widget>;
  }

  const { from, to, pieces, base, step } = found;
  const at = cost === null ? problem.objective[chosen] : Fraction.of(String(cost));
  const now = pieces.findLast((one) => one.from.compare(at) <= 0) ?? pieces[0];
  const other = pieces.find((one) => one !== now && one.to.equals(at));
  const objective = base.objective.map((one, k) => (k === chosen ? at : one));
  const value = dot(objective, now.x);
  const worth = (piece: (typeof pieces)[number], t: Fraction) => dot(base.objective, piece.x).plus(piece.slope.times(t)).toNumber();
  const line: Position[] = [...pieces.map((one): Position => [one.from.toNumber(), worth(one, one.from)]), [to, worth(pieces[pieces.length - 1], Fraction.of(to))]];

  return (
    <Widget {...frame} result={other ? "Two best plans" : `Best plan ${showPoint(now.x)}`}>
      {controls}
      <Columns>
        <LpPicture problem={problem} label={`The region, the best plan ${showPoint(now.x)} and the line of all plans with the same value.`} lines={problem.constraints.map((one) => showConstraint(one, problem.names))}>
          {(scale) => (
            <>
              <polyline points={scale.path(scale.line(objective, value))} strokeWidth={1.75} className={clsx("fill-none", DASHED_INK)} />
              {other && <PlanDot scale={scale} at={other.x} label={showPoint(other.x)} />}
              <PlanDot scale={scale} at={now.x} label={showPoint(now.x)} />
            </>
          )}
        </LpPicture>
        <PiecesPlot
          points={line}
          names={pieces.map(({ slope }) => `slope ${show(slope)}`)}
          axes={[name, max ? "best profit" : "lowest cost"]}
          at={[at.toNumber(), value.toNumber()]}
          atLabel={show(value)}
          x={[from, to]}
          label={`The best value for each ${name}. At ${show(at)} it is ${show(value)}.`}
        />
      </Columns>
      <Slider label={`Coefficient ${name} of ${showName(problem.names[chosen])}`} value={at.toNumber()} shown={show(at)} min={from} max={to} step={step} onChange={setCost} />
      <Facts
        items={[
          { label: "Best plan", value: other ? `${showPoint(other.x)} or ${showPoint(now.x)}` : showPoint(now.x) },
          { label: max ? "Best profit" : "Lowest cost", value: show(value) },
        ]}
      />
      <PiecesTable
        head={[name, "Best plan", `Slope = ${showName(problem.names[chosen])}`]}
        rows={pieces.map((one, i) => ({
          cells: [i === pieces.length - 1 ? `from ${show(one.from)}` : `${show(one.from)} to ${show(one.to)}`, showPoint(one.x), show(one.slope)],
          now: one === now || one === other,
        }))}
      />
      <Remark>
        {other
          ? `At ${name} = ${show(at)} both plans are best, and so is every mix of them.`
          : `The plan ${showPoint(now.x)} stays best ${now === pieces[0] ? `up to ${name} = ${show(now.to)}` : now === pieces[pieces.length - 1] ? `from ${name} = ${show(now.from)} on` : `from ${name} = ${show(now.from)} to ${show(now.to)}`}. Only its value changes.`}
      </Remark>
      {editor}
    </Widget>
  );
}
