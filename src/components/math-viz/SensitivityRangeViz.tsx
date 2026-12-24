"use client";

import React, { useMemo, useState } from "react";
import { Choice, Slider } from "@/components/kit/Controls";
import { LpPicture, PlanDot, viewOf } from "@/components/kit/LpPicture";
import { PiecesPlot, PiecesTable } from "@/components/kit/PiecesPlot";
import type { Position } from "@/components/kit/Plot";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { Fraction } from "@/lib/or/fraction";
import { show, showConstraint, showName, showPoint } from "@/lib/or/notation";
import { type LinearProgram, simplex } from "@/lib/or/simplex";
import { shadowPrices, slope, valueCurve } from "@/lib/or/value-curve";

const APEX = "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80";

const PRESETS: Preset[] = [
  { label: "Apex workshop", text: APEX },
  { label: "With 10 casings", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80; x2 <= 10" },
  { label: "Two prices", text: "max 3x1 + 2x2; x1 <= 4; x1 + x2 <= 4" },
  { label: "Clinic", text: "min 200x1 + 300x2; x1 + x2 >= 6; x1 <= 4" },
];

const withRight = (problem: LinearProgram, row: number, rhs: Fraction): LinearProgram =>
  ({ ...problem, constraints: problem.constraints.map((one, i) => (i === row ? { ...one, rhs } : one)) });

/** The curve of one right-hand side, over a stretch that shows all its corners near the present value. */
function study(problem: LinearProgram, row: number) {
  const here = problem.constraints[row].rhs;
  const size = here.abs().toNumber() || 10;
  const from = Math.min(0, 2 * here.toNumber());
  const wide = valueCurve(problem, row, from, 6 * size);
  if (!wide || wide.length < 2) return null;
  const corners = wide.slice(1, -1).map(({ at }) => at.toNumber());
  const to = Number(Math.min(6 * size, Math.max(2 * size, 1.25 * Math.max(0, ...corners))).toPrecision(2));
  const points = valueCurve(problem, row, from, to)!;
  if (points.length < 2) return null;
  const pieces = points.slice(1).map((end, i) => {
    const middle = simplex(withRight(problem, row, points[i].at.plus(end.at).over(2)));
    const names = middle.steps[middle.steps.length - 1].basis.map((j) => showName(middle.columns[j].name));
    return { from: points[i].at, to: end.at, price: slope(points, i), basis: names.sort().join(", ") };
  });
  const rough = 10 ** Math.floor(Math.log10((to - from) / 40));
  return { from, to, points, pieces, step: rough };
}

/** The best value for every amount of one resource, with the price and the basis of each piece. */
export function SensitivityRangeViz({ problem: initial = APEX, row: firstRow = 1 }: { problem?: string; row?: number }) {
  const { text, problem, error, start, edit } = useProblem(initial, { variables: [1, 4], constraints: 4 });
  const [chosen, setChosen] = useState(firstRow);
  const [amount, setAmount] = useState<number | null>(null);
  const row = Math.min(chosen, (problem?.constraints.length ?? 1) - 1);
  const found = useMemo(() => problem && study(problem, row), [problem, row]);
  if (!problem) throw new Error(`SensitivityRangeViz cannot read its problem: ${start}`);

  const limits = problem.constraints.map((one) => showConstraint(one, problem.names));
  const name = showName(`b${row + 1}`);
  const frame = {
    title: "What is one more hour worth?",
    about: "Choose a limit and change its right-hand side. The curve shows the best value for every amount, and its slope is the price.",
    onReset: () => { edit(start); setChosen(firstRow); setAmount(null); },
    tries: [
      "Move the assembly hours b₂ between 50 and 200. The plan changes with every hour, but the price stays 20 and the basic variables stay the same.",
      "Stop exactly at 200. One hour less costs 20, and one hour more brings nothing. At a corner of the curve there are two prices.",
      "Choose the other limit. Its curve also gets flatter from piece to piece, never steeper.",
      "Try your own problem, or the clinic. For a minimization the curve of the costs gets steeper instead.",
    ],
  };
  const controls = <Choice label="Change the right-hand side of" value={String(row)} options={Object.fromEntries(limits.map((one, i) => [String(i), one]))} onChange={(value) => { setChosen(Number(value)); setAmount(null); }} />;
  const editor = <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={(value) => { edit(value); setChosen(value === APEX ? 1 : 0); setAmount(null); }} />;
  if (!found) {
    return <Widget {...frame}>{controls}<Remark>This problem has no best plan around the present amount, so there is no curve to draw. Choose another limit or change the problem.</Remark>{editor}</Widget>;
  }

  const { points, pieces, step } = found;
  const [first, last] = [points[0], points[points.length - 1]];
  const wanted = amount === null ? problem.constraints[row].rhs : Fraction.of(String(amount));
  const at = wanted.compare(first.at) < 0 ? first.at : wanted.compare(last.at) > 0 ? last.at : wanted;
  const now = withRight(problem, row, at);
  const { x, value } = simplex(now);
  const { more, less } = shadowPrices(now, row)!;
  const two = more && less && !more.price.equals(less.price);
  const unit = (price: Fraction) => `${price.sign > 0 ? "+" : ""}${show(price)}`;
  const line = points.map((point): Position => [point.at.toNumber(), point.value.toNumber()]);
  const views = [problem, withRight(problem, row, last.at)].map((one) => (problem.names.length === 2 ? viewOf(one) : [1, 1]));

  return (
    <Widget {...frame} result={two ? "Two prices here" : `Price ${show((more ?? less)!.price)}`}>
      {controls}
      <Columns>
        {problem.names.length === 2 ? (
          <LpPicture
            problem={now}
            view={[Math.max(views[0][0], views[1][0]), Math.max(views[0][1], views[1][1])]}
            label={`The region with ${name} = ${show(at)}. The best plan is ${showPoint(x!)}.`}
            lines={now.constraints.map((one) => showConstraint(one, problem.names))}
          >
            {(scale) => <PlanDot scale={scale} at={x!} label={showPoint(x!)} />}
          </LpPicture>
        ) : (
          <p className="self-center font-mono text-sm text-ink">{problem.names.map((one, j) => <span key={one} className="block">{showName(one)} = {show(x![j])}</span>)}</p>
        )}
        <PiecesPlot
          points={line}
          names={pieces.map(({ price }) => `price ${show(price)}`)}
          axes={[name, "best value"]}
          at={[at.toNumber(), value!.toNumber()]}
          atLabel={show(value!)}
          x={[found.from, found.to]}
          label={`The best value for each ${name}. At ${show(at)} it is ${show(value!)}.`}
        />
      </Columns>
      <Slider label={`Right-hand side ${name}`} value={at.toNumber()} shown={show(at)} min={Math.ceil(first.at.toNumber() / step) * step} max={last.at.toNumber()} step={step} onChange={setAmount} />
      <Facts
        items={[
          { label: "Best plan", value: showPoint(x!) },
          { label: "Best value", value: show(value!) },
          { label: "One more changes it by", value: more ? unit(more.price) : "no plan" },
          { label: "One less changes it by", value: less ? unit(less.price.negated()) : "no plan" },
        ]}
      />
      <PiecesTable
        head={[name, "Price", "Basic variables"]}
        rows={pieces.map(({ from, to, price, basis }) => ({
          cells: [`${show(from)} to ${show(to)}`, show(price), basis],
          now: from.compare(at) <= 0 && to.compare(at) >= 0,
        }))}
      />
      <Remark>
        {two
          ? `Two pieces meet at ${name} = ${show(at)}, so more and less have different prices.`
          : !more || !less
            ? `Beyond ${name} = ${show(at)} no plan satisfies all limits.`
            : `This price holds from ${less.until ? show(less.until) : "any lower amount"} ${more.until ? `to ${show(more.until)}` : "on, without end"}.`}
      </Remark>
      {editor}
    </Widget>
  );
}
