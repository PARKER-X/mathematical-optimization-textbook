"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Slider } from "@/components/kit/Controls";
import { Columns, Facts, Remark, Widget } from "@/components/kit/Widget";
import { fixed } from "@/lib/format";
import { bestPattern, firstPatterns, lengthOf, type Mill, type Pattern, planRolls, worth } from "@/lib/or/decompose";

const MILL: Mill = { roll: 100, widths: [45, 36, 31, 14], needs: [97, 610, 395, 211] };
const START = { added: [] as Pattern[], draft: [0, 0, 0, 0] };
const SHADES = ["fill-[#257de0] dark:fill-[#338ced]", "fill-[#257de0]/65 dark:fill-[#338ced]/65", "fill-[#257de0]/40 dark:fill-[#338ced]/40", "fill-[#257de0]/20 dark:fill-[#338ced]/20"];

/** One roll with its pieces. What is left is empty. */
function Roll({ pattern }: { pattern: Pattern }) {
  const pieces = pattern.flatMap((count, i) => Array.from({ length: count }, () => i));
  let at = 0;
  return (
    <svg viewBox="0 0 208 22" preserveAspectRatio="xMinYMid" className="block h-6 w-full min-w-36 max-w-80" aria-hidden>
      {pieces.map((i, k) => {
        const x = at;
        at += MILL.widths[i] * 2;
        return (
          <g key={k}>
            <rect x={x + 1} y={2} width={MILL.widths[i] * 2} height={18} strokeWidth={1} className={clsx(SHADES[i], "stroke-surface")} />
            <text x={x + 1 + MILL.widths[i]} y={15} textAnchor="middle" className="fill-ink stroke-surface font-mono text-[10px] font-semibold [paint-order:stroke] [stroke-width:2px]">{MILL.widths[i]}</text>
          </g>
        );
      })}
      <rect x={1} y={2} width={200} height={18} strokeWidth={1.25} className="fill-none stroke-ink" />
    </svg>
  );
}

export function PatternsViz() {
  const [{ added, draft }, set] = useState(START);
  const patterns = [...firstPatterns(MILL), ...added];
  const { rolls, total, prices } = planRolls(MILL, patterns);
  const best = bestPattern(MILL, prices);
  const done = worth(prices, best) <= 1 + 1e-9;
  const [length, value] = [lengthOf(MILL, draft), worth(prices, draft)];
  const known = patterns.some((pattern) => pattern.join() === draft.join());
  const fits = length > 0 && length <= MILL.roll;

  return (
    <Widget
      title="Find a pattern that pays"
      about="A mill cuts rolls of 100 cm. It needs 97 pieces of 45 cm, 610 of 36, 395 of 31 and 211 of 14. It starts with four simple patterns. Each new pattern costs one roll, so it pays if its pieces are worth more than one roll."
      result={`${fixed(total, 2)} rolls`}
      onReset={() => set(START)}
      tries={[
        "Build a pattern whose pieces are worth more than 1 and add it. What happens to the rolls, and what to the prices?",
        "Add a pattern that is worth less than 1. Does the plan use it?",
        "Go on until no pattern is worth more than 1. How many patterns did you need? There are 37.",
      ]}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">The patterns so far and how many rolls each one cuts</caption>
          <thead>
            <tr className="border-b border-hairline text-left">
              {["Pattern", "Rolls"].map((head) => <th key={head} scope="col" className="py-1.5 pr-3 font-semibold">{head}</th>)}
            </tr>
          </thead>
          <tbody>
            {patterns.map((pattern, j) => (
              <tr key={pattern.join()} className={clsx("border-b border-hairline", rolls[j] < 1e-9 && "opacity-50")}>
                <th scope="row" className="w-full py-1 pr-3 text-left"><span className="sr-only">{pattern.map((count, i) => `${count} of ${MILL.widths[i]} cm`).join(", ")}</span><Roll pattern={pattern} /></th>
                <td className="font-mono">{fixed(rolls[j], 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Columns>
        <div className="space-y-3">
          <p className="text-sm font-semibold text-ink">Your new pattern</p>
          <Roll pattern={fits ? draft : [0, 0, 0, 0]} />
          {MILL.widths.map((width, i) => (
            <Slider key={width} label={`Pieces of ${width} cm, each worth ${fixed(prices[i], 3)}`} value={draft[i]} shown={String(draft[i])} min={0} max={Math.floor(MILL.roll / width)} step={1} onChange={(count) => set({ added, draft: draft.map((old, k) => (k === i ? count : old)) })} />
          ))}
        </div>
        <div className="space-y-3">
          <Facts items={[
            { label: "Length", value: `${length} of ${MILL.roll} cm` },
            { label: "Worth, in rolls", value: fixed(value, 3) },
          ]} />
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className={button} disabled={!fits || known} onClick={() => set({ added: [...added, draft], draft })}>Add this pattern</button>
            <button type="button" className={button} onClick={() => set({ added, draft: best })}>Show the best pattern</button>
          </div>
          <Remark>
            {length > MILL.roll ? `These pieces are ${length - MILL.roll} cm too long for a roll.`
              : done ? "No pattern is worth more than 1. So the plan is the best one for all 37 patterns, even for those that you never saw."
              : known ? "This pattern is already in the list."
              : value > 1 + 1e-9 ? "It costs 1 roll and its pieces are worth more. It pays."
              : length === 0 ? "Choose pieces. The prices say what each one is worth now."
              : "Its pieces are not worth a roll. The plan would not use it."}
          </Remark>
        </div>
      </Columns>
    </Widget>
  );
}
