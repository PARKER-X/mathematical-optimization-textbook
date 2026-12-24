"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Slider } from "@/components/kit/Controls";
import { LpPicture, PlanDot } from "@/components/kit/LpPicture";
import { ORANGE } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { roundedMix } from "@/lib/or/cuts";
import { dot, Fraction } from "@/lib/or/fraction";
import { show, showConstraint, showPoint } from "@/lib/or/notation";
import { type Constraint, isFeasible, linearProgram, simplex } from "@/lib/or/simplex";

const PROBLEM = linearProgram("max", [3, 4], [[[3, 5], "<=", 21], [[3, 1], "<=", 18]]);
const NAMES = ["x₁", "x₂"];
const VIEW: [number, number] = [7.4, 5];
const PLANS = Array.from({ length: 48 }, (_, i) => [i % 8, Math.floor(i / 8)]).filter((plan) => isFeasible(PROBLEM, plan.map(Fraction.of)));
const START = simplex(PROBLEM).value!;
const BEST = 19;
const MOST = 6;

/** The reader mixes two limits, rounds, and keeps the cuts that buy something. */
export function CutLabViz() {
  const [weights, setWeights] = useState([6, 0]);
  const [kept, setKept] = useState<Constraint[]>([]);
  const { mix, cut } = roundedMix(PROBLEM.constraints, weights.map((part) => new Fraction(BigInt(part), 12n)));
  const now = { ...PROBLEM, constraints: [...PROBLEM.constraints, ...kept] };
  const plan = simplex(now);
  const [x, value] = [plan.x!, plan.value!];
  const nothing = cut.coefficients.every((one) => one.sign === 0);
  const cuts = !nothing && dot(cut.coefficients, x).compare(cut.rhs) > 0;
  const after = simplex({ ...now, constraints: [...now.constraints, cut] }).value!;
  const whole = x.every((one) => one.equals(one.floor()));
  const reset = () => { setWeights([6, 0]); setKept([]); };

  return (
    <Widget
      title="Make your own cuts"
      about="Take a part of each limit, add them, and round. Every cut made in this way keeps all dots."
      result={whole ? "the corner is a dot" : `bound ${show(value)}`}
      onReset={reset}
      tries={[
        "Take 2/12 of both limits. Keep the cut, and see where the best corner goes.",
        "Then take 7/12 and 1/12. After this second cut, the corner is a dot.",
        "Start again with the two buttons. They use the rows of the simplex method. These cuts are always right for the first corner, but they are not always strong.",
      ]}
    >
      <Columns>
        <LpPicture problem={now} view={VIEW} label={`The region after ${kept.length} cuts. The best corner is ${showPoint(x)} with the value ${show(value)}.`}>
          {(scale) => (
            <>
              {!nothing && <polyline points={scale.path(scale.line(cut.coefficients, cut.rhs))} strokeWidth={2.5} strokeDasharray={cuts ? undefined : "3 4"} className={clsx("fill-none", ORANGE)} />}
              {PLANS.map(([a, b]) => <circle key={`${a},${b}`} cx={scale.x(a)} cy={scale.y(b)} r={3.5} className="fill-ink" />)}
              <PlanDot scale={scale} at={x} label={showPoint(x)} />
            </>
          )}
        </LpPicture>
        <div className="space-y-3 text-xs text-ink">
          {["3x₁ + 5x₂ ≤ 21", "3x₁ + x₂ ≤ 18"].map((name, i) => (
            <Slider key={name} label={`Part of ${name}`} value={weights[i]} shown={`${weights[i]}/12`} min={0} max={12} onChange={(part) => setWeights(weights.map((old, j) => (j === i ? part : old)))} />
          ))}
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            <dt className="text-muted">The mix</dt>
            <dd className="font-mono">{nothing ? "nothing yet" : decimals(mix)}</dd>
            <dt className="text-muted">Rounded</dt>
            <dd className="font-mono font-semibold">{nothing ? "nothing left" : showConstraint(cut, NAMES)}</dd>
          </dl>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={clsx(button, "disabled:opacity-50")} disabled={!cuts || kept.length >= MOST} onClick={() => setKept([...kept, cut])}>Keep this cut</button>
            <button type="button" className={button} onClick={() => setWeights([11, 5])}>From the row of x₁</button>
            <button type="button" className={button} onClick={() => setWeights([3, 9])}>From the row of x₂</button>
          </div>
          <p>{kept.length ? `Kept: ${kept.map((one) => showConstraint(one, NAMES)).join(" · ")}` : "No cut kept yet."}</p>
        </div>
      </Columns>
      <Facts items={[
        { label: "Bound at the start", value: show(START) },
        { label: "Bound now", value: show(value) },
        { label: "With the orange cut", value: show(nothing ? value : after) },
        { label: "Best dot", value: BEST },
      ]} />
      <Remark>
        {whole ? `The best corner is the dot ${showPoint(x)}. No box was split, and ${BEST} is proved to be the best value.`
          : cuts && after.compare(value) < 0 ? `This cut removes the best corner and brings the bound down by ${show(value.minus(after))}.`
          : cuts ? "This cut removes the best corner, but another corner is just as good. Alone, it does not move the bound."
          : "This limit is true, but the best corner satisfies it. It is of no use here."}
      </Remark>
    </Widget>
  );
}

/** Shares of a twelfth are easier to compare as decimals */
function decimals({ coefficients, rhs }: Constraint) {
  const [a, b, c] = [...coefficients, rhs].map((value) => value.toDecimal(2).replace(/\.?0+$/, ""));
  const terms = [[a, "x₁"], [b, "x₂"]].filter(([value]) => value !== "0").map(([value, name]) => `${value === "1" ? "" : value}${name}`);
  return `${terms.join(" + ")} ≤ ${c}`;
}
