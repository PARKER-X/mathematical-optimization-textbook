"use client";

import React, { useState } from "react";
import clsx from "clsx";
import { button, Choice } from "@/components/kit/Controls";
import { Remark, Widget } from "@/components/kit/Widget";

/** What happens to the best plan */
type Outcome = "stays" | "changes" | "none";

export interface Solved {
  name: string;
  news: string;
  outcome: Outcome;
  value: string;
  /** Each part of the plan before and after, as text */
  rows: { label: string; before: string; after: string }[];
  /** Rules that cannot hold together, if there is no plan */
  conflict: string[];
  why: string;
}

const GUESSES: Record<Outcome, string> = { stays: "The plan stays", changes: "The plan changes", none: "No plan is left" };

/** News arrives. The reader says what will happen, and then the case is solved again. */
export function Challenges({ value, before, items }: { value: string; before: string; items: Solved[] }) {
  const [at, setAt] = useState(0);
  const [guesses, setGuesses] = useState<(Outcome | null)[]>(() => items.map(() => null));
  const guess = guesses[at];

  return (
    <Widget
      title="The situation changes"
      about="Pick a piece of news. Say first what you expect, then see the case solved again."
      result={guess ? GUESSES[items[at].outcome] : "What do you expect?"}
      onReset={() => {
        setAt(0);
        setGuesses(items.map(() => null));
      }}
      tries={[
        "Before you answer, find the line of the model that the news changes. Is that line full in the best plan?",
        "When the plan stays, ask how much worse the news could get before the plan has to move.",
      ]}
    >
      <div className="flex flex-wrap gap-1.5 print:hidden">
        {items.map(({ name }, i) => (
          <button key={name} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={clsx(button, i === at && "border-[var(--border-color)] !bg-[#5eead4] !text-slate-950")}>
            {name}
          </button>
        ))}
      </div>
      {items.map((item, i) => (
        <div key={item.name} className={clsx("space-y-3", i !== at && "hidden print:block print:border-t print:border-hairline print:pt-3")}>
          <p className="hidden text-xs font-semibold text-ink print:block">{item.name}</p>
          <p className="border-l-4 border-[#5eead4] pl-3 text-[15px] leading-relaxed text-ink">{item.news}</p>
          <div className="print:hidden">
            <Choice<Outcome | ""> label="What happens to the best plan?" value={guesses[i] ?? ""} options={GUESSES as Record<Outcome | "", string>} onChange={(next) => next && setGuesses(guesses.map((old, j) => (j === i ? next : old)))} />
          </div>
          <div aria-live="polite" className={clsx("space-y-3", !guesses[i] && "hidden print:block")}>
            <Result item={item} value={value} before={before} guess={guesses[i]} />
          </div>
        </div>
      ))}
    </Widget>
  );
}

function Result({ item, value, before, guess }: { item: Solved; value: string; before: string; guess: Outcome | null }) {
  const { outcome, rows, conflict, why } = item;
  return (
    <>
      {guess && guess !== outcome && <p className="text-xs text-muted print:hidden">You expected: {GUESSES[guess].toLowerCase()}. It is different: {GUESSES[outcome].toLowerCase()}.</p>}
      {outcome === "none" ? (
        conflict.length > 0 && <p className="text-[13px] text-ink">These rules cannot hold together: {conflict.map((name) => `“${name}”`).join(" and ")}.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full max-w-lg text-xs text-ink">
            <thead className="border-b border-hairline text-muted">
              <tr>
                <th className="py-1 text-left font-semibold">Best plan</th>
                <th className="py-1 pl-3 text-right font-semibold">Before</th>
                <th className="py-1 pl-3 text-right font-semibold">Now</th>
              </tr>
            </thead>
            <tbody>
              {[...rows, { label: value, before, after: item.value }].map((row) => (
                <tr key={row.label} className={row.label === value ? "border-t border-hairline" : undefined}>
                  <th scope="row" className="py-1 text-left font-normal first-letter:uppercase">{row.label}</th>
                  <td className="py-1 pl-3 text-right font-mono">{row.before}</td>
                  <td className={clsx("py-1 pl-3 text-right font-mono", row.before !== row.after && "font-bold")}>{row.after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Remark>{why}</Remark>
    </>
  );
}
