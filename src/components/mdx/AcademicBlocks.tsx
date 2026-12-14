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
    <div className="academic-callout my-6 rounded-r-lg border-l-4 border-accent bg-surface px-5 py-4 shadow-sm">
      <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
        <BookMarked className="h-4 w-4" />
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
    <div className="academic-callout my-6 rounded-lg border border-accent/30 bg-surface px-5 py-4 shadow-sm">
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
        <Compass className="h-4 w-4" />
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
    <div className="academic-callout my-5 rounded-r-lg border-l-2 border-muted/40 bg-[var(--bg-subtle)]/50 px-5 py-3.5">
      <div className="mb-1 text-xs font-semibold italic text-muted">
        Proof{title ? ` (${title})` : ""}.
      </div>
      <div className="text-sm leading-relaxed text-ink/90 [&>p:last-child]:mb-0">
        {children}
      </div>
      <div className="mt-2 text-right font-serif text-sm text-muted select-none">
        &#9632;
      </div>
    </div>
  );
}

export function WorkedExample({ title, number, children }: BlockProps) {
  return (
    <div className="academic-callout my-7 rounded-lg border border-hairline bg-surface p-5">
      <div className="mb-2.5 flex items-center gap-2 border-b border-hairline pb-2 text-xs font-semibold uppercase tracking-wider text-accent">
        <Lightbulb className="h-4 w-4" />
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
    <div className="academic-callout my-4 rounded-md border border-hairline bg-[var(--bg-subtle)]/60 px-4 py-3">
      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
        <FileCheck2 className="h-3.5 w-3.5" />
        <span>{title || "Step-by-Step Numerical Solution"}</span>
      </div>
      <div className="text-sm [&>p:last-child]:mb-0">{children}</div>
    </div>
  );
}

export function ImportantNote({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="academic-callout my-6 rounded-r-lg border-l-4 border-sky-600 dark:border-sky-400 bg-sky-50/70 dark:bg-sky-950/25 px-4 py-3.5">
      <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-800 dark:text-sky-300">
        <Info className="h-4 w-4" />
        <span>{title || "Important Note"}</span>
      </div>
      <div className="text-sm text-ink/90 [&>p:last-child]:mb-0">{children}</div>
    </div>
  );
}

export function CommonMistake({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="academic-callout my-6 rounded-r-lg border-l-4 border-amber-600 dark:border-amber-400 bg-amber-50/70 dark:bg-amber-950/25 px-4 py-3.5">
      <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
        <AlertTriangle className="h-4 w-4" />
        <span>{title || "Common Pitfall"}</span>
      </div>
      <div className="text-sm text-ink/90 [&>p:last-child]:mb-0">{children}</div>
    </div>
  );
}

export function ChapterSummary({ children }: { children: React.ReactNode }) {
  return (
    <div className="academic-callout my-8 rounded-lg border border-emerald-600/30 bg-emerald-50/40 dark:bg-emerald-950/20 p-5">
      <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="h-4 w-4" />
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
      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
      : level === "Advanced"
        ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
        : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300";

  return (
    <div className="academic-callout my-5 rounded-lg border border-hairline bg-surface p-4 sm:p-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-ink">
          Exercise{number ? ` ${number}` : ""}
          {title ? ` — ${title}` : ""}
        </span>
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badgeColor}`}>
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
        className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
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
        } print-expand mt-2.5 rounded-md bg-[var(--bg-subtle)]/70 px-4 py-3 text-sm leading-relaxed [&>p:last-child]:mb-0`}
      >
        {children}
      </div>
    </div>
  );
}

