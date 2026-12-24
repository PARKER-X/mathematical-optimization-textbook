"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { Presets, Slider } from "@/components/kit/Controls";
import { LpPicture, PlanDot } from "@/components/kit/LpPicture";
import { BLUE, ORANGE } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { branchAndBound } from "@/lib/or/branch-and-bound";
import { Fraction } from "@/lib/or/fraction";
import { show, showPoint } from "@/lib/or/notation";
import { isFeasible, linearProgram, simplex } from "@/lib/or/simplex";

interface Case { label: string; value: [number, number]; rows: [[number, number], [number, number]]; limits: [number, number] }

const CASES: Case[] = [
  { label: "The vans", value: [5, 4], rows: [[1, 1], [2, 1]], limits: [4.5, 7.2] },
  { label: "Best plan is not a neighbor", value: [8, 5], rows: [[1, 1], [9, 5]], limits: [6, 45] },
  { label: "Whole at once", value: [4, 3], rows: [[2, 1], [1, 2]], limits: [10, 11] },
];
const TIMES = [1, 2, 3, 5, 10];

/** The best plan with fractions, its four whole neighbors, and the best whole plan. */
export function RoundingViz() {
  const [{ value, rows, limits }, setCase] = useState(CASES[0]);
  const [[first, second], setLimits] = useState(limits);
  const [times, setTimes] = useState(0);
  const { problem, plan, best, neighbors } = useMemo(() => {
    const scale = Fraction.of(TIMES[times]);
    const problem = linearProgram("max", value, rows.map((row, i) => [row, "<=", Fraction.of(String([first, second][i])).times(scale)]));
    const plan = simplex(problem);
    const [x, y] = plan.x!;
    const sides = (n: Fraction) => { const down = n.floor(); return down.equals(n) ? [down] : [down, down.plus(1)]; };
    const neighbors = sides(x).flatMap((a) => sides(y).map((b) => [a, b])).map((at) => ({ at, allowed: isFeasible(problem, at), value: at[0].times(value[0]).plus(at[1].times(value[1])) }));
    return { problem, plan, best: branchAndBound(problem, { nodeLimit: 3000 }), neighbors };
  }, [value, rows, first, second, times]);

  const allowed = neighbors.filter((one) => one.allowed);
  const rounded = allowed.length ? allowed.reduce((a, b) => (b.value.compare(a.value) > 0 ? b : a)) : null;
  const hit = rounded?.value.equals(best.value!);
  const lost = plan.value!.minus(rounded?.value ?? 0).over(plan.value!.sign ? plan.value! : 1).toNumber();
  const few = plan.x!.every((n) => n.toNumber() <= 14);

  return (
    <Widget
      title="Round it, and see"
      about="The orange dot is the best plan with fractions. Around it are its whole neighbors. The blue ring marks the best whole plan."
      result={`best whole plan ${showPoint(best.x!)}`}
      onReset={() => { setCase(CASES[0]); setLimits(CASES[0].limits); setTimes(0); }}
      tries={[
        "Start with the vans. The nearest whole plan (3, 2) is not allowed, and rounding down to (2, 1) earns only 14.",
        "Raise the second limit slowly. The best plan with fractions moves smoothly, and the best whole plan jumps.",
        "Choose “Best plan is not a neighbor”. No rounding, however clever, finds it.",
        "Multiply both limits by 10. The loss in percent becomes small.",
      ]}
    >
      <Presets items={CASES} onPick={(one) => { setCase(one); setLimits(one.limits); setTimes(0); }} />
      <Columns>
        <LpPicture problem={problem} label={`The best plan with fractions is ${showPoint(plan.x!)}, the best whole plan is ${showPoint(best.x!)}.`}>
          {(scale) => (
            <>
              {few && Array.from({ length: Math.floor(scale.width) + 1 }, (_, x) => Array.from({ length: Math.floor(scale.height) + 1 }, (_, y) => [Fraction.of(x), Fraction.of(y)])).flat().filter((at) => isFeasible(problem, at)).map((at) => (
                <circle key={showPoint(at)} cx={scale.x(at[0].toNumber())} cy={scale.y(at[1].toNumber())} r={3} className="fill-ink" />
              ))}
              {neighbors.map(({ at, allowed }) => {
                const [x, y] = [scale.x(at[0].toNumber()), scale.y(at[1].toNumber())];
                return allowed ? null : <path key={showPoint(at)} d={`M${x - 5} ${y - 5}l10 10m0 -10l-10 10`} strokeWidth={2.5} className={ORANGE} />;
              })}
              <circle cx={scale.x(best.x![0].toNumber())} cy={scale.y(best.x![1].toNumber())} r={8} strokeWidth={2.5} className={clsx("fill-none", BLUE)} />
              <PlanDot scale={scale} at={plan.x!} label={showPoint(plan.x!)} />
            </>
          )}
        </LpPicture>
        <div className="space-y-2">
          <Slider label="First limit" value={first} min={1} max={12} step={0.5} onChange={(n) => setLimits([n, second])} />
          <Slider label="Second limit" value={second} min={1} max={50} step={0.2} onChange={(n) => setLimits([first, n])} />
          <Slider label="Both limits times" value={times} shown={String(TIMES[times])} min={0} max={TIMES.length - 1} onChange={setTimes} />
          <ul className="space-y-0.5 pt-1 font-mono text-xs text-ink">
            {neighbors.map(({ at, allowed, value }) => <li key={showPoint(at)}>{showPoint(at)}: {allowed ? show(value) : "not allowed"}</li>)}
          </ul>
        </div>
      </Columns>
      <Facts items={[
        { label: "With fractions", value: show(plan.value!) },
        { label: "Best neighbor", value: rounded ? show(rounded.value) : "none" },
        { label: "Best whole plan", value: show(best.value!) },
        { label: "Lost by rounding, at most", value: `${(100 * lost).toFixed(1)} %` },
      ]} />
      <Remark>
        {neighbors.length === 1
          ? "The best plan with fractions is whole already. Then it is also the best whole plan."
          : !rounded ? "No neighbor is allowed. Rounding gives no plan at all."
          : hit ? "This time, one of the neighbors is a best whole plan. You know it only because somebody looked at all the others."
          : `The best allowed neighbor earns ${show(rounded.value)}, and the best whole plan earns ${show(best.value!)}.`}
      </Remark>
    </Widget>
  );
}
