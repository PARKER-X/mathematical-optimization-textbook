"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { LpPicture, PlanDot, viewOf } from "@/components/kit/LpPicture";
import { ORANGE } from "@/components/kit/Plot";
import { type Preset, ProblemEditor, useProblem } from "@/components/kit/ProblemEditor";
import { AtStep, Steps } from "@/components/kit/Steps";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { dot, ONE, ZERO } from "@/lib/or/fraction";
import { show, showConstraint, showName, showPoint } from "@/lib/or/notation";
import { corners, type Point } from "@/lib/or/plane";
import { type Constraint, isFeasible, type LinearProgram, simplex } from "@/lib/or/simplex";

const APEX = "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80";
const PRESETS: Preset[] = [
  { label: "Apex workshop", text: APEX },
  { label: "With an order", text: "max 40x1 + 50x2; 2x1 + x2 <= 100; x1 + 2x2 <= 80; x2 >= 10; x1 <= 45" },
  { label: "Limits that contradict", text: "max 3x1 + 2x2; x1 + x2 <= 4; 2x1 + 2x2 >= 12" },
  { label: "Open region", text: "min 6x1 + 4x2; x1 + x2 >= 5; 2x1 + x2 >= 7" },
];

/** Draws the region one limit at a time, and then works out its corners. */
export function CutRegionViz() {
  const { text, problem, error, start, edit } = useProblem(APEX, { variables: [2, 2], constraints: 6 });
  const [step, setStep] = useState(0);
  if (!problem) throw new Error(`CutRegionViz cannot read its problem: ${start}`);

  const { constraints, names, objective } = problem;
  const last = constraints.length + 1;
  const upTo = (step: number): LinearProgram => ({ ...problem, constraints: constraints.slice(0, Math.min(step, constraints.length)) });
  const all = corners(problem);
  const best = simplex(problem);
  const change = (to: string) => { edit(to); setStep(0); };

  return (
    <Widget
      title="Cut the region out, one limit at a time"
      about="Each limit keeps one side of a line. What is left after the last one is the region of all plans that are allowed."
      result={step < last ? `${step} of ${constraints.length} ${constraints.length === 1 ? "limit" : "limits"}` : all.length === 0 ? "Nothing is left" : `${all.length} ${all.length === 1 ? "corner" : "corners"}`}
      onReset={() => change(start)}
      tries={[
        "Step through the workshop. Before the first limit the region is the whole quarter, because amounts are not negative.",
        "Choose “Limits that contradict”. The second limit cuts away the last bit of the region.",
        "Choose “Open region”. The region has corners and still goes on for ever.",
        "Add a limit to the workshop that changes nothing, for example x1 <= 90.",
      ]}
    >
      <Columns>
        <AtStep step={Math.min(step, last)} last={last}>
          {(step) => {
            const now = constraints[step - 1];
            return (
              <LpPicture problem={upTo(step)} view={viewOf(problem)} label={`The region after ${Math.min(step, constraints.length)} limits.`} lines={constraints.slice(0, step).map((one) => showConstraint(one, names))}>
                {(scale) => (
                  <>
                    {now && <polyline points={scale.path(scale.line(now.coefficients, now.rhs))} strokeWidth={2.5} className={clsx("fill-none", ORANGE)} />}
                    {now && <circle cx={scale.x(testPoint(now)[0].toNumber())} cy={scale.y(testPoint(now)[1].toNumber())} r={4} className="fill-ink" />}
                    {step === last && all.map((corner, i) => (
                      <circle key={i} cx={scale.x(corner[0].toNumber())} cy={scale.y(corner[1].toNumber())} r={4} strokeWidth={1.5} className="fill-surface stroke-ink" />
                    ))}
                    {step === last && best.status === "optimal" && <PlanDot scale={scale} at={best.x!} label={showPoint(best.x!)} />}
                  </>
                )}
              </LpPicture>
            );
          }}
        </AtStep>
        <div className="font-mono text-[13px] text-ink">
          {constraints.map((one, i) => <p key={i} className={clsx("py-0.5", i + 1 === step && "font-bold", i + 1 > step && "text-muted print:text-ink")}>{showConstraint(one, names)}</p>)}
        </div>
      </Columns>
      <Steps
        step={Math.min(step, last)}
        last={last}
        onStep={setStep}
        explain={(step) => {
          if (step === 0) return <p>No amount can be negative. So every plan lies in this quarter of the plane, to the right of one axis and above the other.</p>;
          if (step === last) return <p>{all.length === 0 ? "No point is left, so there is no corner and no plan." : `The corners are where two edges cross. ${best.status === "optimal" ? `The best one is ${showPoint(best.x!)}.` : "The region goes on for ever in a direction that improves the plan, so no corner is best."}`}</p>;
          return <p>{explain(constraints[step - 1], names)}</p>;
        }}
      />
      {all.length > 0 && step >= last && (
        <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="The corners">
          <table className="w-full min-w-[280px] text-left text-xs text-ink">
            <thead className="text-muted"><tr><th className="pb-1 font-normal">Corner</th><th className="pb-1 font-normal">Where these meet</th><th className="pb-1 font-normal">Worth</th></tr></thead>
            <tbody>
              {all.map((corner, i) => (
                <tr key={i} className={clsx("border-t border-hairline", best.x && best.status === "optimal" && dot(objective, corner).equals(best.value!) && "font-bold")}>
                  <td className="whitespace-nowrap py-1.5 pr-3 font-mono">{showPoint(corner)}</td>
                  <td className="py-1.5 pr-2 font-mono">{edgesAt(problem, corner).join(", ")}</td>
                  <td className="py-1.5 font-mono">{show(dot(objective, corner))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {best.status === "optimal" && all.filter((corner) => dot(objective, corner).equals(best.value!)).length > 1 && step >= last && <Remark>Two corners share the best value. Every point on the edge between them is worth the same.</Remark>}
      <ProblemEditor text={text} error={error} presets={PRESETS} onEdit={change} />
    </Widget>
  );
}

/** Zero is the easiest point to test. A line through zero needs another one. */
function testPoint({ coefficients, rhs }: Constraint): Point {
  if (rhs.sign !== 0) return [ZERO, ZERO];
  return coefficients[0].sign !== 0 ? [ONE, ZERO] : [ZERO, ONE];
}

function edgesAt({ constraints, names }: LinearProgram, corner: Point) {
  return [
    ...constraints.filter((one) => dot(one.coefficients, corner).equals(one.rhs)).map((one) => showConstraint({ ...one, relation: "=" }, names)),
    ...names.flatMap((name, j) => (corner[j].sign === 0 ? [`${showName(name)} = 0`] : [])),
  ];
}

function explain(one: Constraint, names: string[]) {
  const { coefficients, relation, rhs } = one;
  const hits = names.flatMap((name, j) => (coefficients[j].sign === 0 || rhs.over(coefficients[j]).sign < 0 ? [] : [`${showName(name)} = ${show(rhs.over(coefficients[j]))}`]));
  const line = `${showConstraint({ ...one, relation: "=" }, names)} is a straight line${rhs.sign !== 0 && hits.length > 0 ? `. It meets the ${hits.length > 1 ? "axes" : "axis"} at ${hits.join(" and ")}` : ""}.`;
  if (relation === "=") return `${line} Only the points on the line itself are allowed.`;
  const test = testPoint(one);
  const works = isFeasible({ goal: "max", objective: coefficients, names, constraints: [one] }, test);
  return `${line} Which side is allowed? Test the marked point ${showPoint(test)}: ${show(dot(coefficients, test))} ${relation === "<=" ? "≤" : "≥"} ${show(rhs)} is ${works ? "true, so its side stays" : "false, so the other side stays"}.`;
}
