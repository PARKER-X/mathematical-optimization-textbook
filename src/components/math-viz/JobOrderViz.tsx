"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Choice } from "@/components/kit/Controls";
import { Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { byRule, type Goal, type Job, swapped, turns, value } from "@/lib/or/schedule";

const JOBS: Job[] = [
  { name: "A", length: 4, weight: 1, due: 6 },
  { name: "B", length: 2, weight: 2, due: 14 },
  { name: "C", length: 6, weight: 3, due: 9 },
  { name: "D", length: 3, weight: 1, due: 7 },
  { name: "E", length: 5, weight: 5, due: 17 },
];
const HOURS = 20;
const GOALS: Record<Goal, { name: string; unit: string; rule: string }> = {
  ends: { name: "sum of ends", unit: "sum of ends", rule: "Shortest first" },
  weighted: { name: "weighted ends", unit: "weighted sum", rule: "Least length per weight first" },
  delay: { name: "worst delay", unit: "hours late at worst", rule: "Earliest due date first" },
  late: { name: "late jobs", unit: "late", rule: "By due date, and when one is late, move the longest to the end" },
};
const START = { order: "CEABD", goal: "ends" as Goal };
const [WIDTH, LEFT, ROW] = [420, 8, 30];
const x = (hour: number) => LEFT + (hour / HOURS) * (WIDTH - 2 * LEFT);

export function JobOrderViz() {
  const [{ order, goal }, set] = useState(START);
  const jobs = [...order].map((name) => JOBS.find((job) => job.name === name)!);
  const all = turns(jobs);
  const now = value(jobs, goal);
  const best = value(byRule(JOBS, goal), goal);
  const swaps = jobs.slice(1).map((_, place) => value(swapped(jobs, place), goal) - now);
  const names = (list: Job[]) => list.map(({ name }) => name).join("");
  const stuck = swaps.every((change) => change >= 0);

  return (
    <Widget
      title="Swap two neighbors"
      about="Five jobs wait for one machine. Change the order by swapping neighbors, and make the goal as small as possible. A flag marks when a job is due."
      result={`${now} ${GOALS[goal].unit}`}
      onReset={() => set(START)}
      tries={[
        "Sum of ends: only use swaps that save something, until none is left. Which rule does your order follow?",
        "Weighted ends: do the same. Compare the length and the weight of two neighbors to see who should go first.",
        "Late jobs: do the same from the start. You get stuck before the best order. Then look at what the rule does.",
      ]}
    >
      <Choice label="Goal" value={goal} options={Object.fromEntries(Object.entries(GOALS).map(([key, { name }]) => [key, name])) as Record<Goal, string>} onChange={(value) => set({ order, goal: value })} />
      <svg viewBox={`0 0 ${WIDTH} ${5 * ROW + 24}`} role="img" aria-label={`Order ${order}. ${all.map(({ job, end }) => `${job.name} ends at ${end} and is due at ${job.due}`).join(". ")}.`} className="mx-auto w-full max-w-[640px] select-none">
        {Array.from({ length: HOURS / 2 + 1 }, (_, i) => 2 * i).map((hour) => (
          <g key={hour}>
            <line x1={x(hour)} x2={x(hour)} y1={0} y2={5 * ROW} className="stroke-hairline" />
            <text x={x(hour)} y={5 * ROW + 14} textAnchor="middle" className="fill-muted font-mono text-[10px]">{hour}</text>
          </g>
        ))}
        {all.map(({ job, start, end }, i) => {
          const y = i * ROW + 5;
          const late = end > job.due;
          return (
            <g key={job.name}>
              {late && <line x1={x(job.due)} x2={x(end)} y1={y + 22.5} y2={y + 22.5} strokeWidth={3} className="stroke-[#f47230] dark:stroke-[#e76624]" />}
              <rect x={x(start)} y={y} width={x(end) - x(start)} height={19} rx={3} strokeWidth={1.5} className={late ? "fill-[#f47230]/20 stroke-[#f47230] dark:fill-[#e76624]/30 dark:stroke-[#e76624]" : "fill-[#257de0]/15 stroke-[#257de0] dark:fill-[#338ced]/20 dark:stroke-[#338ced]"} />
              <text x={(x(start) + x(end)) / 2} y={y + 13.5} textAnchor="middle" className="fill-ink font-mono text-[12px] font-semibold">{job.name}</text>
              <path d={`M ${x(job.due)} ${y + 23} V ${y - 3} l 8 3.5 l -8 3.5`} strokeWidth={1.5} className="fill-ink stroke-ink" />
            </g>
          );
        })}
      </svg>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">The jobs in their order, and what each swap would change</caption>
          <thead>
            <tr className="border-b border-hairline text-left">
              {["Job", "Length", "Weight", "Due", "Ends", "Swap"].map((head) => <th key={head} scope="col" className="py-1.5 pr-2 font-semibold">{head}</th>)}
            </tr>
          </thead>
          <tbody>
            {all.map(({ job, end }, place) => (
              <tr key={job.name} className="border-b border-hairline font-mono">
                <th scope="row" className="py-1.5 pr-3 text-left">{job.name}</th>
                <td className="pr-3">{job.length}</td>
                <td className="pr-3">{job.weight}</td>
                <td className="pr-3">{job.due}</td>
                <td className={clsx("pr-3", end > job.due && "font-semibold")}><span className="whitespace-nowrap">{end}{end > job.due && " late"}</span></td>
                <td className="py-1">
                  {place < swaps.length && (
                    <button type="button" className={clsx(button, "whitespace-nowrap")} onClick={() => set({ order: names(swapped(jobs, place)), goal })}>
                      {job.name} ↔ {jobs[place + 1].name}: {swaps[place] > 0 && "+"}{fixed(swaps[place], 0)}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Facts items={[
        { label: "Your order", value: String(now) },
        { label: "Best of all 120 orders", value: String(best) },
      ]} />
      <button type="button" className={button} onClick={() => set({ order: names(byRule(JOBS, goal)), goal })}>Use the rule: {GOALS[goal].rule}</button>
      <Remark>
        {now === best ? "No order is better." : stuck ? goal === "delay" ? "No single swap helps at once. But swap two neighbors whenever the second one is due earlier. That never hurts, and in the end it helps." : "No single swap helps, and still a better order exists. For this goal, swapping neighbors is not enough." : "At least one swap still helps."}
      </Remark>
    </Widget>
  );
}
