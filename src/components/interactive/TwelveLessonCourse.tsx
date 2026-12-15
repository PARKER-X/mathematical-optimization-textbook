"use client";

import React, { useEffect, useState } from "react";
import { Check, CheckCircle2, Circle, Copy, Terminal } from "lucide-react";
import { TWELVE_LESSONS } from "@/data/optSaasProject";

const COURSE_STORAGE_KEY = "math-opt-12lesson-course-v1";

export function TwelveLessonCourse() {
  const [activeId, setActiveId] = useState(1);
  const [completedIds, setCompletedIds] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(COURSE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCompletedIds(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleComplete = (id: number) => {
    setCompletedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      try {
        window.localStorage.setItem(COURSE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const lesson =
    TWELVE_LESSONS.find((l) => l.id === activeId) || TWELVE_LESSONS[0];
  const isDone = completedIds.includes(lesson.id);
  const pct = Math.round((completedIds.length / TWELVE_LESSONS.length) * 100);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(lesson.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <section id="tutorial-course" className="not-prose space-y-6 scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
            07 / BUILD IT STEP BY STEP
          </div>
          <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
            The 12-lesson end-to-end course
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Build <code className="font-mono">opt_saas/</code> one file at a time—from <code className="font-mono">requirements.txt</code> and LP matrices to FastAPI and pytest. Progress is saved automatically in your browser.
          </p>
        </div>

        <div className="brutal-card px-4 py-2.5 flex items-center gap-3 font-mono text-xs">
          <span className="text-muted">
            Progress: <strong className="text-ink">{completedIds.length} / {TWELVE_LESSONS.length}</strong>
          </span>
          <div className="h-2 w-24 overflow-hidden rounded-full border border-[var(--border-color)] bg-paper">
            <div
              className="h-full bg-[#5eead4] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3-Step Workflow Pills */}
      <div className="flex flex-wrap gap-2 font-mono text-xs">
        <span className="brutal-card px-3 py-1.5">
          1. Read the goal &amp; math code slice
        </span>
        <span className="brutal-card px-3 py-1.5">
          2. Run the command in <code className="font-bold">opt_saas/</code>
        </span>
        <span className="brutal-card px-3 py-1.5">
          3. Verify the checkpoint &amp; mark complete
        </span>
      </div>

      {/* 2-Column Lesson Selector + Detail */}
      <div className="grid gap-5 lg:grid-cols-[0.85fr_1.35fr] items-start">
        <div className="min-w-0 space-y-2">
          {TWELVE_LESSONS.map((l) => {
            const active = l.id === activeId;
            const done = completedIds.includes(l.id);
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => setActiveId(l.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg border-[1.5px] px-3 py-2.5 text-left text-xs transition-colors ${
                  active
                    ? "border-[var(--border-color)] bg-[#141413] text-white font-semibold shadow-[2px_2px_0px_#141413]"
                    : "border-[var(--border-color)] bg-surface text-ink hover:bg-[var(--bg-subtle)]"
                }`}
              >
                {done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5eead4]" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 opacity-45" />
                )}
                <span className="font-mono text-[11px] opacity-70">
                  {String(l.id).padStart(2, "0")}
                </span>
                <span className="truncate">{l.title}</span>
              </button>
            );
          })}
        </div>

        <div className="brutal-card min-w-0 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="text-muted">
                Lesson {lesson.id} of {TWELVE_LESSONS.length}
              </span>
              <span
                style={{ backgroundColor: lesson.badgeColor }}
                className="rounded border border-slate-950 px-2 py-0.5 text-[10px] font-bold text-slate-950"
              >
                {lesson.badge}
              </span>
            </div>
            <button
              type="button"
              onClick={() => toggleComplete(lesson.id)}
              className={`brutal-btn rounded-md px-3 py-1.5 font-mono text-xs font-bold ${
                isDone
                  ? "bg-[#86efac] text-slate-950"
                  : "bg-paper text-ink"
              }`}
            >
              {isDone ? "✓ Completed" : "Mark complete"}
            </button>
          </div>

          <div>
            <h3 className="font-serif text-2xl font-bold text-ink">
              {lesson.title}
            </h3>
            <p className="mt-1 text-sm text-muted">{lesson.goal}</p>
          </div>

          {/* Code Block */}
          <div className="rounded-lg border border-[var(--border-color)] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-subtle)] px-3.5 py-2">
              <span className="font-mono text-xs font-semibold text-ink">
                {lesson.file}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-color)] bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-ink"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-ink max-h-64">
              {lesson.code}
            </pre>
          </div>

          {/* Run & Verify */}
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-lg border border-hairline bg-paper/70 p-3">
              <div className="mb-1 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-muted">
                <Terminal className="h-3 w-3" />
                <span>Run Command</span>
              </div>
              <code className="font-mono text-[11px] text-ink break-all">
                {lesson.command}
              </code>
            </div>
            <div className="rounded-lg border border-hairline bg-[#5eead4]/15 p-3">
              <div className="mb-1 font-mono text-[10px] font-bold uppercase text-muted">
                Verify Checkpoint
              </div>
              <div className="font-mono text-[11px] text-ink">
                {lesson.checkpoint}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

