"use client";

import React, { useState } from "react";
import { Choice, Slider } from "@/components/kit/Controls";
import { Curve, DASHED_INK, Dot, HALO, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";

const FUNCTIONS = {
  convex: (x: number) => 0.25 * x * x + 0.5,
  nonconvex: (x: number) => 0.12 * x * x + 1.1 * Math.cos(1.6 * x) + 1.5,
};
type Kind = keyof typeof FUNCTIONS;

const [LEFT, RIGHT] = [-2.4, 2.6];
const STEP = 0.02;

/** The point that is the share λ of the left end and 1 − λ of the right end: on the curve and on the chord */
function between(f: (x: number) => number, share: number) {
  const x = share * LEFT + (1 - share) * RIGHT;
  return { x, curve: f(x), chord: share * f(LEFT) + (1 - share) * f(RIGHT) };
}

const START = { kind: "convex" as Kind, share: 0.5 };

export function ConvexVsNonconvexViz() {
  const [{ kind, share }, set] = useState(START);
  const f = FUNCTIONS[kind];
  const { x, curve, chord } = between(f, share);
  const holds = curve <= chord + 1e-9;
  // Every share on the slider at which the curve is above the chord
  const failing = Array.from({ length: 1 / STEP + 1 }, (_, i) => i * STEP).filter((one) => {
    const at = between(f, one);
    return at.curve > at.chord + 1e-9;
  });

  return (
    <Widget
      title="Does the chord stay above the curve?"
      about="A function is convex if every chord lies on or above its graph: f(λx₁ + (1−λ)x₂) ≤ λf(x₁) + (1−λ)f(x₂). Slide λ along the chord."
      result={holds ? "Chord above" : "Chord below"}
      onReset={() => set(START)}
      tries={[
        "With the convex function, slide λ from 0 to 1. The chord never dips below the curve.",
        "Choose the nonconvex function and slide again. In the middle the curve rises above the chord. One such point is enough to break convexity.",
      ]}
    >
      <Columns>
        <Plot x={[-3.5, 3.5]} y={[0, 4.2]} names={["x", "f(x)"]} height={260} label={`A ${kind} function and a chord between two of its points. At λ = ${share.toFixed(2)} the chord is ${holds ? "on or above" : "below"} the curve.`}>
          {(scale) => (
            <>
              <Curve scale={scale} of={f} />
              <polyline points={scale.points([LEFT, RIGHT].map((end): Position => [end, f(end)]))} strokeWidth={1.75} className={DASHED_INK} />
              <line x1={scale.x(x)} x2={scale.x(x)} y1={scale.y(curve)} y2={scale.y(chord)} strokeWidth={4} className="stroke-ink" />
              {[LEFT, RIGHT].map((end, i) => (
                <g key={end}>
                  <circle cx={scale.x(end)} cy={scale.y(f(end))} r={4} className="fill-ink" />
                  <text x={scale.x(end)} y={scale.y(f(end)) - 9} textAnchor="middle" className={`fill-ink text-[11px] font-semibold ${HALO}`}>{i === 0 ? "x₁" : "x₂"}</text>
                </g>
              ))}
              <Dot scale={scale} at={[x, chord]} label="chord" open below={!holds} />
              <Dot scale={scale} at={[x, curve]} label="curve" below={holds} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Choice label="Function" value={kind} options={{ convex: "Convex", nonconvex: "Nonconvex" }} onChange={(value) => set({ kind: value, share })} />
          <Slider label="Share λ of the left end" value={share} shown={share.toFixed(2)} min={0} max={1} step={STEP} onChange={(value) => set({ kind, share: value })} />
          <Facts
            items={[
              { label: "Height of the chord", value: chord.toFixed(2) },
              { label: "Height of the curve", value: curve.toFixed(2) },
            ]}
          />
        </div>
      </Columns>
      <Remark>
        {failing.length === 0
          ? "For this chord the inequality holds at every λ. Convexity asks for that on every chord, and this function passes."
          : `${holds ? "Here the chord is above the curve, but that is not enough:" : "The curve is above the chord, so this function is not convex:"} for λ from ${failing[0].toFixed(2)} to ${failing.at(-1)!.toFixed(2)} the inequality fails.`}
      </Remark>
    </Widget>
  );
}
