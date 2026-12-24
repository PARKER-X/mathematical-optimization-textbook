"use client";

import React, { useMemo, useState } from "react";
import clsx from "clsx";
import { button, Choice, Slider } from "@/components/kit/Controls";
import { BLUE, DASHED_INK, Dot, Inside, Key, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed, usd } from "@/lib/format";
import { bestAmount, runShop, type Shop } from "@/lib/or/stock";

const DAYS = 240;
const YEARS = 100;
type Luck = "none" | "customers" | "both";
const LUCK: Record<Luck, Pick<Shop, "spread" | "waitSpread">> = {
  none: { spread: 0, waitSpread: 0 },
  customers: { spread: 12, waitSpread: 0 },
  both: { spread: 12, waitSpread: 1.5 },
};
const START = { amount: 1500, level: 200, luck: "none" as Luck, year: 1 };

export function ShopViz() {
  const [{ amount, level, luck, year }, set] = useState(START);
  const shop = useMemo((): Shop => ({ demand: 50, wait: 4, days: DAYS, perOrder: 150, perUnitDay: 4 / DAYS, perMissing: 5, ...LUCK[luck] }), [luck]);
  const one = useMemo(() => runShop(shop, amount, level, year), [shop, amount, level, year]);
  const long = useMemo(() => runShop({ ...shop, days: DAYS * YEARS }, amount, level, 1000), [shop, amount, level]);
  const change = (part: Partial<typeof START>) => set({ amount, level, luck, year, ...part });

  const orders = (q: number) => (150 * 12000) / q;
  const holding = (q: number) => 2 * q;
  const curve = (cost: (q: number) => number) => Array.from({ length: 91 }, (_, i): Position => [250 + 25 * i, cost(250 + 25 * i)]);
  const best = bestAmount(shop);
  const perYear = long.cost.total / YEARS;
  const good = long.goodRounds / long.rounds;
  // The stock falls all day and jumps in the evening of a delivery
  const path = one.stock.flatMap((stock, day): Position[] => (day > 0 && stock > one.stock[day - 1] ? [[day, stock - amount], [day, stock]] : [[day, stock]]));
  const top = 100 * Math.ceil((Math.max(...one.stock) + 50) / 100);
  const bottom = Math.min(0, 100 * Math.floor(Math.min(...path.map(([, stock]) => stock)) / 100));

  return (
    <Widget
      title="Run a shop for a year"
      about="The shop sells 50 units on an average day, and a truck needs 4 days on average. An order costs 150 USD, a unit in stock costs 4 USD a year, and a unit that a customer has to wait for costs 5 USD."
      result={`${usd(Math.round(perYear))} a year`}
      onReset={() => set(START)}
      tries={[
        "Without chance, find the cheapest order size. Then move 200 units away from it. How much does it cost you?",
        "Let the customers vary, and then the trucks too. How far must you raise the level until the empty days are gone?",
        "With both kinds of chance, look for the cheapest level. Is it the one where nobody ever waits?",
      ]}
    >
      <Columns>
        <Plot x={[0, DAYS]} y={[bottom, top]} names={["day", "stock"]} height={250} label={`The stock of one year. ${one.orders} orders of ${amount}, sent when stock and open orders are at ${level} or below. ${one.missing} units were missing.`}>
          {(scale) => (
            <Inside scale={scale}>
              <line x1={scale.x(0)} x2={scale.x(DAYS)} y1={scale.y(level)} y2={scale.y(level)} className={DASHED_INK} />
              <line x1={scale.x(0)} x2={scale.x(DAYS)} y1={scale.y(0)} y2={scale.y(0)} strokeWidth={1.5} className="stroke-ink" />
              <polyline points={scale.points(path)} strokeWidth={1.75} strokeLinejoin="round" className={clsx("fill-none", BLUE)} />
            </Inside>
          )}
        </Plot>
        <Plot x={[250, 2500]} y={[0, 8000]} names={["order size", "USD a year"]} height={250} label={`Cost per year against the order size, without chance. The lowest point is at ${Math.round(best)}.`}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                <polyline points={scale.points(curve(orders))} strokeWidth={1.5} className={clsx("fill-none", ORANGE)} />
                <polyline points={scale.points(curve(holding))} strokeWidth={1.5} className={clsx("fill-none", BLUE)} />
                <polyline points={scale.points(curve((q) => orders(q) + holding(q)))} strokeWidth={2.25} className="fill-none stroke-ink" />
              </Inside>
              <Dot scale={scale} at={[amount, Math.min(8000, perYear)]} label="your shop" />
              <Key scale={scale} at={[1250, 7600]} lines={[{ name: "ordering", className: ORANGE }, { name: "keeping", className: BLUE }, { name: "both, no chance", className: "stroke-ink" }]} />
            </>
          )}
        </Plot>
      </Columns>
      <Columns>
        <div className="space-y-3">
          <Slider label="Order size" value={amount} shown={String(amount)} min={250} max={2500} step={50} onChange={(value) => change({ amount: value })} />
          <Slider label="Order again at" value={level} shown={String(level)} min={100} max={600} step={10} onChange={(value) => change({ level: value })} />
          <Choice label="Chance" value={luck} options={{ none: "none", customers: "customers vary", both: "trucks too" }} onChange={(value) => change({ luck: value })} />
          <button type="button" className={button} disabled={luck === "none"} onClick={() => change({ year: year + 1 })}>Another year</button>
        </div>
        <Facts items={[
          { label: "Rounds without an empty shelf", value: `${fixed(100 * good, 1)}%` },
          { label: "Units sold at once", value: `${fixed(100 * (1 - long.missing / long.sold), 1)}%` },
          { label: "Ordering and keeping", value: usd(Math.round((long.cost.orders + long.cost.holding) / YEARS)) },
          { label: "Customers who wait", value: usd(Math.round(long.cost.missing / YEARS)) },
        ]} />
      </Columns>
      <Remark>
        {luck === "none"
          ? level < 200 ? "The truck needs 4 days, and 200 units leave the shop in that time. Your level is too low, so the same units are missing in every round." : `Nothing is left to chance. ${level === 200 ? "The truck arrives in the moment when the shelf is empty." : `${level - 200} units are never touched. They only cost money.`}`
          : good < 0.85 ? "In many rounds the shelf is empty before the truck comes." : good > 0.995 ? "Almost nobody ever waits. Ask what the last units in stock cost you." : "The stock above 200 at the moment of the order is your protection. In most rounds it is not used."}
        {" "}The line shows one year, and the numbers are the average of {YEARS} years.
      </Remark>
    </Widget>
  );
}
