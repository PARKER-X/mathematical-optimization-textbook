"use client";

import React, { useState } from "react";
import { Presets, Slider } from "@/components/kit/Controls";
import { LpPicture, PlanDot } from "@/components/kit/LpPicture";
import { DASHED_INK, Note, ORANGE } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { usd, usdChange } from "@/lib/format";
import { dot } from "@/lib/or/fraction";
import { showPoint } from "@/lib/or/notation";
import { corners, type Point } from "@/lib/or/plane";
import { solveWorkshop, workshop } from "@/lib/or/workshop";

const START = { machining_hours: 100, assembly_hours: 80, profit_valve: 40, profit_pump: 50 };

const PRESETS = [
  { label: "Workshop", request: START },
  { label: "Small workshop", request: { machining_hours: 10.5, assembly_hours: 11, profit_valve: 40, profit_pump: 30 } },
  { label: "Two best corners", request: { ...START, profit_pump: 20 } },
  { label: "Three limits in one corner", request: { ...START, machining_hours: 8, assembly_hours: 16 } },
];

export function LPFeasibleRegionViz() {
  const [request, setRequest] = useState(START);
  const change = (part: Partial<typeof START>) => setRequest((old) => ({ ...old, ...part }));
  const { machining_hours, assembly_hours, profit_valve, profit_pump } = request;

  const problem = workshop(request);
  const { shadow_prices, slack, directional_duals, degenerate } = solveWorkshop(request);
  const all = corners(problem).map((corner) => ({ corner, profit: dot(problem.objective, corner) }));
  const best = all.reduce((a, b) => (b.profit.compare(a.profit) > 0 ? b : a)).profit;
  const plans = all.filter(({ profit }) => profit.equals(best)).map(({ corner }) => corner);

  // Two sizes, so that the axes stand still while a slider moves
  const small = Math.max(machining_hours, assembly_hours) <= 16;
  const hours = small ? { min: 4, max: 16, step: 0.5 } : { min: 20, max: 140, step: 5 };
  const end = small ? 9.5 : 80;

  return (
    <Widget
      title="The workshop, its corners and its shadow prices"
      about="A valve (x₁) needs 2 hours of machining and 1 of assembly, a pump (x₂) needs 1 and 2. Change the hours and the profits."
      result={`Profit ${usd(best.toNumber())}`}
      onReset={() => setRequest(START)}
      tries={[
        "Lower the profit per pump from 50. The dashed line tilts, but the best corner stays (40, 20) until the profit falls below 20 USD. Then it jumps.",
        "Choose “Two best corners”. The dashed line lies along an edge, and every plan on that edge earns the same.",
        "Choose “Three limits in one corner”. An hour more and an hour less of machining are no longer worth the same.",
      ]}
    >
      <Presets items={PRESETS} onPick={({ request }) => setRequest(request)} />
      <Columns>
        <LpPicture
          problem={problem}
          view={[end, end]}
          axes={["valves x₁", "pumps x₂"]}
          lines={["machining", "assembly"]}
          label={`Feasible plans of the workshop. The best is ${plans.map(showPoint).join(" or ")} with a profit of ${usd(best.toNumber())}.`}
        >
          {(scale) => {
            const same = scale.line(problem.objective, best);
            return (
              <>
                {same.length === 2 && <polyline points={scale.path(same)} strokeWidth={1.5} className={DASHED_INK} />}
                {plans.length === 2 && <polyline points={scale.path(plans)} strokeWidth={5} strokeLinecap="round" className={ORANGE} />}
                {all.map(({ corner }, i) => (
                  <circle key={i} cx={scale.x(corner[0].toNumber())} cy={scale.y(corner[1].toNumber())} r={3.5} strokeWidth={1.5} className="fill-surface stroke-ink" />
                ))}
                {plans.map((plan: Point, i) => <PlanDot key={i} scale={scale} at={plan} label={showPoint(plan)} />)}
                <Note scale={scale} at={[end * 0.98, end * 0.94]} anchor="end">dashed: equal profit</Note>
              </>
            );
          }}
        </LpPicture>
        <div className="space-y-3">
          <Slider label="Machining hours" value={machining_hours} shown={`${machining_hours} h`} {...hours} onChange={(value) => change({ machining_hours: value })} />
          <Slider label="Assembly hours" value={assembly_hours} shown={`${assembly_hours} h`} {...hours} onChange={(value) => change({ assembly_hours: value })} />
          <Slider label="Profit per valve" value={profit_valve} shown={`${profit_valve} USD`} min={5} max={80} step={5} onChange={(value) => change({ profit_valve: value })} />
          <Slider label="Profit per pump" value={profit_pump} shown={`${profit_pump} USD`} min={5} max={80} step={5} onChange={(value) => change({ profit_pump: value })} />
        </div>
      </Columns>
      <Facts
        items={[
          { label: "One more machining hour", value: usdChange(shadow_prices!.machining_usd_per_hr), note: `${slack.machining} h unused` },
          { label: "One more assembly hour", value: usdChange(shadow_prices!.assembly_usd_per_hr), note: `${slack.assembly} h unused` },
        ]}
      />
      {plans.length === 2 && <Remark>Two corners tie, so every plan on the thick edge between {showPoint(plans[0])} and {showPoint(plans[1])} earns {usd(best.toNumber())}.</Remark>}
      {degenerate && (
        <Remark>
          More limits than needed meet in the best corner. One more machining hour adds {usd(directional_duals!.machining_plus)}, but one hour less costs {usd(directional_duals!.machining_minus)}. For assembly it is {usd(directional_duals!.assembly_plus)} and {usd(directional_duals!.assembly_minus)}.
        </Remark>
      )}
    </Widget>
  );
}
