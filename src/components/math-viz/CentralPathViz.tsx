"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { Slider } from "@/components/kit/Controls";
import { LpPicture, viewOf } from "@/components/kit/LpPicture";
import { DASHED_INK, Dot, Inside, Note, ORANGE, type Position } from "@/components/kit/Plot";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { Facts, Remark, Widget } from "@/components/kit/Widget";
import { number } from "@/lib/format";
import { centralPath } from "@/lib/or/central-path";
import { showConstraint } from "@/lib/or/notation";
import { planOf, simplex } from "@/lib/or/simplex";

const APEX = "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80";

const PRESETS: Preset[] = [
  { label: "Apex workshop", text: APEX },
  { label: "With 10 casings", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80; x2 <= 10" },
  { label: "Clinic", text: "min 200x1 + 300x2; x1 + x2 >= 6; x1 <= 4" },
  { label: "Many best plans", text: "max 40x1 + 80x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80" },
];

const STOPS = 60;

/** The way through the inside of the region, with the barrier parameter as the control. */
export function CentralPathViz() {
  const { text, problem, error, start, edit } = useProblem(APEX, { variables: [2, 2], constraints: 5 });
  const [stop, setStop] = useState(20);
  const found = useMemo(() => {
    if (!problem) return null;
    const solution = simplex(problem);
    if (solution.status !== "optimal") return null;
    // From a barrier that hides the objective to one that hardly matters
    const large = 5 * Math.max(1, Math.abs(solution.value!.toNumber()));
    const mus = Array.from({ length: STOPS + 1 }, (_, k) => Number((large * 10 ** ((-6 * k) / STOPS)).toPrecision(2)));
    const path = centralPath(problem, mus);
    return path && { solution, mus, path };
  }, [problem]);
  if (!problem) throw new Error(`CentralPathViz cannot read its problem: ${start}`);

  const frame = {
    title: "The way through the middle",
    about: "The barrier parameter μ says how strongly the point is pushed away from the limits. Lower it, and the point follows the central path to the best plan.",
    onReset: () => { edit(start); setStop(20); },
    tries: [
      "Move the slider to the left end. The barrier is so strong that the profits hardly matter, and the point sits in the middle.",
      "Lower μ step by step. The point walks to the best corner without touching an edge. The dashed path is the simplex method.",
      "Choose “Many best plans”. The simplex method ends at a corner, and the central path ends inside the best edge.",
    ],
  };
  const editor = <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={(value) => { edit(value); setStop(20); }} />;
  if (!found) return <Widget {...frame}><Remark>There is no central path here. The problem needs a best plan and a region with an inside, so it must not have equations.</Remark>{editor}</Widget>;

  const { solution, mus, path } = found;
  const [mu, x] = [mus[stop], path[stop]];
  const value = problem.objective.reduce((total, c, j) => total + c.toNumber() * x[j], 0);
  const gap = Math.abs(solution.value!.toNumber() - value);
  const limits = problem.constraints.length + 2;
  const view = viewOf(problem);
  const round = (one: number) => (Math.abs(one) >= 100 ? number(Math.round(one)) : Number(one.toPrecision(3)).toString());

  return (
    <Widget {...frame} result={`μ = ${round(mu)}`}>
      <LpPicture problem={problem} view={view} label={`The region and the central path. For a barrier parameter of ${round(mu)} the point is (${x.map(round).join(", ")}).`} lines={problem.constraints.map((one) => showConstraint(one, problem.names))}>
        {(scale) => (
          <Inside scale={scale}>
            <polyline points={scale.path(solution.steps.map((one) => planOf(one, 2)))} strokeWidth={1.75} className={clsx("fill-none", DASHED_INK)} />
            <polyline points={scale.points(path as Position[])} strokeWidth={2.5} strokeLinejoin="round" className={clsx("fill-none", ORANGE)} />
            <Dot scale={scale} at={x as Position} />
            <Note scale={scale} at={[Math.max(0, x[0] - scale.width * 0.02), x[1] - scale.height * 0.05]} anchor="end">({x.map(round).join(", ")})</Note>
          </Inside>
        )}
      </LpPicture>
      <Slider label="Barrier parameter μ, strong on the left and weak on the right" value={stop} shown={round(mu)} min={0} max={STOPS} onChange={setStop} />
      <Facts
        items={[
          { label: "Value here", value: round(value) },
          { label: "Best value", value: round(solution.value!.toNumber()) },
          { label: "Still missing", value: round(gap) },
          { label: `At most ${limits} × μ`, value: round(limits * mu) },
        ]}
      />
      {editor}
    </Widget>
  );
}
