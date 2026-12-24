"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Checkbox, Slider } from "@/components/kit/Controls";
import { LpPicture, PlanDot, type Scale, viewOf } from "@/components/kit/LpPicture";
import { BLUE_FILL, Dot, Plot, type PlotScale, type Position } from "@/components/kit/Plot";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { dot, Fraction } from "@/lib/or/fraction";
import { show, showConstraint, showName, showPoint } from "@/lib/or/notation";
import { type Constraint, isFeasible, type LinearProgram, simplex } from "@/lib/or/simplex";

const APEX = "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80";
const PRESETS: Preset[] = [
  { label: "Apex workshop", text: APEX },
  { label: "At least 30 of each", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80; x1 >= 30; x2 >= 30" },
  { label: "Two mistakes in the model", text: "max 40x1 + 50x2; 2x1 - x2 <= 100" },
  { label: "Cheapest staff", text: "min 200x1 + 300x2; x1 + x2 >= 6; x1 <= 4" },
];

/** The reader chooses a plan and sees what it uses, earns and breaks, before any method is known. */
export function TryAPlanViz() {
  const { text, problem, error, start, edit } = useProblem(APEX, { variables: [2, 2], constraints: 6 });
  const [plan, setPlan] = useState<Position>([10, 10]);
  const [kept, setKept] = useState<Position[]>([]);
  const [revealed, setRevealed] = useState(false);
  if (!problem) throw new Error(`TryAPlanViz cannot read its problem: ${start}`);

  const clear = () => { setPlan([10, 10]); setKept([]); setRevealed(false); };
  const change = (to: string) => { edit(to); clear(); };
  const view = viewOf(problem);
  const step = [1, 2, 5, 10].map((one) => one * 10 ** Math.floor(Math.log10(Math.max(...view) / 100))).find((one) => Math.max(...view) / one <= 150)!;
  const ends = view.map((end) => Math.floor(end / step) * step);
  const now = plan.map((value, axis) => Number(Math.min(value, ends[axis]).toPrecision(6))) as Position;
  const at = now.map((value) => Fraction.of(String(value)));
  const fits = isFeasible(problem, at);
  const value = dot(problem.objective, at);
  const max = problem.goal === "max";
  const best = simplex(problem);

  const worth = (one: Position) => dot(problem.objective, one.map((v) => Fraction.of(String(v))));
  const good = kept.filter((one) => isFeasible(problem, one.map((v) => Fraction.of(String(v)))));
  const record = good.reduce<Position | null>((a, b) => (a && worth(a).compare(worth(b)) * (max ? 1 : -1) >= 0 ? a : b), null);

  const dots = (scale: PlotScale) => (
    <>
      {kept.map(([x, y], i) => (
        <circle key={i} cx={scale.x(x)} cy={scale.y(y)} r={4} strokeWidth={1.5} className={clsx(good.includes(kept[i]) ? BLUE_FILL : "fill-none", good.includes(kept[i]) ? "stroke-surface" : "stroke-muted")} />
      ))}
    </>
  );
  const names = problem.names.map(showName) as [string, string];
  const label = `The plan ${showPoint(at)}, which ${fits ? "fits" : "breaks a limit"}, and ${kept.length} kept plans.`;

  return (
    <Widget
      title="Try a plan yourself"
      about="Choose how much of each to make. The table says at once what the plan uses and whether it is allowed."
      result={fits ? `Allowed, worth ${show(value)}` : "Not allowed"}
      onReset={() => { edit(start); clear(); }}
      tries={[
        "Look for a plan of the workshop that is worth more than 2,000. Then try to beat 2,500.",
        "Keep a dozen plans in different places. Filled dots are allowed, hollow ones are not. A shape with straight edges appears.",
        "Show the region and the best plan only when you have a favorite of your own.",
        "Choose “At least 30 of each” and look for any plan that is allowed. Then show the region.",
      ]}
    >
      <Columns>
        {revealed ? (
          <LpPicture problem={problem} label={label}>
            {(scale: Scale) => (
              <>
                {dots(scale)}
                {best.status === "optimal" && <PlanDot scale={scale} at={best.x!} label={`best ${showPoint(best.x!)}`} />}
                <Dot scale={scale} at={now} open label={showPoint(at)} below />
              </>
            )}
          </LpPicture>
        ) : (
          <Plot x={[0, view[0]]} y={[0, view[1]]} names={names} label={label} height={320}>
            {(scale) => <>{dots(scale)}<Dot scale={scale} at={now} open={!fits} label={showPoint(at)} /></>}
          </Plot>
        )}
        <div className="space-y-3">
          {names.map((name, axis) => (
            <Slider key={name} label={`Amount ${name}`} value={now[axis]} min={0} max={ends[axis]} step={step} onChange={(v) => setPlan(axis === 0 ? [v, now[1]] : [now[0], v])} />
          ))}
          <div className="flex flex-wrap gap-1.5 print:hidden">
            <button type="button" className={button} onClick={() => setKept((old) => [...old.slice(-59), now])}>Keep this plan</button>
          </div>
          <Checkbox checked={revealed} onChange={setRevealed}>Show the region and the best plan</Checkbox>
        </div>
      </Columns>
      <Usage problem={problem} at={at} />
      <Facts
        items={[
          { label: "This plan", value: show(value), note: fits ? "allowed" : "not allowed" },
          { label: "Best plan you kept", value: record ? show(worth(record)) : "none yet", note: record ? showPoint(record.map((v) => Fraction.of(String(v)))) : undefined },
          ...(revealed ? [{ label: "Best of all", value: best.status === "optimal" ? show(best.value!) : best.status === "infeasible" ? "no plan" : "no limit", note: best.status === "optimal" ? showPoint(best.x!) : undefined }] : []),
        ]}
      />
      {revealed && best.status === "infeasible" && <Remark>No plan satisfies all limits, so there is no region to show.</Remark>}
      {revealed && best.status === "unbounded" && <Remark>The region never ends in a direction that improves the plan. A limit is missing in this model.</Remark>}
      <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={change} />
    </Widget>
  );
}

function Usage({ problem, at }: { problem: LinearProgram; at: Fraction[] }) {
  const gap = ({ relation, rhs }: Constraint, used: Fraction) => {
    const room = relation === ">=" ? used.minus(rhs) : rhs.minus(used);
    const broken = relation === "=" ? room.sign !== 0 : room.sign < 0;
    if (broken) return { broken, words: `broken by ${show(room.abs())}` };
    return { broken, words: room.sign === 0 ? "binding, nothing left" : relation === ">=" ? `surplus ${show(room)}` : `slack ${show(room)}` };
  };
  return (
    <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="What the plan uses">
      <table className="w-full min-w-[300px] text-left text-xs text-ink">
        <thead className="text-muted"><tr>{["Limit", "This plan", "What is left"].map((head) => <th key={head} className="pb-1 pr-3 font-normal">{head}</th>)}</tr></thead>
        <tbody>
          {problem.constraints.map((one, i) => {
            const used = dot(one.coefficients, at);
            const { broken, words } = gap(one, used);
            return (
              <tr key={i} className="border-t border-hairline">
                <td className="py-1.5 pr-3 font-mono">{showConstraint(one, problem.names)}</td>
                <td className="py-1.5 pr-3 font-mono">{show(used)}</td>
                <td className={clsx("py-1.5", broken && "font-semibold text-red-700 dark:text-red-400")}>{words}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
