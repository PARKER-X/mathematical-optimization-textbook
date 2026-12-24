"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Slider } from "@/components/kit/Controls";
import { HALO } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { vanPlan, type Vans, vanTable } from "@/lib/or/stages";

const START = { price: 100, shown: 1 };
const [WIDTH, HEIGHT] = [460, 232];
const x = (year: number) => 46 + year * 92;
const y = (age: number) => 46 + (age - 1) * 68;

export function VanViz() {
  const [{ price, shown }, set] = useState(START);
  const vans: Vans = { price, care: [15, 25, 45], sold: [60, 35, 15], years: 4 };
  const cells = vanTable(vans);
  const all = shown === 5;
  const plan = vanPlan(cells);
  const first = 5 - shown;
  const words = plan.slice(1).map((age) => (age === 1 ? "new" : "keep"));

  return (
    <Widget
      title="Start at the end"
      about="A van is one year old. At the start of each of four years you keep it, or you sell it and buy a new one. After three years it must go, and at the end it is sold. The number in a circle is the lowest cost from there to the end, in thousand USD."
      result={all ? `cost ${cells[0][1].cost}` : `${5 - shown} to go`}
      onReset={() => set(START)}
      tries={[
        "Fill the columns from right to left. Which two numbers does each circle compare?",
        "Look at a circle in the middle. Does its number depend on how the van got there?",
        "Make a new van cheaper or dearer. When does it pay to buy one every year, and when do you keep each van as long as you can?",
      ]}
    >
      <Columns>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={all ? `The plan is ${words.join(", ")}, and it costs ${cells[0][1].cost}.` : `The columns from year ${first + 1} on are filled.`} className="mx-auto w-full max-w-[480px] select-none">
          {cells.map((_, year) => <text key={year} x={x(year)} y={14} textAnchor="middle" className="fill-ink text-[11px] font-semibold">{year === 4 ? "end" : `year ${year + 1}`}</text>)}
          {[1, 2, 3].map((age) => <text key={age} x={0} y={y(age) + 4} className="fill-muted text-[10px]">{age} y.</text>)}
          {cells.slice(0, 4).flatMap((column, year) => column.map((cell, age) => {
            if (age > year + 1) return null;
            const known = year >= first;
            return [cell.keep, cell.renew].map((cost, k) => {
              if (cost === null) return null;
              const to = k === 0 ? age + 1 : 1;
              const best = known && cost === cell.cost;
              const onWay = all && plan[year] === age && plan[year + 1] === to && best;
              return <line key={`${year}${age}${k}`} x1={x(year)} y1={y(age)} x2={x(year + 1)} y2={y(to)} strokeWidth={onWay ? 4 : best ? 2 : 1} className={onWay ? "stroke-[#f47230] dark:stroke-[#e76624]" : best ? "stroke-[#257de0] dark:stroke-[#338ced]" : "stroke-ink opacity-30 [stroke-dasharray:4_4]"} />;
            });
          }))}
          {cells.flatMap((column, year) => column.map((cell, age) => age <= year + 1 && (
            <g key={`${year}${age}`}>
              <circle cx={x(year)} cy={y(age)} r={19} strokeWidth={1.75} className={clsx("stroke-ink", year >= first ? "fill-[#e0eaf7] dark:fill-[#1d3350]" : "fill-surface")} />
              <text x={x(year)} y={y(age) + 4} textAnchor="middle" className="fill-ink font-mono text-[12px] font-semibold">{year >= first ? String(cell.cost).replace("-", "−") : "?"}</text>
            </g>
          )))}
          <text x={x(0) + 46} y={y(1) - 7} textAnchor="middle" className={clsx("fill-ink text-[10px]", HALO)}>new</text>
          <text x={x(0) + 56} y={y(1) + 34} className={clsx("fill-ink text-[10px]", HALO)}>keep</text>
        </svg>
        <div className="space-y-3">
          <Slider label="Columns filled, from the end" value={shown} shown={`${shown} of 5`} min={1} max={5} step={1} onChange={(value) => set({ price, shown: value })} />
          <Slider label="Price of a new van" value={price} shown={`${price}`} min={40} max={200} step={10} onChange={(value) => set({ price: value, shown })} />
          <Facts items={[
            { label: "Cheapest plan", value: all ? words.join(", ") : "?" },
            { label: "Its cost", value: all ? `${cells[0][1].cost}` : "?" },
          ]} />
          <Remark>{all ? "The thick way is the plan. Other blue lines are the best choices in situations that do not happen, but they are ready if they do." : `Each circle in the column “${first === 4 ? "end" : `year ${first + 1}`}” ${first === 4 ? "is what the van brings, as a negative cost." : "only looks at the column to its right."}`}</Remark>
        </div>
      </Columns>
    </Widget>
  );
}
