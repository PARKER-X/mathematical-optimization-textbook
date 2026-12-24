"use client";

import React, { useState } from "react";
import { Presets, Slider } from "@/components/kit/Controls";
import { Arrow, BLUE, BLUE_AREA, Dot, Inside, Note, ORANGE, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";

interface Setting { a: Position; b: Position; target: Position }

const FIRST: Setting = { a: [2, 1], b: [1, 2], target: [10, 8] };
const PRESETS: (Setting & { label: string })[] = [
  { label: "The garden shop", ...FIRST },
  { label: "Too much of one kind", a: [2, 1], b: [1, 2], target: [10, 2] },
  { label: "One bag is twice the other", a: [2, 1], b: [4, 2], target: [10, 8] },
  { label: "The same, with another order", a: [2, 1], b: [4, 2], target: [10, 5] },
];
const FROM = -4;
const TO = 14;
const show = (value: number) => String(Number(value.toFixed(2))).replace("-", "−");

/** Two columns as arrows, laid end to end. The reader sees which targets they reach and with what amounts. */
export function ColumnReachViz() {
  const [{ a, b, target }, set] = useState<Setting>(FIRST);
  const determinant = a[0] * b[1] - a[1] * b[0];
  const amounts: Position | null = determinant ? [(target[0] * b[1] - target[1] * b[0]) / determinant, (a[0] * target[1] - a[1] * target[0]) / determinant] : null;
  const longer = Math.hypot(...a) >= Math.hypot(...b) ? a : b;
  const onLine = !amounts && Math.hypot(...longer) > 0 && longer[0] * target[1] === longer[1] * target[0];
  const turn: Position | null = amounts && [amounts[0] * a[0], amounts[0] * a[1]];
  const possible = amounts !== null && amounts.every((n) => n >= -1e-9);

  return (
    <Widget
      title="What can two recipes reach?"
      about="Each arrow is one bag. Lay bags end to end until you stand on the order."
      result={amounts ? `${show(amounts[0])} of A, ${show(amounts[1])} of B` : onLine ? "many ways" : "no way"}
      onReset={() => set(FIRST)}
      tries={[
        "Move the order along the shaded area. Everywhere in it, two amounts that are not negative reach it.",
        "Move the order out of the shaded area. The arrows still get there, but one of them has to run backward.",
        "Make bag B twice bag A. The shaded area becomes a line, and most orders cannot be reached by any amounts.",
      ]}
    >
      <Presets items={PRESETS} onPick={({ a, b, target }) => set({ a, b, target })} />
      <Columns>
        <Plot x={[FROM, TO]} y={[FROM, TO]} names={["nitrogen, kg", "potash, kg"]} label={`Bag A holds ${a.join(" and ")}, bag B holds ${b.join(" and ")}. The order is ${target.join(" and ")}.`} height={430}>
          {(scale) => (
            <>
              <Inside scale={scale}>
                {determinant !== 0
                  ? <polygon points={scale.points([[0, 0], far(a), [far(a)[0] + far(b)[0], far(a)[1] + far(b)[1]], far(b)])} className={BLUE_AREA} />
                  : <polyline points={scale.points([[0, 0], far(longer)])} strokeWidth={6} className={`fill-none opacity-30 ${BLUE}`} />}
                {turn && <Arrow scale={scale} from={[0, 0]} to={turn} className={amounts![0] < 0 ? "stroke-ink" : BLUE} dashed={amounts![0] < 0} />}
                {turn && <Arrow scale={scale} from={turn} to={target} className={amounts![1] < 0 ? "stroke-ink" : ORANGE} dashed={amounts![1] < 0} />}
                {!amounts && <Arrow scale={scale} from={[0, 0]} to={a} />}
                {!amounts && <Arrow scale={scale} from={[0, 0]} to={b} className={ORANGE} />}
              </Inside>
              {turn && Math.abs(amounts![0]) > 0.3 && inView(turn) && <Note scale={scale} at={[turn[0] / 2 + 0.3, turn[1] / 2 - 0.9]}>{`${show(amounts![0])} × A`}</Note>}
              <Dot scale={scale} at={target} label="order" />
            </>
          )}
        </Plot>
        <div className="space-y-2">
          <Slider label="Bag A: nitrogen" value={a[0]} min={0} max={5} onChange={(n) => set({ a: [n, a[1]], b, target })} />
          <Slider label="Bag A: potash" value={a[1]} min={0} max={5} onChange={(n) => set({ a: [a[0], n], b, target })} />
          <Slider label="Bag B: nitrogen" value={b[0]} min={0} max={5} onChange={(n) => set({ a, b: [n, b[1]], target })} />
          <Slider label="Bag B: potash" value={b[1]} min={0} max={5} onChange={(n) => set({ a, b: [b[0], n], target })} />
          <Slider label="Order: nitrogen" value={target[0]} min={0} max={12} onChange={(n) => set({ a, b, target: [n, target[1]] })} />
          <Slider label="Order: potash" value={target[1]} min={0} max={12} onChange={(n) => set({ a, b, target: [target[0], n] })} />
        </div>
      </Columns>
      <Facts
        items={[
          { label: "Determinant", value: show(determinant) },
          { label: "Rank", value: determinant ? 2 : Math.hypot(...longer) > 0 ? 1 : 0 },
          { label: "Amounts", value: amounts ? "exactly one pair" : onLine ? "infinitely many pairs" : "none" },
        ]}
      />
      <Remark>
        {amounts
          ? possible
            ? "The two bags point in different directions, so there is one way to reach the order. No amount is negative, so the shop can really mix it."
            : "There is one way to reach the order, but it needs a negative amount. In arithmetic that is allowed. In the shop nobody can take a bag out of an empty mixture."
          : onLine
            ? "Both bags point the same way, and the order lies in that direction. You can replace bags of one kind by bags of the other, so there are many ways."
            : "Both bags point the same way, and the order lies elsewhere. No amounts can reach it."}
      </Remark>
    </Widget>
  );
}

const far = ([x, y]: Position): Position => [x * 40, y * 40];
const inView = (point: Position) => point.every((n) => n > FROM && n < TO - 2);
