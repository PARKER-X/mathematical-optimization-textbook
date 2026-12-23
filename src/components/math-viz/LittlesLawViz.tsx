"use client";

import React, { useState } from "react";
import { Choice, Presets, Slider } from "@/components/kit/Controls";
import { BLUE, BLUE_AREA, BLUE_FILL, ORANGE, Plot } from "@/components/kit/Plot";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { type Order, randomNumbers, visits } from "@/lib/or/queue";

type Patient = { arrives: number; takes: number };

const EXAMPLE: Patient[] = [[0, 4], [1, 3], [4, 5], [12, 2], [14, 4]].map(([arrives, takes]) => ({ arrives, takes }));
const RUSH: Patient[] = [[0, 5], [1, 2], [2, 1], [3, 4], [4, 1], [5, 3]].map(([arrives, takes]) => ({ arrives, takes }));
const ORDERS: Record<Order, string> = { first: "First come, first served", last: "Last come, first served", shortest: "Shortest visit first" };

/** Eight patients at random moments, in whole minutes. */
function anyone(seed: number): Patient[] {
  const random = randomNumbers(seed);
  let now = 0;
  return Array.from({ length: 8 }, () => {
    const patient = { arrives: now, takes: 1 + Math.floor(random() * 5) };
    now += Math.floor(-3.2 * Math.log(1 - random()) + 0.5);
    return patient;
  });
}

export function LittlesLawViz() {
  const [patients, setPatients] = useState(EXAMPLE);
  const [order, setOrder] = useState<Order>("first");
  const [seed, setSeed] = useState(1);
  const [until, setUntil] = useState(20);

  const all = visits(patients, order);
  const end = Math.max(20, ...all.map((one) => one.leaves));
  const time = Math.min(until, end);
  const cut = (moment: number) => Math.min(moment, time);
  const here = all.filter((one) => one.arrives < time);
  const minutes = here.map((one) => cut(one.leaves) - one.arrives);
  const total = minutes.reduce((sum, one) => sum + one, 0);

  // The same minutes, counted by the clock: how many are present between one change and the next
  const moments = [...new Set([0, time, ...here.flatMap((one) => [one.arrives, cut(one.starts), cut(one.leaves)])])].sort((a, b) => a - b);
  const spans = moments.slice(1).map((to, i) => {
    const from = moments[i];
    return { from, to, present: here.filter((one) => one.arrives <= from && cut(one.leaves) >= to).length };
  });
  const byClock = spans.reduce((sum, { from, to, present }) => sum + (to - from) * present, 0);
  const most = Math.max(4, ...spans.map((span) => span.present));

  const rate = here.length / time;
  const stay = total / here.length;
  const load = (next: Patient[]) => {
    setPatients(next);
    setUntil(Math.max(20, ...visits(next, order).map((one) => one.leaves)));
  };

  return (
    <Widget
      title="The same minutes, counted twice"
      about="Each bar on top is one patient, from arriving to leaving. The curve below counts how many are present. Both have the same area."
      result={`${byClock} patient-minutes`}
      onReset={() => {
        setPatients(EXAMPLE);
        setOrder("first");
        setUntil(20);
      }}
      tries={[
        "Move the clock back into the middle of a visit. The bars are cut off at the same moment as the curve, so the areas still agree.",
        "Load the rush and change the order of service. L and W both change, and always by the same factor.",
        "Load other patients as often as you like. The law never fails, because it is a way of counting.",
      ]}
    >
      <Columns>
        <div className="space-y-1">
          <Plot x={[0, end]} y={[0.5, patients.length + 0.5]} names={["minutes", "patient"]} height={36 + 20 * patients.length + 20} label={`One bar for each of ${here.length} patients. Together they are ${total} minutes long.`}>
            {(scale) =>
              here.map((one, i) => {
                const row = all.indexOf(one);
                const y = scale.y(row + 1.5) + 3;
                const height = scale.y(1) - scale.y(2) - 6;
                const x = scale.x(one.arrives);
                const started = scale.x(cut(one.starts));
                return (
                  <g key={i}>
                    <rect x={x} y={y} width={started - x} height={height} strokeWidth={1.5} className={`${BLUE_AREA} ${BLUE}`} />
                    <rect x={started} y={y} width={scale.x(cut(one.leaves)) - started} height={height} className={BLUE_FILL} />
                  </g>
                );
              })
            }
          </Plot>
          <Plot x={[0, end]} y={[0, most]} names={["minutes", "patients present"]} height={150} label={`The number of patients present over time. The area under it is ${byClock} patient-minutes.`}>
            {(scale) => (
              <>
                {spans.map(({ from, to, present }) => (
                  <rect key={from} x={scale.x(from)} y={scale.y(present)} width={scale.x(to) - scale.x(from)} height={scale.y(0) - scale.y(present)} className={BLUE_AREA} />
                ))}
                <polyline points={scale.points(spans.flatMap(({ from, to, present }) => [[from, present], [to, present]] as [number, number][]))} strokeWidth={2} className={`fill-none ${BLUE}`} />
                <line x1={scale.x(time)} x2={scale.x(time)} y1={scale.y(0)} y2={scale.y(most)} strokeWidth={2} className={ORANGE} />
              </>
            )}
          </Plot>
          <p className="text-center text-[11px] text-muted">Light part of a bar: waiting. Full part: being served.</p>
        </div>
        <div className="space-y-3">
          <Slider label="Watch until minute" value={time} min={1} max={end} onChange={setUntil} />
          <Choice label="Who is next?" value={order} options={ORDERS} onChange={setOrder} />
          <Presets
            items={[
              { label: "Five patients", patients: EXAMPLE },
              { label: "Rush of six", patients: RUSH },
              { label: "Other patients", patients: null },
            ]}
            onPick={({ patients: next }) => {
              load(next ?? anyone(seed));
              if (!next) setSeed(seed + 1);
            }}
          />
          <Facts
            items={[
              { label: "Present on average, L", value: fixed(byClock / time, 2), note: `${byClock} / ${time}` },
              { label: "Arrivals per minute, λ", value: fixed(rate, 3), note: `${here.length} / ${time}` },
              { label: "Average stay, W", value: `${fixed(stay, 2)} min`, note: `${total} / ${here.length}` },
              { label: "λ × W", value: fixed(rate * stay, 2) },
            ]}
          />
        </div>
      </Columns>
      <Remark>
        Adding up the bars gives {total} minutes. Adding up the curve gives {byClock} minutes. Divided by the {time} minutes on the clock, the first is λ × W and the second is L.
      </Remark>
    </Widget>
  );
}
