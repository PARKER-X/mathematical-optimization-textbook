"use client";

import React, { useState } from "react";
import { Bars } from "@/components/kit/Bars";
import { Slider } from "@/components/kit/Controls";
import { BLUE, Curve, DASHED_INK, Dot, Key, Note, ORANGE, Plot } from "@/components/kit/Plot";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { CHANNELS, marginal, splitBudget } from "@/lib/cases/ad-budget";
import { usd } from "@/lib/format";

const START = 200;
const COLOURS = [BLUE, ORANGE, "stroke-ink"];

export function AdBudgetCase() {
  const [budget, setBudget] = useState(START);
  const { price, spend, conversions } = splitBudget(budget);
  const unused = CHANNELS.filter((_, i) => spend[i] === 0);

  return (
    <Widget
      title="Case study 9: where should the next dollar go?"
      about="Each curve shows how many conversions the next 1,000 USD bring on one channel. Every channel wears out. Change the total budget B."
      result={`${conversions.toFixed(1)} conversions`}
      onReset={() => setBudget(START)}
      tries={[
        "Lower the budget to 50,000 USD. Channel 3 gets nothing: even its first 1,000 USD would bring only 1.5 conversions, and the others still bring 1.75.",
        "Raise it to 80,000 USD. The dashed line falls below 1.5 and channel 3 joins in.",
        "Go from 200,000 to 400,000 USD. Twice the money brings only 50% more conversions.",
      ]}
    >
      <Columns>
        <Plot
          x={[0, 150]}
          y={[0, 4.8]}
          names={["spent on the channel (1,000 USD)", "conversions per extra 1,000 USD"]}
          label={`Return on the next 1,000 USD for three channels. All channels in use meet at ${price.toFixed(3)}.`}
        >
          {(scale) => (
            <>
              {CHANNELS.map((channel, i) => (
                <Curve key={channel.name} scale={scale} of={(x) => marginal(channel, x)} className={COLOURS[i]} />
              ))}
              <polyline points={scale.points([[0, price], [150, price]])} strokeWidth={1.5} className={DASHED_INK} />
              <Key scale={scale} at={[110, 4.5]} lines={CHANNELS.map(({ name }, i) => ({ name, className: COLOURS[i] }))} />
              <Note scale={scale} at={[148, price + 0.12]} anchor="end">μ* = {price.toFixed(3)}</Note>
              {spend.map((money, i) => money > 0 && <Dot key={i} scale={scale} at={[money, price]} open />)}
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Slider label="Marketing budget B" value={budget} shown={usd(budget * 1000)} min={10} max={400} step={10} onChange={setBudget} />
          <Bars items={CHANNELS.map(({ name }, i) => ({ label: name, value: spend[i], of: budget, shown: usd(Math.round(spend[i] * 1000)) }))} />
        </div>
      </Columns>
      <Remark>
        At the optimum the next 1,000 USD bring the same on every channel in use: μ* = {price.toFixed(3)} conversions. If one channel brought more, you would move money there.
        {unused.length > 0 && ` ${unused.map(({ name }) => name).join(" and ")} would bring less from the start, so nothing is spent there.`}
      </Remark>
    </Widget>
  );
}
