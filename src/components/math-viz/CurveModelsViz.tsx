"use client";

import React, { useMemo, useState } from "react";
import { Choice, Slider } from "@/components/kit/Controls";
import { BLUE, Dot, Key, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { type Curve, curveModels } from "@/lib/or/curve-models";
import { simplex } from "@/lib/or/simplex";

const CURVES: Record<string, { name: string; curve: Curve }> = {
  discount: { name: "Discount", curve: [[0, 0], [2, 8], [4, 12], [6, 14], [8, 15]] },
  overtime: { name: "Overtime", curve: [[0, 0], [2, 1], [4, 4], [6, 9], [8, 16]] },
  both: { name: "First one, then the other", curve: [[0, 0], [2, 6], [4, 7], [6, 8], [8, 14]] },
};
const MODELS: Record<keyof typeof curveModels, string> = {
  bigM: "Big M", neighbors: "Neighbors", twoBits: "Two bits", onePiece: "One piece", fillUp: "Fill up",
};
const AMOUNTS = Array.from({ length: 17 }, (_, i) => i / 2);

/** One cost curve, five models, and what the relaxation of each model believes. */
export function CurveModelsViz() {
  const [shape, setShape] = useState("discount");
  const [model, setModel] = useState<keyof typeof curveModels>("bigM");
  const [amount, setAmount] = useState(5);
  const { curve } = CURVES[shape];
  const believed = useMemo(
    () => AMOUNTS.map((x): Position => [x, simplex(curveModels[model](CURVES[shape].curve, x).problem).value!.toNumber()]),
    [shape, model]
  );
  const { problem, limits } = curveModels[model](curve, amount);
  const k = Math.min(3, curve.findIndex(([a], i) => i > 0 && amount <= a) - 1);
  const [[a, f], [b, g]] = [curve[k], curve[k + 1]];
  const real = f + ((g - f) * (amount - a)) / (b - a);
  const bound = believed[amount * 2][1];
  const exact = Math.abs(real - bound) < 1e-9;
  const everywhere = believed.every(([x, y]) => { const i = curve.findIndex(([at]) => at === x); return i < 0 || Math.abs(curve[i][1] - y) < 1e-9; });
  const number = (value: number) => Number(value.toFixed(2));

  return (
    <Widget
      title="Five models of one curve"
      about="All five models give the right cost when the switches are whole. The orange line shows what they believe when fractions are allowed."
      result={`${number(bound)} instead of ${number(real)}`}
      onReset={() => { setShape("discount"); setModel("bigM"); setAmount(5); }}
      tries={[
        "Go through the five models. The orange line moves only for big M.",
        "Choose “Overtime”. Now the orange line lies on the curve. Such a curve needs no switches at all.",
        "Choose “First one, then the other”, and find the amounts where the relaxation is right.",
      ]}
    >
      <Columns>
        <Plot x={[0, 8]} y={[0, 16]} names={["amount", "cost"]} label={`The real cost of ${amount} is ${number(real)}. The relaxation believes ${number(bound)}.`}>
          {(scale) => (
            <>
              <polyline points={scale.points(curve)} strokeWidth={2.5} className={`fill-none ${BLUE}`} />
              <polyline points={scale.points(believed)} strokeWidth={2.5} strokeDasharray="6 4" className={`fill-none ${ORANGE}`} />
              <Dot scale={scale} at={[amount, bound]} open />
              <Dot scale={scale} at={[amount, real]} />
              <Key scale={scale} at={[0.4, 15]} lines={[{ name: "real cost", className: BLUE }, { name: "with fractions", className: ORANGE }]} />
            </>
          )}
        </Plot>
        <div className="space-y-4">
          <Choice label="Curve" value={shape} options={Object.fromEntries(Object.entries(CURVES).map(([key, { name }]) => [key, name]))} onChange={setShape} />
          <Choice label="Model" value={model} options={MODELS} onChange={setModel} />
          <Slider label="Amount" value={amount} min={0} max={8} step={0.5} onChange={setAmount} />
        </div>
      </Columns>
      <Facts items={[
        { label: "Real cost", value: number(real) },
        { label: "With fractions", value: number(bound) },
        { label: "Limits for one curve", value: limits },
        { label: "Variables for one curve", value: problem.names.length },
      ]} />
      <Remark>
        {everywhere ? "The curve gets steeper all the time, so the cheapest pieces are used first by themselves. No fraction can cheat here."
          : exact ? "At this amount, the relaxation is right. At others it is not."
          : model === "bigM" ? "The switches share their 1 among several pieces, and the large numbers in the limits let the cost fall far below the curve."
          : "The orange line is a rope pulled tight under the curve. No relaxation of this curve alone can lie higher."}
      </Remark>
    </Widget>
  );
}
