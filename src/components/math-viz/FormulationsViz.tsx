"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Slider } from "@/components/kit/Controls";
import { LpPicture, PlanDot, Region } from "@/components/kit/LpPicture";
import { DASHED_INK, ORANGE } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { Fraction } from "@/lib/or/fraction";
import { show, showPoint, showSum } from "@/lib/or/notation";
import { regionInside } from "@/lib/or/plane";
import { isFeasible, linearProgram, simplex } from "@/lib/or/simplex";

const DOTS = [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1]];
const GOALS: [number, number][] = [[1, 0], [3, 1], [2, 1], [3, 2], [1, 1], [2, 3], [1, 2], [1, 3], [0, 1]];
const VIEW: [number, number] = [4.4, 3];
const START = { top: 1.9, slope: 3.9, goal: 6 };
const model = (goal: number, top: number, slope: number) =>
  linearProgram("max", GOALS[goal], [[[0, 1], "<=", String(top)], [[1, 1], "<=", String(slope)]]);

/** The same dots with many formulations. The reader pushes two limits inward and watches the bound. */
export function FormulationsViz() {
  const [{ top, slope, goal }, set] = useState(START);
  const mine = model(goal, top, slope);
  const plan = simplex(mine);
  const start = model(goal, START.top, START.slope);
  const best = Math.max(...DOTS.map(([x, y]) => GOALS[goal][0] * x + GOALS[goal][1] * y));
  const bound = plan.value!;
  const lost = DOTS.filter((dot) => !isFeasible(mine, dot.map(Fraction.of)));
  const tight = !lost.length && bound.equals(best);
  const hull = top === 1 && slope === 3;

  return (
    <Widget
      title="Many formulations of the same dots"
      about="Only the seven dots are real plans. Push the two limits inward without losing a dot, and the bound comes closer to the truth."
      result={lost.length ? "a plan is lost" : `gap ${show(bound.minus(best))}`}
      onReset={() => set(START)}
      tries={[
        "Move the limits inward. The set of dots does not change for a long time, but the bound does.",
        "Go one step too far. A dot disappears, and the bound may now be wrong.",
        "Set the limits to 1 and 3. Now turn the goal. In every direction, the best corner is a dot.",
      ]}
    >
      <Columns>
        <LpPicture problem={start} view={VIEW} faint label={`Seven dots and a formulation with the limits ${top} and ${slope}. The bound is ${show(bound)}, the best dot has ${best}.`}>
          {(scale) => (
            <>
              <Region scale={scale} points={regionInside(mine, Fraction.of(String(VIEW[0])), Fraction.of(VIEW[1]))} />
              <polyline points={scale.path(scale.line(mine.objective, bound))} strokeWidth={1.5} className={clsx("fill-none", DASHED_INK)} />
              {DOTS.map(([x, y]) => {
                const gone = lost.some(([a, b]) => a === x && b === y);
                return <circle key={`${x},${y}`} cx={scale.x(x)} cy={scale.y(y)} r={4.5} strokeWidth={2.5} className={gone ? clsx("fill-surface", ORANGE) : "fill-ink stroke-ink"} />;
              })}
              <PlanDot scale={scale} at={plan.x!} label={showPoint(plan.x!)} />
            </>
          )}
        </LpPicture>
        <div className="space-y-3">
          <Slider label={<>First limit: x₂ ≤ …</>} value={top} min={0.8} max={1.9} step={0.1} onChange={(n) => set({ top: Number(n.toFixed(1)), slope, goal })} />
          <Slider label={<>Second limit: x₁ + x₂ ≤ …</>} value={slope} min={2.7} max={3.9} step={0.1} onChange={(n) => set({ top, slope: Number(n.toFixed(1)), goal })} />
          <Slider label="Goal: maximize …" value={goal} shown={showSum(mine.objective, ["x₁", "x₂"])} min={0} max={GOALS.length - 1} onChange={(goal) => set({ top, slope, goal })} />
        </div>
      </Columns>
      <Facts items={[
        { label: "Bound at the start", value: show(simplex(start).value!) },
        { label: "Bound now", value: show(bound) },
        { label: "Best dot", value: best },
      ]} />
      <Remark>
        {lost.length
          ? `The limits now forbid ${lost.length === 1 ? "a real plan" : `${lost.length} real plans`}, marked in orange. This is no formulation of the problem any more.`
          : hull ? "No limit can move any further. The region is the smallest one without dents that holds all dots, so every corner is a real plan."
          : tight ? "In this direction the bound is exact. In other directions it may not be."
          : `The best corner ${showPoint(plan.x!)} is not a real plan. The bound promises ${show(bound)}, and the truth is ${best}.`}
      </Remark>
    </Widget>
  );
}
