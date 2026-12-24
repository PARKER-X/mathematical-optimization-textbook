"use client";

import React, { useMemo, useState } from "react";
import { button, Slider } from "@/components/kit/Controls";
import { BLUE_FILL, ORANGE_FILL } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { usd } from "@/lib/format";
import { average, bestPlan, type Factory, inFuture, type Machines, withCrystalBall } from "@/lib/or/futures";

const START = { machines: [60, 60, 0] as Machines, spread: 40, price: 13 };
const NAMES = ["Machine for tables", "Machine for chairs", "Machine for both"];
const FUTURES = ["Tables are loved", "Both the same", "Chairs are loved"];
const [WIDTH, LEFT, ROW] = [420, 60, 26];
const x = (units: number) => LEFT + (units / 120) * (WIDTH - LEFT - 12);

export function FuturesViz() {
  const [{ machines, spread, price }, set] = useState(START);
  const factory = useMemo((): Factory => ({ prices: [10, 10, price], earn: 30, futures: [[60 + spread, 60 - spread], [60, 60], [60 - spread, 60 + spread]] }), [spread, price]);
  const best = useMemo(() => bestPlan(factory), [factory]);
  const known = useMemo(() => withCrystalBall(factory), [factory]);
  const results = factory.futures.map((demand) => inFuture(factory, machines, demand));
  const [now, top] = [average(factory, machines), average(factory, best)];
  const change = (part: Partial<typeof START>) => set({ machines, spread, price, ...part });
  const same = (plan: Machines) => plan.every((size, i) => size === machines[i]);

  return (
    <Widget
      title="Buy before you know"
      about={`Three futures are equally likely. You buy the machines today and see the demand tomorrow. A machine for one product costs 10 USD per unit, a machine for both costs ${price} USD, and each unit sold earns 30 USD.`}
      result={`${usd(Math.round(now))} on average`}
      onReset={() => set(START)}
      tries={[
        "Start with the plan for the average. In which futures does it fail, and what stays unused?",
        "Take the best plan for each single future. Does any of them contain the machine for both? Now take the best plan for all futures.",
        "Make the demand more certain, or the machine for both dearer. When is it no longer worth its price?",
      ]}
    >
      <Columns>
        <svg viewBox={`0 0 ${WIDTH} ${3 * (2 * ROW + 26) + 16}`} role="img" aria-label={factory.futures.map(([tables, chairs], i) => `${FUTURES[i]}: ${tables} tables and ${chairs} chairs are wanted, ${results[i].own[0] + results[i].shared[0]} and ${results[i].own[1] + results[i].shared[1]} are made.`).join(" ")} className="mx-auto w-full max-w-[460px] select-none">
          {factory.futures.map((demand, i) => {
            const y = i * (2 * ROW + 26);
            return (
              <g key={FUTURES[i]}>
                <text x={0} y={y + 13} className="fill-ink text-[12px] font-semibold">{FUTURES[i]}</text>
                <text x={WIDTH - 12} y={y + 13} textAnchor="end" className="fill-ink font-mono text-[11px] font-semibold">{usd(Math.round(results[i].profit))}</text>
                {demand.map((wanted, k) => {
                  const [own, shared, line] = [results[i].own[k], results[i].shared[k], y + 20 + k * ROW];
                  return (
                    <g key={k}>
                      <text x={LEFT - 8} y={line + 13} textAnchor="end" className="fill-ink text-[11px]">{k === 0 ? "tables" : "chairs"}</text>
                      <rect x={x(0)} y={line} width={x(own) - x(0)} height={18} className={BLUE_FILL} />
                      <rect x={x(own)} y={line} width={x(own + shared) - x(own)} height={18} className={ORANGE_FILL} />
                      <rect x={x(0)} y={line} width={x(wanted) - x(0)} height={18} strokeWidth={1.5} className="fill-none stroke-ink" />
                      {wanted > own + shared && <text x={x(own + shared) + 6} y={line + 13} className="fill-ink font-mono text-[10px]">{x(wanted) - x(own + shared) > 60 ? `${wanted - own - shared} missing` : wanted - own - shared}</text>}
                    </g>
                  );
                })}
              </g>
            );
          })}
          <g transform={`translate(${LEFT} ${3 * (2 * ROW + 26) + 4})`} className="text-[10px]">
            <rect width={10} height={10} className={BLUE_FILL} />
            <text x={15} y={9} className="fill-ink">own machine</text>
            <rect x={95} width={10} height={10} className={ORANGE_FILL} />
            <text x={110} y={9} className="fill-ink">machine for both</text>
            <rect x={210} width={10} height={10} strokeWidth={1.5} className="fill-none stroke-ink" />
            <text x={225} y={9} className="fill-ink">wanted</text>
          </g>
        </svg>
        <div className="space-y-3">
          {NAMES.map((name, i) => (
            <Slider key={name} label={name} value={machines[i]} shown={String(machines[i])} min={0} max={120} step={10} onChange={(value) => change({ machines: machines.map((size, k) => (k === i ? value : size)) as Machines })} />
          ))}
          <Slider label="How far the futures lie apart" value={spread} shown={`±${spread}`} min={0} max={60} step={10} onChange={(value) => change({ spread: value })} />
          <Slider label="Price of the machine for both" value={price} shown={usd(price)} min={10} max={20} step={1} onChange={(value) => change({ price: value })} />
        </div>
      </Columns>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={button} onClick={() => change({ machines: [60, 60, 0] })}>Best for the average</button>
        {FUTURES.map((name, i) => i !== 1 && <button key={name} type="button" className={button} onClick={() => change({ machines: bestPlan({ ...factory, futures: [factory.futures[i]] }) })}>Best if “{name}” were certain</button>)}
        <button type="button" className={button} onClick={() => change({ machines: best })}>Best for all futures</button>
      </div>
      <Facts items={[
        { label: "Your plan", value: usd(Math.round(now)) },
        { label: "Best plan", value: usd(Math.round(top)) },
        { label: "If you knew the future", value: usd(Math.round(known)) },
        { label: "Your worst future", value: usd(Math.round(Math.min(...results.map(({ profit }) => profit)))) },
      ]} />
      <Remark>
        {same(best) || top - now < 0.5
          ? known - top < 0.5 ? "This is the best plan, and nobody could do better, even with a perfect forecast." : `This is the best plan for all futures. A perfect forecast would be worth ${usd(Math.round(known - top))} more, and not a dollar beyond that.`
          : same([60, 60, 0]) ? `This plan is perfect for the average demand. It earns ${usd(Math.round(top - now))} less than the best one.` : `The best plan earns ${usd(Math.round(top - now))} more.`}
      </Remark>
    </Widget>
  );
}
