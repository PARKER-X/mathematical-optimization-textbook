"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { Presets, Slider } from "@/components/kit/Controls";
import { BLUE, DASHED_INK, Key, ORANGE, ORANGE_FILL, Plot, type Position } from "@/components/kit/Plot";
import { Columns, Remark, Widget } from "@/components/kit/Widget";
import { fixed, number, usd } from "@/lib/format";
import { longRun, waitsLonger } from "@/lib/or/queue";

const CLINIC = { arrivals: 18, minutes: 12, doctor: 120, waiting: 60, limit: 15 };
const PRESETS = [
  { label: "Clinic", data: CLINIC },
  { label: "Busy hours", data: { ...CLINIC, arrivals: 28 } },
  { label: "Quiet hours", data: { ...CLINIC, arrivals: 13 } },
  { label: "Ten times the size", data: { ...CLINIC, arrivals: 180 } },
];

export function StaffingViz() {
  const [data, set] = useState(CLINIC);
  const change = (part: Partial<typeof CLINIC>) => set((old) => ({ ...old, ...part }));
  const { arrivals, minutes, doctor, waiting, limit } = data;

  const load = (arrivals * minutes) / 60;
  const fewest = Math.floor(load + 1e-9) + 1;
  const option = (servers: number) => {
    const queue = { arrivals, service: 60 / minutes, servers };
    const result = longRun(queue)!;
    return { servers, staff: doctor * servers, line: waiting * result.waiting, cost: doctor * servers + waiting * result.waiting, waiting: result.waiting, wait: 60 * result.wait, busy: load / servers, late: waitsLonger(queue, limit / 60)! };
  };
  // The cost of waiting falls by less with every doctor, so the first time the total rises we have passed the best
  const options = [option(fewest)];
  while (options.length < 400) {
    options.push(option(fewest + options.length));
    if (options.at(-1)!.cost >= options.at(-2)!.cost) break;
  }
  const best = options.at(-2)!;
  while (options.length < 6 || options.at(-1)!.servers < best.servers + 3) options.push(option(fewest + options.length));
  const at = options.indexOf(best);
  const shown = options.slice(Math.max(0, at - 2), Math.max(0, at - 2) + 6);

  // Between these two values of a patient's hour the same number of doctors is best
  const low = at > 0 ? doctor / (options[at - 1].waiting - best.waiting) : 0;
  const high = doctor / (best.waiting - options[at + 1].waiting);
  const top = Math.max(...shown.slice(at > 0 ? 1 : 0).map((one) => one.cost), best.cost) * 1.45;
  const line = (of: (one: (typeof options)[number]) => number) => shown.map((one): Position => [one.servers, Math.min(of(one), top)]);

  return (
    <Widget
      title="How many doctors?"
      about="Doctors cost money, and so does waiting. Change the clinic and see which number is cheapest."
      result={`${best.servers} doctors, ${number(Math.round(best.cost))} USD an hour`}
      onReset={() => set(CLINIC)}
      tries={[
        "Change the value of a patient's hour. The best number of doctors stays the same over a wide range.",
        "Compare the clinic with one of ten times the size. The large one needs fewer doctors for each patient, and they are busier.",
        "Move the arrivals up one by one, and watch the row with the fewest doctors.",
      ]}
    >
      <Columns>
        <Plot x={[shown[0].servers - 0.3, shown.at(-1)!.servers + 0.3]} y={[0, top]} names={["doctors", "USD per hour"]} height={250} label={`Cost per hour for ${shown[0].servers} to ${shown.at(-1)!.servers} doctors. The cheapest is ${best.servers}, with ${usd(Math.round(best.cost))}.`}>
          {(scale) => (
            <>
              <polyline points={scale.points(line((one) => one.staff))} strokeWidth={1.75} className={`fill-none ${DASHED_INK}`} />
              <polyline points={scale.points(line((one) => one.line))} strokeWidth={2} className={`fill-none ${BLUE}`} />
              <polyline points={scale.points(line((one) => one.cost))} strokeWidth={2} className={`fill-none ${ORANGE}`} />
              <circle cx={scale.x(best.servers)} cy={scale.y(best.cost)} r={6} strokeWidth={2} className={clsx(ORANGE_FILL, "stroke-surface")} />
              <Key scale={scale} at={[shown[0].servers + 3.1, top * 0.98]} lines={[{ name: "together", className: ORANGE }, { name: "doctors", className: DASHED_INK }, { name: "waiting", className: BLUE }]} />
            </>
          )}
        </Plot>
        <div className="space-y-3">
          <Presets items={PRESETS} onPick={({ data: next }) => set(next)} />
          <Slider label="Patients per hour, λ" value={arrivals} min={1} max={200} onChange={(value) => change({ arrivals: value })} />
          <Slider label="Average visit, 1/μ" value={minutes} shown={`${minutes} min`} min={2} max={60} onChange={(value) => change({ minutes: value })} />
          <Slider label="A doctor's hour" value={doctor} shown={usd(doctor)} min={20} max={300} step={5} onChange={(value) => change({ doctor: value })} />
          <Slider label="An hour of a patient's waiting" value={waiting} shown={usd(waiting)} min={5} max={300} step={5} onChange={(value) => change({ waiting: value })} />
          <Slider label="A long wait is over" value={limit} shown={`${limit} min`} min={1} max={60} onChange={(value) => change({ limit: value })} />
        </div>
      </Columns>
      <table className="w-full border-collapse text-xs text-ink">
        <thead>
          <tr className="border-b border-[var(--border-color)]">
            {["Doctors", "Busy", "Average wait", `Over ${limit} min`, "USD per hour"].map((head, i) => (
              <th key={i} scope="col" className={clsx("px-1.5 py-1.5 align-bottom sm:px-2.5", i > 0 ? "text-right" : "text-left")}>{head}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((one) => (
            <tr key={one.servers} className={clsx("border-b border-hairline font-mono", one === best && "bg-[#f47230]/15 font-semibold")}>
              <th scope="row" className="px-1.5 py-1.5 text-left sm:px-2.5">{one.servers}</th>
              <td className="px-1.5 py-1.5 text-right sm:px-2.5">{fixed(100 * one.busy, 0)}%</td>
              <td className="px-1.5 py-1.5 text-right sm:px-2.5">{fixed(one.wait, 1)} min</td>
              <td className="px-1.5 py-1.5 text-right sm:px-2.5">{fixed(100 * one.late, 1)}%</td>
              <td className="px-1.5 py-1.5 text-right sm:px-2.5">{number(Math.round(one.cost))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Remark>
        The work that arrives would keep {fixed(load, 2)} doctors busy without a break, so {fewest} is the fewest that can keep up. {best.servers} is the cheapest number as long as an hour of waiting is worth {at > 0 ? `between ${number(Math.round(low))} and ${number(Math.round(high))}` : `up to ${number(Math.round(high))}`} USD.
      </Remark>
    </Widget>
  );
}
