"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  FileCheck2,
  Info,
  Lightbulb,
} from "lucide-react";

interface BlockProps {
  title?: string;
  number?: string;
  children: React.ReactNode;
}

export function Definition({ title, number, children }: BlockProps) {
  return (
    <div className="academic-callout brutal-card my-6 px-5 py-4 border-l-[5px] !border-l-[#5eead4]">
      <div className="mb-1.5 flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
        <BookMarked className="h-3.5 w-3.5" />
        <span>
          Definition{number ? ` ${number}` : ""}
          {title ? ` — ${title}` : ""}
        </span>
      </div>
      <div className="text-ink/95 [&>p:last-child]:mb-0">{children}</div>
    </div>
  );
}

export function Theorem({ title, number, children }: BlockProps) {
  return (
    <div className="academic-callout brutal-card my-6 px-5 py-4 !bg-[#ede8da]/50 dark:!bg-[#1f222a]">
      <div className="mb-2 flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
        <Compass className="h-3.5 w-3.5" />
        <span>
          Theorem{number ? ` ${number}` : ""}
          {title ? ` (${title})` : ""}
        </span>
      </div>
      <div className="font-serif text-[1.03em] leading-relaxed text-ink [&>p:last-child]:mb-0">
        {children}
      </div>
    </div>
  );
}

export function Proof({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="academic-callout my-5 rounded-r-lg border-l-2 border-[var(--border-color)] bg-surface/60 px-5 py-3.5">
      <div className="mb-1 font-mono text-xs font-semibold italic text-muted">
        Proof{title ? ` (${title})` : ""}.
      </div>
      <div className="text-sm leading-relaxed text-ink/90 [&>p:last-child]:mb-0">
        {children}
      </div>
      <div className="mt-2 text-right font-serif text-sm text-ink select-none">
        &#9632;
      </div>
    </div>
  );
}

export function WorkedExample({ title, number, children }: BlockProps) {
  return (
    <div className="academic-callout brutal-card my-7 p-5">
      <div className="mb-2.5 flex items-center gap-2 border-b border-[var(--border-color)] pb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
        <Lightbulb className="h-3.5 w-3.5" />
        <span>
          Worked Example{number ? ` ${number}` : ""}
          {title ? `: ${title}` : ""}
        </span>
      </div>
      <div className="[&>p:last-child]:mb-0">{children}</div>
    </div>
  );
}

export function NumericalSolution({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="academic-callout my-4 rounded-md border-[1.5px] border-[var(--border-color)] bg-[var(--bg-subtle)]/70 px-4 py-3">
      <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
        <FileCheck2 className="h-3.5 w-3.5" />
        <span>{title || "Step-by-Step Numerical Solution"}</span>
      </div>
      <div className="text-sm [&>p:last-child]:mb-0">{children}</div>
    </div>
  );
}

export function ImportantNote({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="academic-callout brutal-card my-6 px-4 py-3.5 !bg-[#93c5fd]/20">
      <div className="mb-1 flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
        <Info className="h-3.5 w-3.5" />
        <span>{title || "Important Note"}</span>
      </div>
      <div className="text-sm text-ink/90 [&>p:last-child]:mb-0">{children}</div>
    </div>
  );
}

export function CommonMistake({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="academic-callout brutal-card my-6 px-4 py-3.5 !bg-[#fcd34d]/25">
      <div className="mb-1 flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
        <AlertTriangle className="h-3.5 w-3.5" />
        <span>{title || "Common Pitfall"}</span>
      </div>
      <div className="text-sm text-ink/90 [&>p:last-child]:mb-0">{children}</div>
    </div>
  );
}

export function ChapterSummary({ children }: { children: React.ReactNode }) {
  return (
    <div className="academic-callout brutal-card my-8 p-5 !bg-[#86efac]/20">
      <div className="mb-2.5 flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>Key Takeaways</span>
      </div>
      <div className="text-sm leading-relaxed [&>ul]:my-1 [&>p:last-child]:mb-0">
        {children}
      </div>
    </div>
  );
}

interface ExerciseProps {
  number?: string;
  level?: "Beginner" | "Intermediate" | "Advanced";
  title?: string;
  children: React.ReactNode;
}

export function Exercise({
  number,
  level = "Intermediate",
  title,
  children,
}: ExerciseProps) {
  const badgeColor =
    level === "Beginner"
      ? "bg-[#86efac] text-slate-950"
      : level === "Advanced"
        ? "bg-[#f9a8d4] text-slate-950"
        : "bg-[#fcd34d] text-slate-950";

  return (
    <div className="academic-callout brutal-card my-5 p-4 sm:p-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-serif text-base font-bold text-ink">
          Exercise{number ? ` ${number}` : ""}
          {title ? ` — ${title}` : ""}
        </span>
        <span className={`rounded border border-[var(--border-color)] px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${badgeColor}`}>
          {level}
        </span>
      </div>
      <div className="text-sm leading-relaxed [&>p:last-child]:mb-0">
        {children}
      </div>
    </div>
  );
}

export function ExpandableSolution({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3 border-t border-hairline pt-2.5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="no-print inline-flex items-center gap-1.5 font-mono text-xs font-bold text-ink hover:underline"
      >
        {open ? (
          <ChevronDown className="h-3.5 w-3.5" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5" />
        )}
        <span>{open ? "Hide Solution" : "Show Solution"}</span>
      </button>
      <div
        className={`${
          open ? "block" : "hidden"
        } print-expand mt-2.5 rounded-md border border-hairline bg-[var(--bg-subtle)]/70 px-4 py-3 text-sm leading-relaxed [&>p:last-child]:mb-0`}
      >
        {children}
      </div>
    </div>
  );
}
