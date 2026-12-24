"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { Choice, Slider } from "@/components/kit/Controls";
import { LpPicture, PlanDot, viewOf } from "@/components/kit/LpPicture";
import { DASHED_INK, ORANGE } from "@/components/kit/Plot";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { AtStep, Steps } from "@/components/kit/Steps";
import { Facts, Widget } from "@/components/kit/Widget";
import { planAt, type Repair, restart } from "@/lib/or/dual-simplex";
import { dot, Fraction, ZERO } from "@/lib/or/fraction";
import { show, showConstraint, showName, showPoint } from "@/lib/or/notation";
import { type LinearProgram, planOf, simplex, type Solution } from "@/lib/or/simplex";

interface Change extends Preset {
  row: number;
  to: number;
}

const CASINGS: Change = { label: "Only 10 casings", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80; x2 <= 40", row: 2, to: 10 };

const PRESETS: Change[] = [
  CASINGS,
  { label: "Two repairs", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80; x1 + x2 <= 70; x2 <= 25", row: 2, to: 50 },
  { label: "More nurses", text: "min 200x1 + 300x2; x1 + x2 >= 3; x1 <= 4", row: 0, to: 6 },
  { label: "Too few beds", text: "min 200x1 + 300x2; x1 + x2 >= 6; x1 <= 4; x1 + x2 <= 9", row: 2, to: 4 },
];

/** Changes one limit of a solved problem and repairs the old plan, next to a new start from the beginning. */
export function RestartViz() {
  const { text, problem, error, start, edit } = useProblem(CASINGS.text, { variables: [2, 2], constraints: 5 });
  const [{ row: chosen, to }, setChange] = useState<{ row: number; to: number | null }>(CASINGS);
  const [step, setStep] = useState(0);
  const old = useMemo(() => problem && simplex(problem), [problem]);
  const row = Math.min(chosen, (problem?.constraints.length ?? 1) - 1);
  const found = useMemo(() => {
    if (!problem || !old) return null;
    const rhs = problem.constraints.map((one, i) => (i === row && to !== null ? Fraction.of(String(to)) : one.rhs));
    const changed: LinearProgram = { ...problem, constraints: problem.constraints.map((one, i) => ({ ...one, rhs: rhs[i] })) };
    return { changed, repairs: restart(problem, old, rhs), fresh: simplex(changed) };
  }, [problem, old, row, to]);
  if (!problem || !old || !found) throw new Error(`RestartViz cannot read its problem: ${start}`);

  const pick = (next: { row: number; to: number | null }) => { setChange(next); setStep(0); };
  const frame = {
    title: "Repair the plan or start again?",
    about: "The problem below is solved. Change one right-hand side, and see how the old best plan is repaired, while the profit falls or the cost rises.",
    onReset: () => { edit(start); pick(CASINGS); },
    tries: [
      "Step through the example. The orange path starts at the old plan, which is now outside the region, and ends at the new best plan.",
      "Compare it with the dashed path of a new start. It begins at zero, or outside if doing nothing is not allowed.",
      "Give back casings with the slider. From 20 on, the old plan needs no repair at all.",
      "Choose “Two repairs”. The first step repairs one limit and breaks another, so a second one is needed.",
      "Choose “Too few beds”. The repair finds a row that nothing can fix. That row is the proof that no plan exists.",
    ],
  };
  const limits = problem.constraints.map((one) => showConstraint(one, problem.names));
  const editor = <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={(value) => { edit(value); pick(PRESETS.find((one) => one.text.split("; ").join("\n") === value) ?? { row: 0, to: null }); }} />;
  const { changed, repairs, fresh } = found;
  if (!repairs) {
    return <Widget {...frame}><p className="text-sm text-ink">This problem has no best plan to start from, or one of its rows repeats the others. Change it, or choose an example.</p>{editor}</Widget>;
  }

  const before = problem.constraints[row].rhs.toNumber();
  const now = changed.constraints[row].rhs;
  const size = Math.abs(before) || 10;
  const [least, most] = [Math.min(0, 2 * before), Math.max(1.5 * size, before)];
  const last = repairs.length - 1;
  const at = Math.min(step, last);
  const plans = repairs.map((one) => planAt(one, ZERO, 2));
  const starts = visits(fresh);
  const views = [problem, changed].map((one) => viewOf(one));
  const worth = problem.goal === "max" ? "worth" : "costs";
  const count = (steps: number) => `${steps} ${steps === 1 ? "step" : "steps"}`;
  const restarted = repairs.filter(({ move }) => move.kind === "pivot").length;
  const again = fresh.steps.filter(({ move }) => move.kind === "pivot" || move.kind === "swap").length;

  return (
    <Widget {...frame} result={`${count(restarted)} instead of ${again}`}>
      <Choice label="Change the right-hand side of" value={String(row)} options={Object.fromEntries(limits.map((one, i) => [String(i), one]))} onChange={(value) => pick({ row: Number(value), to: null })} />
      <Slider label={`New right-hand side, before it was ${show(problem.constraints[row].rhs)}`} value={now.toNumber()} shown={show(now)} min={least} max={most} step={10 ** Math.floor(Math.log10((most - least) / 20))} onChange={(value) => pick({ row, to: value })} />
      <AtStep step={at} last={last}>
        {(step) => (
          <LpPicture
            problem={changed}
            view={[Math.max(views[0][0], views[1][0]), Math.max(views[0][1], views[1][1])]}
            label={`The new region, the old plan and the repairs so far, which are at ${showPoint(plans[step])}.`}
            lines={changed.constraints.map((one) => showConstraint(one, problem.names))}
          >
            {(scale) => (
              <>
                <polyline points={scale.path(starts)} strokeWidth={1.75} className={clsx("fill-none", DASHED_INK)} />
                <polyline points={scale.path(plans.slice(0, step + 1))} strokeWidth={3} strokeLinejoin="round" className={clsx("fill-none", ORANGE)} />
                {plans.slice(0, step).map((point, i) => <circle key={i} cx={scale.x(point[0].toNumber())} cy={scale.y(point[1].toNumber())} r={4} strokeWidth={1.5} className={clsx("fill-surface", ORANGE)} />)}
                <PlanDot scale={scale} at={plans[step]} label={showPoint(plans[step])} />
              </>
            )}
          </LpPicture>
        )}
      </AtStep>
      <Steps
        step={at}
        last={last}
        onStep={setStep}
        explain={(step) => (
          <>
            <p className="font-mono text-xs font-semibold">Z = {show(repairs[step].value)}: {repairs[step].basis.map((j, i) => `${showName(old.columns[j].name)} = ${show(repairs[step].rhs[i])}`).join(", ")}</p>
            <p>{explain(repairs[step], old, problem)}</p>
          </>
        )}
      />
      <Facts
        items={[
          { label: "Old best plan", value: showPoint(old.x!), note: `${worth} ${show(old.value!)}` },
          { label: "New best plan", value: fresh.x && fresh.status === "optimal" ? showPoint(fresh.x) : "none", note: fresh.x && fresh.status === "optimal" ? `${worth} ${show(dot(problem.objective, fresh.x))}` : undefined },
          { label: "Repairing the old one", value: count(restarted) },
          { label: "Starting again", value: count(again) },
        ]}
      />
      {editor}
    </Widget>
  );
}

function visits({ steps }: Solution) {
  return steps.map((one) => planOf(one, 2));
}

function explain({ basis, rhs, move, rows }: Repair, { columns }: Solution, { goal }: LinearProgram) {
  const name = (j: number) => showName(columns[j].name);
  if (move.kind === "optimal") return "No basic variable is negative, so this plan is possible. The reduced costs were in order all the time, so it is the best one.";
  if (move.kind === "infeasible") return `${name(basis[move.row])} is negative, and no nonbasic variable can raise it. So no plan satisfies all limits.`;
  const { leaving, entering, ratios } = move;
  const able = ratios.flatMap((ratio, j) => (ratio ? [`${name(j)} for ${show(ratio)}`] : []));
  const cheapest = able.length > 1 ? ` The cheapest is ${name(entering)}.` : "";
  const size = rhs[leaving].over(rows[leaving][entering]);
  return `${name(basis[leaving])} = ${show(rhs[leaving])} is not allowed. It can be raised by one unit with ${able.join(" or ")} of ${goal === "max" ? "lost profit" : "extra cost"}.${cheapest} It grows to ${show(size)}, and ${name(basis[leaving])} becomes zero.`;
}
