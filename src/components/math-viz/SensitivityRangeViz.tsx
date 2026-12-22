"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Slider } from "@/components/kit/Controls";
import { BLUE, Dot, HALO, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { number, usd, usdChange } from "@/lib/format";
import { showPoint } from "@/lib/or/notation";
import { linearProgram, simplex } from "@/lib/or/simplex";
import { shadowPrices, slope, valueCurve } from "@/lib/or/value-curve";

/** max 40 x1 + 30 x2 with 2 x1 + x2 <= 10 and x1 + 2 x2 <= hours */
const workshop = (hours: number) => linearProgram("max", [40, 30], [[[2, 1], "<=", 10], [[1, 2], "<=", hours]]);
const RESOURCE = 1;
const CURVE = valueCurve(workshop(0), RESOURCE, 0, 25)!;
const LINE = CURVE.map(({ at, value }): Position => [at.toNumber(), value.toNumber()]);

export function SensitivityRangeViz() {
  const [hours, setHours] = useState(11);

  const solution = simplex(workshop(hours), "largest");
  const { more, less } = shadowPrices(workshop(hours), RESOURCE)!;
  const [gain, loss] = [more!.price.toNumber(), less!.price.toNumber()];
  // The straight piece of the curve that b2 is on, taking the one to the right at a corner
  const start = CURVE.findLast((point, i) => i < CURVE.length - 1 && point.at.compare(hours) <= 0)!;
  const end = more!.until;

  return (
    <Widget
      title="What is one more assembly hour worth?"
      about="Maximize 40x₁ + 30x₂ with 2x₁ + x₂ ≤ 10 machining hours and x₁ + 2x₂ ≤ b₂ assembly hours. Change b₂."
      result={`Shadow price ${number(gain)} USD/h`}
      onReset={() => setHours(11)}
      tries={[
        "Move b₂ anywhere between 5 and 20. Profit changes, but the price of an hour stays 6.67 USD: the same two constraints decide the plan.",
        "Stop exactly at 5 or 20. At a corner of the curve, one hour more and one hour less have different prices.",
        "Go past 20. Assembly is no longer scarce, so more hours are worth nothing.",
      ]}
    >
      <Columns>
        <Plot x={[0, 25]} y={[0, 340]} names={["assembly hours b₂", "best profit Z (USD)"]} height={260} label={`Best profit for each number of assembly hours. At ${hours} hours it is ${usd(solution.value!.toNumber())}.`}>
          {(scale) => (
            <>
              <polyline points={scale.points(LINE)} strokeWidth={2} className={clsx("fill-none", BLUE)} />
              {LINE.slice(1).map(([x, y], i) => {
                const [fromX, fromY] = LINE[i];
                return (
                  <text key={x} x={scale.x((fromX + x) / 2) + (i === 0 ? 8 : 0)} y={scale.y((fromY + y) / 2) + (i === 0 ? 4 : 20)} textAnchor={i === 0 ? "start" : "middle"} className={clsx("fill-ink text-[10px]", HALO)}>
                    slope {number(slope(CURVE, i).toNumber())}
                  </text>
                );
              })}
              {LINE.slice(1, -1).map(([x, y]) => <circle key={x} cx={scale.x(x)} cy={scale.y(y)} r={3.5} strokeWidth={1.5} className={clsx("fill-surface", BLUE)} />)}
              <Dot scale={scale} at={[hours, solution.value!.toNumber()]} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Slider label="Assembly hours b₂" value={hours} shown={`${hours} h`} min={2} max={25} step={0.5} onChange={setHours} />
          <Facts
            items={[
              { label: "Best profit", value: usd(solution.value!.toNumber()) },
              { label: "Best plan (x₁, x₂)", value: showPoint(solution.x!) },
              { label: "One hour more", value: usdChange(gain) },
              { label: "One hour less", value: usdChange(-loss) },
            ]}
          />
        </div>
      </Columns>
      <Remark>
        {gain !== loss
          ? `Corner at b₂ = ${hours}: one hour less costs ${usd(loss)}, but one hour more adds only ${usd(gain)}. Two different bases meet here.`
          : end
            ? `Between b₂ = ${start.at} and ${end} every extra hour is worth ${usd(gain)}.`
            : `From b₂ = ${start.at} on, extra hours are worth nothing, because assembly has hours to spare.`}
      </Remark>
    </Widget>
  );
}
