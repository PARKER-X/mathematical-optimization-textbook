"use client";

import React, { useMemo, useState } from "react";
import { Bars } from "@/components/kit/Bars";
import { Slider } from "@/components/kit/Controls";
import { BLUE, Dot, HALO, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { ASSETS, deviationAlone, highestReturn, type Portfolio, solvePortfolio } from "@/lib/cases/portfolio";

const START = { target: 0.11, cap: 0.6 };
const percent = (value: number, digits: number) => `${(value * 100).toFixed(digits)}%`;
const at = ({ deviation, expected }: Portfolio): Position => [deviation * 100, expected * 100];

/** The least risk for every return from 7% up to the highest possible one */
function frontier(cap: number) {
  const highest = highestReturn(cap);
  const targets = Array.from({ length: 41 }, (_, i) => 0.07 + (i / 40) * (highest - 0.07));
  return targets.flatMap((target) => solvePortfolio(target, cap) ?? []).map(at);
}

export function PortfolioCase() {
  const [{ target, cap }, set] = useState(START);
  const best = solvePortfolio(target, cap);
  const line = useMemo(() => frontier(cap), [cap]);
  const highest = highestReturn(cap);

  return (
    <Widget
      title="Case study 7: how much risk does a return cost?"
      about="Four assets. The curve joins the mixes with the least risk for each return. Choose a target return and the largest share that one asset may have."
      result={best ? `Risk ${percent(best.deviation, 2)}` : "Target out of reach"}
      onReset={() => set(START)}
      tries={[
        "Raise the target return from 11% to 16%. Bonds disappear from the mix and the risk almost doubles.",
        "Lower the target to 8%. The mix still earns 9.41%, because the safest mix of all earns more than you ask for.",
        "Go back to 11% and lower the max weight to 30%. The risk goes up, because the cap forbids the best mix.",
      ]}
    >
      <Columns>
        <Plot
          x={[5, 35]}
          y={[5, 20]}
          names={["risk (standard deviation, %)", "expected return (%)"]}
          label={`The least risk for each return, and the four assets held alone.${best ? ` The chosen mix has a risk of ${percent(best.deviation, 2)} and a return of ${percent(best.expected, 2)}.` : ""}`}
        >
          {(scale) => (
            <>
              <polyline points={scale.points(line)} strokeWidth={2} className={`fill-none ${BLUE}`} />
              {ASSETS.map(({ name, mean }, i) => (
                <g key={name}>
                  <circle cx={scale.x(deviationAlone(i) * 100)} cy={scale.y(mean * 100)} r={4} className="fill-ink" />
                  <text x={scale.x(deviationAlone(i) * 100)} y={scale.y(mean * 100) + 16} textAnchor="middle" className={`fill-ink text-[11px] ${HALO}`}>{name}</text>
                </g>
              ))}
              {best && <Dot scale={scale} at={at(best)} />}
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Slider label={<>Target return R<sub>min</sub></>} value={Math.round(target * 1000)} shown={percent(target, 1)} min={70} max={170} step={5} onChange={(value) => set({ target: value / 1000, cap })} />
          <Slider label="Max single-asset weight" value={Math.round(cap * 100)} shown={percent(cap, 0)} min={30} max={100} step={5} onChange={(value) => set({ target, cap: value / 100 })} />
          {best && <Bars items={ASSETS.map(({ name, mean }, i) => ({ label: `${name} (earns ${percent(mean, 0)})`, value: best.weights[i], of: 1, shown: percent(best.weights[i], 2) }))} />}
        </div>
      </Columns>
      <Remark>
        {!best
          ? `With at most ${percent(cap, 0)} in one asset, no mix earns more than ${percent(highest, 1)}.`
          : best.expected > target + 1e-6
            ? `The best mix earns ${percent(best.expected, 2)}, more than the ${percent(target, 1)} you ask for. The target does not bind: no mix under this cap is safer.`
            : `The target binds: the mix earns exactly ${percent(target, 1)}. Every mix with less risk earns less.`}
      </Remark>
    </Widget>
  );
}
