"use client";

import React, { useEffect, useState } from "react";
import { Choice, Slider } from "@/components/kit/Controls";
import { BLUE, Dot, Key, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { type CurveName, CURVES, difference, digitsLost, sharedDigits, tenTo } from "@/lib/or/slope-error";

const EXPONENTS = Array.from({ length: 57 }, (_, i) => -15 + i / 4);
const NAMES = Object.fromEntries(Object.entries(CURVES).map(([key, { name }]) => [key, name])) as Record<CurveName, string>;
const START = { curve: "growth" as CurveName, exponent: -2, sides: "1" as "1" | "2" };

export function SlopeErrorViz() {
  const [{ curve, exponent, sides }, set] = useState(START);
  // The last digits of eˣ may differ between the computer that built the page and the reader's. So draw them only here.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const change = (part: Partial<typeof START>) => set({ curve, exponent, sides, ...part });
  const { f, slope } = CURVES[curve];
  const h = tenTo(exponent);
  const both = sides === "2";
  const guess = difference(f, 1, h, both ? 2 : 1);
  const lost = digitsLost(curve, 1, exponent, both ? 2 : 1);
  const { same, one, two } = sharedDigits(f(1 + h), f(both ? 1 - h : 1));
  const best = Math.min(...EXPONENTS.map((e) => digitsLost(curve, 1, e, both ? 2 : 1)));

  return (
    <Widget
      title="How small should the step be?"
      about="We guess the slope at x = 1 from two values that are a step h apart. The lines show the error of the guess for every step. Both scales go in powers of ten, and lower is better."
      result={`Error ${(10 ** lost).toExponential(0)}`}
      onReset={() => set(START)}
      tries={[
        "Make the step smaller and smaller. Where is the error smallest? Look at the digits of the two values there.",
        "Go to h = 1e-15. How many digits are left that differ?",
        "Take two sides. Is the best step now larger or smaller, and how much better is the guess?",
        "Add 1,000,000 to the curve. The true slope is the same. Why is the guess so much worse?",
      ]}
    >
      <Columns>
        <Plot x={[-15, -1]} y={[-13, 1]} names={["power of ten of the step h", "power of ten of the error"]} height={300} label={`With h = 1e${exponent} the relative error is about 1e${lost.toFixed(0)}.`}>
          {(scale) => ready && (
            <>
              {([[1, ORANGE], [2, BLUE]] as const).map(([side, color]) => (
                <polyline key={side} fill="none" strokeWidth={2} className={color} points={EXPONENTS.map((e) => `${scale.x(e).toFixed(1)},${scale.y(Math.max(-13, Math.min(1, digitsLost(curve, 1, e, side)))).toFixed(1)}`).join(" ")} />
              ))}
              <Dot scale={scale} at={[exponent, Math.max(-13, Math.min(1, lost))] as Position} />
              <Key scale={scale} at={[-14.5, -10]} lines={[{ name: "one side", className: ORANGE }, { name: "two sides", className: BLUE }]} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Choice label="Curve" value={curve} options={NAMES} onChange={(value) => change({ curve: value })} />
          <Choice label="Values" value={sides} options={{ "1": "at 1 + h and at 1", "2": "at 1 + h and at 1 − h" }} onChange={(value) => change({ sides: value })} />
          <Slider label="Step h" value={exponent} shown={`1e${exponent}`} min={-15} max={-1} onChange={(value) => change({ exponent: value })} />
          <Facts items={[{ label: "Guess", value: guess.toFixed(9) }, { label: "True slope", value: slope(1).toFixed(9) }]} />
        </div>
      </Columns>
      <div className="overflow-x-auto font-mono text-sm">
        {[["f(1 + h)", one], [both ? "f(1 − h)" : "f(1)", two]].map(([name, rest]) => (
          <p key={name} className="whitespace-nowrap"><span className="inline-block w-20 text-muted">{name}</span><span className="text-muted">{ready && same}</span><b className="text-ink underline">{ready && rest}</b></p>
        ))}
      </div>
      <Remark>
        {lost < best + 1
          ? "Near the best step. Small enough for the curve to look straight, and large enough to leave many digits that differ."
          : exponent < -7
            ? "Too small. The two values share nearly all of their digits, and the rest is mostly rounding. Dividing by a tiny h makes the rounding large."
            : "Too large. Between the two points the curve bends, so the line through them is not the slope at x = 1."}
      </Remark>
    </Widget>
  );
}
