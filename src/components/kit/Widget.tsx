import React from "react";
import { button } from "./Controls";

interface WidgetProps {
  title: string;
  /** What the reader can change and what to watch */
  about: React.ReactNode;
  /** The number that matters most. It stands beside the title and is read out when it changes. */
  result?: React.ReactNode;
  /** Two or three things to try, each with what happens */
  tries: React.ReactNode[];
  onReset?: () => void;
  children: React.ReactNode;
}

/** The frame of every interactive. On paper the controls go and the picture stays. */
export function Widget({ title, about, result, tries, onReset, children }: WidgetProps) {
  return (
    <section aria-label={title} className="not-prose brutal-card my-7 space-y-4 p-4 sm:p-5 print:break-inside-avoid">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-hairline pb-2.5 print:break-after-avoid">
        <div className="min-w-0 flex-1 basis-64">
          <h4 className="font-serif text-base font-bold text-ink">{title}</h4>
          <p className="text-xs text-muted">{about}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onReset && <button type="button" onClick={onReset} className={`${button} print:hidden`}>Reset</button>}
          {result && (
            <span role="status" className="rounded border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-xs font-bold text-ink">
              {result}
            </span>
          )}
        </div>
      </header>

      {children}

      <div className="border-t border-hairline pt-3 text-xs text-ink print:hidden">
        <p className="font-semibold">Try this</p>
        <ul className="mt-1 list-disc space-y-1 pl-4 leading-relaxed text-muted">
          {tries.map((one, i) => <li key={i}>{one}</li>)}
        </ul>
      </div>
      <p className="hidden text-[11px] italic text-muted print:block">You can change this figure in the online edition.</p>
    </section>
  );
}

/** Picture beside controls. One below the other on a phone. */
export function Columns({ children }: { children: React.ReactNode }) {
  return <div className="grid items-center gap-5 md:grid-cols-[1.35fr_1fr] print:break-inside-avoid print:grid-cols-[1.35fr_1fr]">{children}</div>;
}

export interface Fact {
  label: React.ReactNode;
  value: React.ReactNode;
  note?: React.ReactNode;
}

/** Small results, as many beside each other as fit. */
export function Facts({ items }: { items: Fact[] }) {
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-2 print:break-inside-avoid">
      {items.map(({ label, value, note }, i) => (
        <div key={i} className="rounded border border-hairline bg-paper/70 p-2.5">
          <dt className="text-[11px] text-muted">{label}</dt>
          <dd className="mt-0.5 font-mono text-[13px] font-bold text-ink">
            {value}
            {note && <span className="block font-sans text-[11px] font-normal text-muted">{note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** One or two sentences on what the numbers mean. */
export function Remark({ children }: { children: React.ReactNode }) {
  return <p className="text-[13px] leading-relaxed text-ink">{children}</p>;
}
