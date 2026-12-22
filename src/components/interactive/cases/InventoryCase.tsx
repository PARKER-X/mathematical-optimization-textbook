"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Slider } from "@/components/kit/Controls";
import { BLUE, DASHED_INK, HALO, Note, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { DEMAND, solveInventory } from "@/lib/cases/inventory";
import { usd } from "@/lib/format";

const START = { initialStock: 160, safetyStock: 30, orderFee: 250 };

export function InventoryCase() {
  const [request, setRequest] = useState(START);
  const change = (part: Partial<typeof START>) => setRequest((old) => ({ ...old, ...part }));
  const { initialStock, safetyStock, orderFee } = request;

  const plan = solveInventory(request);
  const afterWeek1 = initialStock - DEMAND[0];
  // Without a plan the picture stops after the first week, where the stock is too low
  const stock = plan?.stock ?? [afterWeek1];
  const arrivals = [0, ...(plan?.orders ?? [])];
  const line = stock.flatMap((end, week): Position[] => [
    [week, (week ? stock[week - 1] : initialStock) + arrivals[week]],
    [week + 1, end],
  ]);

  return (
    <Widget
      title="Project C: when to order, and how much?"
      about="Four weeks of known demand. An order arrives a week after it is placed and has 80 to 400 units. Change the stock rules and the fee per order."
      result={plan ? `Lowest cost ${usd(plan.cost)}` : "No plan is possible"}
      onReset={() => setRequest(START)}
      tries={[
        "Lower the initial inventory to 140 units. No plan works, because nothing ordered now arrives before week 2.",
        "Lower the order fee to 200 USD. Three smaller orders become cheaper than two, because less stock has to be kept.",
        "Raise the initial inventory to 300 units. The first order shrinks by exactly the 140 units that you added.",
      ]}
    >
      <Columns>
        <Plot
          x={[0, 4]}
          y={[0, 600]}
          names={["weeks", "units in stock"]}
          label={plan ? `Stock over four weeks. It ends the weeks at ${stock.join(", ")} units.` : `Stock falls to ${afterWeek1} units in week 1, below the safety stock of ${safetyStock}.`}
        >
          {(scale) => (
            <>
              <polyline points={scale.points([[0, safetyStock], [4, safetyStock]])} strokeWidth={1.5} className={DASHED_INK} />
              {line.map((point, i) => i > 0 && (
                <polyline key={i} points={scale.points([line[i - 1], point])} strokeWidth={2} strokeLinecap="round" className={clsx("fill-none", i % 2 ? BLUE : ORANGE)} />
              ))}
              {arrivals.map((units, week) => units > 0 && (
                <text key={week} x={scale.x(week) + 6} y={scale.y(stock[week - 1] + units) - 5} className={clsx("fill-ink font-mono text-[11px] font-semibold", HALO)}>
                  +{units}
                </text>
              ))}
              <Note scale={scale} at={[0.05, safetyStock + 12]}>safety stock</Note>
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Slider label="Initial inventory I₀" value={initialStock} shown={`${initialStock} units`} min={120} max={300} step={10} onChange={(value) => change({ initialStock: value })} />
          <Slider label="Safety stock" value={safetyStock} shown={`${safetyStock} units`} min={0} max={80} step={5} onChange={(value) => change({ safetyStock: value })} />
          <Slider label="Fixed order fee K" value={orderFee} shown={usd(orderFee)} min={50} max={800} step={50} onChange={(value) => change({ orderFee: value })} />
        </div>
      </Columns>
      {plan && (
        <Facts
          items={DEMAND.map((demand, week) => ({
            label: `Week ${week + 1}, demand ${demand}`,
            value: plan.orders[week] ? `Order ${plan.orders[week]}` : "No order",
            note: `${plan.stock[week]} left at the end`,
          }))}
        />
      )}
      <Remark>
        {plan
          ? "The stock falls as customers buy and jumps when an order arrives. Larger orders save fees but keep more units waiting."
          : `${initialStock} units minus the ${DEMAND[0]} of week 1 leaves ${afterWeek1}, below the safety stock of ${safetyStock}. No order can prevent it, because none arrives in week 1. You need at least ${DEMAND[0] + safetyStock} units at the start.`}
      </Remark>
    </Widget>
  );
}
