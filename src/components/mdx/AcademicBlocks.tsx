import React from "react";
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  Compass,
  FileCheck2,
  Info,
  Lightbulb,
  ListOrdered,
} from "lucide-react";

interface BlockProps {
  id?: string;
  title?: string;
  number?: string;
  children: React.ReactNode;
}

export function Definition({ id, title, number, children }: BlockProps) {
  return (
    <div id={id} className="academic-callout scroll-mt-20 brutal-card my-7 overflow-hidden border-l-[5px] !border-l-[#5eead4]">
      <div className="flex items-center gap-2 border-b border-hairline bg-[var(--bg-subtle)]/60 px-5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
        <BookMarked className="h-3.5 w-3.5" />
        <span>
          Definition{number ? ` ${number}` : ""}
          {title ? ` — ${title}` : ""}
        </span>
      </div>
      <div className="px-5 py-4 text-[0.96em] leading-[1.75] text-ink/95 [&>p]:mb-3 [&>p:last-child]:mb-0 [&>ul]:my-2.5 [&>ul>li]:mb-1.5">
        {children}
      </div>
    </div>
  );
}

export function Theorem({ id, title, number, children }: BlockProps) {
  return (
    <div id={id} className="academic-callout scroll-mt-20 brutal-card my-7 overflow-hidden !bg-[#ede8da]/50 dark:!bg-[#1f222a]">
      <div className="flex items-center gap-2 border-b border-[var(--border-color)]/30 bg-[var(--bg-subtle)] px-5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
        <Compass className="h-3.5 w-3.5" />
        <span>
          Theorem{number ? ` ${number}` : ""}
          {title ? ` (${title})` : ""}
        </span>
      </div>
      <div className="px-5 py-4 font-serif text-[1.02em] leading-[1.75] text-ink [&>p]:mb-3 [&>p:last-child]:mb-0 [&>ol]:my-2.5 [&>ol>li]:mb-1.5">
        {children}
      </div>
    </div>
  );
}

export function Proof({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="academic-callout my-6 rounded-r-lg border-l-[3px] border-[var(--border-color)] bg-surface/70 px-5 py-4">
      <div className="mb-1.5 font-mono text-xs font-bold italic text-muted">
        Proof{title ? ` (${title})` : ""}.
      </div>
      <div className="text-[0.94em] leading-[1.75] text-ink/90 [&>p]:mb-2.5 [&>p:last-child]:mb-0">
        {children}
      </div>
      <div className="mt-2 text-right font-serif text-sm text-ink select-none">
        &#9632;
      </div>
    </div>
  );
}

/** A derivation or a method in numbered steps. Chapters write each step as a <Step>. */
export function Derivation({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="brutal-card my-8 overflow-hidden">
      <div className="flex items-center gap-2 border-b-[1.5px] border-[var(--border-color)] bg-[#ede8da]/75 px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-ink [break-after:avoid] dark:bg-[#22252c] sm:px-6">
        <ListOrdered className="h-4 w-4 shrink-0" />
        <span>{title}</span>
      </div>
      <ol role="list" className="m-0 list-none divide-y divide-hairline p-0 [counter-reset:step]">
        {children}
      </ol>
    </div>
  );
}

/** One step of a <Derivation>. It stays in one piece on paper. */
export function Step({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li className="m-0 px-5 py-4 text-[0.96em] leading-[1.75] text-ink/95 [break-inside:avoid] [counter-increment:step] sm:px-6 [&>:last-child]:!mb-0 [&>ol]:my-2.5 [&>p]:my-2.5 [&>ul]:my-2.5">
      <div className="flex gap-2.5 font-bold text-ink before:font-mono before:text-muted before:content-[counter(step)_'.']">
        {title}
      </div>
      {children}
    </li>
  );
}

export function WorkedExample({ id, title, number, children }: BlockProps) {
  return (
    <div id={id} className="academic-callout long-block scroll-mt-20 brutal-card my-8 overflow-hidden">
      <div className="flex items-center gap-2 border-b-[1.5px] border-[var(--border-color)] bg-[#ede8da]/75 dark:bg-[#22252c] px-5 sm:px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-ink">
        <Lightbulb className="h-4 w-4 text-[#d97706] dark:text-[#fcd34d]" />
        <span>
          Worked Example{number ? ` ${number}` : ""}
          {title ? ` — ${title}` : ""}
        </span>
      </div>
      <div className="px-5 sm:px-6 py-5 text-[0.96em] leading-[1.78] text-ink/95 [&>p]:mb-3.5 [&>p:last-child]:mb-0 [&>ul]:my-3 [&>ul>li]:mb-2 [&>ol]:my-3 [&>ol>li]:mb-2.5 [&>h4]:mt-4 [&>h4]:mb-1.5 [&>h4]:font-mono [&>h4]:text-xs [&>h4]:font-bold [&>h4]:uppercase [&>h4]:tracking-wider [&>h4]:text-muted">
        {children}
      </div>
    </div>
  );
}

export function NumericalSolution({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="academic-callout my-5 rounded-lg border-[1.5px] border-[var(--border-color)] bg-[var(--bg-subtle)]/70 px-5 py-4">
      <div className="mb-2 flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-ink">
        <FileCheck2 className="h-4 w-4" />
        <span>{title || "Step-by-Step Numerical Solution"}</span>
      </div>
      <div className="text-[0.94em] leading-[1.72] [&>p]:mb-2.5 [&>p:last-child]:mb-0">
        {children}
      </div>
    </div>
  );
}

export function ImportantNote({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="academic-callout brutal-card my-6 px-5 py-4 !bg-[#93c5fd]/20">
      <div className="mb-1.5 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-ink">
        <Info className="h-4 w-4" />
        <span>{title || "Important Note"}</span>
      </div>
      <div className="text-[0.94em] leading-[1.72] text-ink/95 [&>p:last-child]:mb-0">
        {children}
      </div>
    </div>
  );
}

export function CommonMistake({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="academic-callout brutal-card my-6 px-5 py-4 !bg-[#fcd34d]/25">
      <div className="mb-1.5 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-ink">
        <AlertTriangle className="h-4 w-4" />
        <span>{title || "Common Pitfall"}</span>
      </div>
      <div className="text-[0.94em] leading-[1.72] text-ink/95 [&>p:last-child]:mb-0">
        {children}
      </div>
    </div>
  );
}

export function ChapterSummary({ children }: { children: React.ReactNode }) {
  return (
    <div className="academic-callout brutal-card my-8 p-5 sm:p-6 !bg-[#86efac]/20">
      <div className="mb-2.5 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-ink">
        <CheckCircle2 className="h-4 w-4" />
        <span>Key Takeaways</span>
      </div>
      <div className="text-[0.94em] leading-[1.75] [&>ul]:my-1.5 [&>ul>li]:mb-1.5 [&>p:last-child]:mb-0">
        {children}
      </div>
    </div>
  );
}

interface ExerciseProps {
  id?: string;
  number?: string;
  level?: "Beginner" | "Intermediate" | "Advanced";
  title?: string;
  children: React.ReactNode;
}

export function Exercise({
  id,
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
    <div id={id} className="academic-callout scroll-mt-20 brutal-card my-6 p-5 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <span className="font-serif text-[1.05em] font-bold text-ink">
          Exercise{number ? ` ${number}` : ""}
          {title ? ` — ${title}` : ""}
        </span>
        <span className={`rounded border border-[var(--border-color)] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${badgeColor}`}>
          {level}
        </span>
      </div>
      <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
        Problem Statement
      </div>
      <div className="text-[0.95em] leading-[1.75] [&>p]:mb-2.5 [&>p:last-child]:mb-0">
        {children}
      </div>
    </div>
  );
}
