"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  FileWarning,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Play,
  Rocket,
  ServerCog,
  Sigma,
  Target,
  Terminal,
} from "lucide-react";
import type { LessonStep } from "@/data/optSaasProject";

type LessonFile = Pick<LessonStep, "file" | "code" | "lineGuides">;

/** A lesson about several files has them all in `files`, and the first one also in its own fields */
export type Lesson = Omit<LessonStep, "quiz"> & { quiz?: LessonStep["quiz"]; files?: LessonFile[] };

/** The words around the lessons of one course */
export interface CourseText {
  /** The anchor of the course on its page */
  id: string;
  kicker: string;
  title: string;
  intro: string;
  brief: { title: string; note: string; left: [title: string, text: string]; right: [title: string, text: string] };
  tabs: { math: string; code: string; verify: string };
  run: { button: string; again: string; shown: string; passed: string };
  /** The folder that every file of the course is in */
  folder: string;
  /** Names under which the browser remembers what the reader has done */
  storage: { done: string; details: string };
  /** Put the explanations under the code when there is little room, and go to the top of each new lesson */
  roomy?: boolean;
}

function renderInlineCode(text: string): React.ReactNode {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code
          key={idx}
          className="rounded bg-[var(--bg-subtle)] px-1 py-0.5 font-mono text-[11px] font-medium text-ink"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

interface LessonCourseProps {
  text: CourseText;
  lessons: Lesson[];
  embedded?: boolean;
}

/** A course to click through: the lessons on the left, and the chosen one with its code on the right. */
export function LessonCourse({ text, lessons, embedded = false }: LessonCourseProps) {
  const [activeId, setActiveId] = useState(1);
  const [completedIds, setCompletedIds] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const [activeGuideIdx, setActiveGuideIdx] = useState(0);
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [simulatedLessonIds, setSimulatedLessonIds] = useState<Record<number, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number | null>>({});
  const [checkedWalkthrough, setCheckedWalkthrough] = useState<Record<string, boolean>>({});
  const [panelTab, setPanelTab] = useState<"all" | "math" | "code" | "verify">("all");

  const cardTopRef = useRef<HTMLDivElement | null>(null);
  const lessonRef = useRef<HTMLDivElement | null>(null);
  const codeContainerRef = useRef<HTMLDivElement | null>(null);
  const lineRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(text.storage.done);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCompletedIds(parsed);
      }
      const detRaw = window.localStorage.getItem(text.storage.details);
      if (detRaw) {
        const det = JSON.parse(detRaw);
        if (det && typeof det === "object") {
          if (det.simulatedLessonIds) setSimulatedLessonIds(det.simulatedLessonIds);
          if (det.quizAnswers) setQuizAnswers(det.quizAnswers);
          if (det.checkedWalkthrough) setCheckedWalkthrough(det.checkedWalkthrough);
        }
      }
    } catch {
      // ignore
    }
  }, [text]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        text.storage.details,
        JSON.stringify({ simulatedLessonIds, quizAnswers, checkedWalkthrough })
      );
    } catch {
      // ignore
    }
  }, [text, simulatedLessonIds, quizAnswers, checkedWalkthrough]);

  const lesson =
    lessons.find((l) => l.id === activeId) || lessons[0];
  const isDone = completedIds.includes(lesson.id);
  const pct = Math.round((completedIds.length / lessons.length) * 100);
  const shown: LessonFile = lesson.files?.[activeFileIdx] ?? lesson;
  const codeLines = shown.code.trimEnd().split("\n");
  const activeGuide = shown.lineGuides[activeGuideIdx] || shown.lineGuides[0];
  const hasSimulated = !!simulatedLessonIds[lesson.id];
  const { quiz } = lesson;
  const chosenQuiz = quizAnswers[lesson.id] ?? null;

  useEffect(() => {
    setActiveGuideIdx(0);
    if (codeContainerRef.current) {
      codeContainerRef.current.scrollTop = 0;
    }
  }, [activeId, activeFileIdx]);

  useEffect(() => {
    if (!activeGuide || !codeContainerRef.current) return;
    const container = codeContainerRef.current;
    const target = lineRefs.current[activeGuide.startLine];
    if (!target) return;
    const targetTop = target.offsetTop - container.offsetTop;
    const desiredScroll = Math.max(0, targetTop - container.clientHeight * 0.25);
    container.scrollTo({ top: desiredScroll, behavior: "smooth" });
  }, [activeGuideIdx, activeGuide]);

  const markComplete = (id: number, forceTrue?: boolean) => {
    setCompletedIds((prev) => {
      const exists = prev.includes(id);
      const next =
        forceTrue === true
          ? exists
            ? prev
            : [...prev, id]
          : exists
            ? prev.filter((x) => x !== id)
            : [...prev, id];
      try {
        window.localStorage.setItem(text.storage.done, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shown.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  const switchLesson = (nextId: number) => {
    setActiveId(nextId);
    setActiveFileIdx(0);
    if (!text.roomy) return cardTopRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    const top = lessonRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight / 2) lessonRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section id={text.id} className="not-prose space-y-6 scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {!embedded && (
            <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
              {text.kicker}
            </div>
          )}
          <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
            {text.title}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            {text.intro}
          </p>
        </div>

        <div className="brutal-card px-4 py-2.5 flex items-center gap-3 font-mono text-xs">
          <span className="text-muted">
            Progress:{" "}
            <strong className="text-ink">
              {completedIds.length} / {lessons.length}
            </strong>
          </span>
          <div className="h-2 w-24 overflow-hidden rounded-full border border-[var(--border-color)] bg-paper">
            <div
              className="h-full bg-[#5eead4] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Unified Problem Statement & Course Architecture Brief */}
      <div className="brutal-card bg-surface p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-ink">
            <Target className="h-4 w-4 text-teal-700 dark:text-[#5eead4]" />
            <span>{text.brief.title}</span>
          </div>
          <span className="font-mono text-[11px] font-semibold text-muted">
            {text.brief.note}
          </span>
        </div>
        <div className="grid gap-3 md:grid-cols-2 text-xs leading-relaxed">
          <div className="rounded-lg border border-hairline bg-paper/60 p-3">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-teal-800 dark:text-[#5eead4] mb-1">
              {text.brief.left[0]}
            </div>
            <p className="text-ink/90">
              {renderInlineCode(text.brief.left[1])}
            </p>
          </div>
          <div className="rounded-lg border border-hairline bg-paper/60 p-3">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300 mb-1">
              {text.brief.right[0]}
            </div>
            <p className="text-ink/90">
              {renderInlineCode(text.brief.right[1])}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Section Focus Filter */}
      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
        {(
          [
            { id: "all", label: "All Sections" },
            { id: "math", label: text.tabs.math },
            { id: "code", label: text.tabs.code },
            { id: "verify", label: text.tabs.verify },
          ] as { id: typeof panelTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPanelTab(tab.id)}
            className={`brutal-card px-3 py-1.5 font-semibold transition-colors ${
              panelTab === tab.id ? "!bg-[#5eead4] text-slate-950" : "hover:bg-[var(--bg-subtle)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 2-Column Lesson Selector + Interactive Studio */}
      <div ref={cardTopRef} className="grid gap-5 lg:grid-cols-[0.78fr_1.42fr] items-start scroll-mt-24">
        <div className="min-w-0 space-y-2">
          {lessons.map((l) => {
            const active = l.id === activeId;
            const done = completedIds.includes(l.id);
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => switchLesson(l.id)}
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

        <div ref={lessonRef} className="brutal-card min-w-0 p-5 space-y-5 scroll-mt-20">
          {/* Header + Badge + Complete Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="text-muted">
                Lesson {lesson.id} of {lessons.length}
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
              onClick={() => markComplete(lesson.id)}
              className={`brutal-btn rounded-md px-3 py-1.5 font-mono text-xs font-bold ${
                isDone ? "bg-[#86efac] text-slate-950" : "bg-paper text-ink"
              }`}
            >
              {isDone ? "✓ Completed" : "Mark complete"}
            </button>
          </div>

          <div>
            <h3 className="font-serif text-2xl font-bold text-ink">
              {lesson.title}
            </h3>
            <p className="mt-1 text-sm text-muted">{renderInlineCode(lesson.goal)}</p>
          </div>

          {(panelTab === "all" || panelTab === "math") && (
            <>
              {/* 0. Lesson Problem Statement */}
              <div className="rounded-lg border-[1.5px] border-[var(--border-color)] bg-paper/75 p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-teal-800 dark:text-[#5eead4]">
                  <FileWarning className="h-3.5 w-3.5" />
                  <span>Problem Statement</span>
                </div>
                <p className="text-xs leading-relaxed text-ink">
                  {renderInlineCode(lesson.problemStatement)}
                </p>
              </div>

              {/* 1. First-Principles Intuition & Math-to-Code Bridge */}
              <div className="space-y-3">
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-hairline bg-[#fcd34d]/15 p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
                      <Lightbulb className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Operational Intuition</span>
                    </div>
                    <p className="text-xs leading-relaxed text-ink/90">
                      {renderInlineCode(lesson.plainEnglish)}
                    </p>
                  </div>

                  <div className="rounded-lg border border-hairline bg-[#93c5fd]/15 p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
                      <Sigma className="h-3.5 w-3.5 text-sky-700 dark:text-sky-300" />
                      <span>First-Principles Math ↔ Code</span>
                    </div>
                    <p className="text-xs leading-relaxed text-ink/90">
                      {renderInlineCode(lesson.mathBridge)}
                    </p>
                  </div>
                </div>

                {/* Hand-Worked Trace */}
                <div className="rounded-lg border border-hairline bg-paper p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
                    <Calculator className="h-3.5 w-3.5 text-teal-700 dark:text-[#5eead4]" />
                    <span>Hand-Worked Numerical Verification</span>
                  </div>
                  <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-ink/90 overflow-x-auto">
                    {lesson.handWorkedTrace}
                  </pre>
                </div>
              </div>
            </>
          )}

          {(panelTab === "all" || panelTab === "code") && (
            <>
              {/* Step-by-Step Build Checklist */}
              <div className="rounded-lg border border-hairline bg-paper/60 p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
              <ListChecks className="h-3.5 w-3.5 text-teal-700 dark:text-[#5eead4]" />
              <span>Step-by-Step Build Guide</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {lesson.stepByStepWalkthrough.map((w, idx) => {
                const key = `${lesson.id}-${idx}`;
                const checked = !!checkedWalkthrough[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setCheckedWalkthrough((prev) => ({
                        ...prev,
                        [key]: !prev[key],
                      }))
                    }
                    className={`flex items-start gap-2 rounded-md border p-2.5 text-left text-xs transition-colors ${
                      checked
                        ? "border-emerald-600/60 bg-[#86efac]/20"
                        : "border-hairline bg-surface hover:border-[var(--border-color)]"
                    }`}
                  >
                    {checked ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    ) : (
                      <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
                    )}
                    <div>
                      <div className="font-mono text-[11px] font-bold text-ink">
                        {renderInlineCode(w.step)}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                        {renderInlineCode(w.detail)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Code Viewer + Clickable Line-by-Line Guides */}
          {lesson.files && lesson.files.length > 1 && (
            <div role="group" aria-label="Files of this lesson" className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
              <span className="mr-1 text-muted">{lesson.files.length} files:</span>
              {lesson.files.map(({ file }, i) => (
                <button
                  key={file}
                  type="button"
                  aria-pressed={i === activeFileIdx}
                  onClick={() => setActiveFileIdx(i)}
                  className={`rounded border px-2 py-1 font-semibold transition-colors ${
                    i === activeFileIdx
                      ? "border-[var(--border-color)] bg-[#5eead4] text-slate-950"
                      : "border-hairline bg-surface text-ink hover:border-[var(--border-color)]"
                  }`}
                >
                  {i + 1}. {file.split("/").at(-1)}
                </button>
              ))}
            </div>
          )}
          <div className={text.roomy ? "flex flex-wrap items-start gap-3" : "grid gap-3 xl:grid-cols-[1.25fr_0.95fr] items-start"}>
            <div className={`min-w-0 rounded-lg border border-[var(--border-color)] overflow-hidden ${text.roomy ? "flex-[2_1_34rem]" : ""}`}>
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--bg-subtle)] px-3.5 py-2">
                <span className="truncate font-mono text-xs font-semibold text-ink">
                  {text.folder}/{shown.file}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[var(--border-color)] bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-ink"
                >
                  {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <div
                ref={codeContainerRef}
                className={`${text.roomy ? "max-h-[28rem]" : "max-h-72"} overflow-auto p-2.5 font-mono text-xs leading-relaxed bg-paper/50`}
              >
                <div className="w-max min-w-full">
                  {codeLines.map((line, i) => {
                    const ln = i + 1;
                    const highlighted =
                      activeGuide &&
                      ln >= activeGuide.startLine &&
                      ln <= activeGuide.endLine;
                    return (
                      <div
                        key={ln}
                        ref={(el) => {
                          lineRefs.current[ln] = el;
                        }}
                        onClick={() => {
                          const found = shown.lineGuides.findIndex(
                            (g) => ln >= g.startLine && ln <= g.endLine
                          );
                          if (found !== -1) setActiveGuideIdx(found);
                        }}
                        className={`flex gap-3 rounded px-2 py-0.5 cursor-pointer transition-colors ${
                          highlighted
                            ? "bg-[#fcd34d]/35 dark:bg-[#fcd34d]/20"
                            : "hover:bg-[var(--bg-subtle)]/70"
                        }`}
                      >
                        <span className="w-5 shrink-0 select-none text-right text-muted">
                          {ln}
                        </span>
                        <code className="whitespace-pre font-mono text-ink">
                          {line || " "}
                        </code>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className={`min-w-0 rounded-lg border border-hairline bg-paper/60 p-3 space-y-2 ${text.roomy ? "flex-[1_1_15rem]" : ""}`}>
              <div className="flex items-center gap-1.5 border-b border-hairline pb-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
                <BookOpen className="h-3.5 w-3.5 text-[#0d9488] dark:text-[#5eead4]" />
                <span>Click Line Guide</span>
              </div>
              <div className={text.roomy ? "grid gap-2 grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]" : "max-h-60 overflow-y-auto space-y-2 pr-0.5"}>
                {shown.lineGuides.map((g, idx) => {
                  const isCurrent = idx === activeGuideIdx;
                  return (
                    <button
                      key={g.lines}
                      type="button"
                      onClick={() => setActiveGuideIdx(idx)}
                      className={`w-full rounded-md border p-2.5 text-left transition-colors ${
                        isCurrent
                          ? "border-[var(--border-color)] bg-[#fcd34d]/25"
                          : "border-hairline bg-surface hover:border-[var(--border-color)]"
                      }`}
                    >
                      <div className="font-mono text-[10px] font-bold text-muted">
                        {g.lines}
                      </div>
                      <div className="text-xs font-bold text-ink">{renderInlineCode(g.title)}</div>
                      <p className="mt-1 text-[11px] leading-relaxed text-ink/85">
                        {renderInlineCode(g.explanation)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
            </>
          )}

          {(panelTab === "all" || panelTab === "verify") && (
            <>
              {/* 3. Interactive Command Runner & Expected Output */}
              <div className="rounded-lg border border-[var(--border-color)] bg-paper/70 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
                <Terminal className="h-3.5 w-3.5" />
                <span>Run Command &amp; Verify Checkpoint</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSimulatedLessonIds((prev) => ({ ...prev, [lesson.id]: true }))
                }
                className="brutal-btn inline-flex items-center gap-1.5 rounded-md bg-[#5eead4] px-3 py-1 font-mono text-[11px] font-bold text-slate-950"
              >
                <Play className="h-3 w-3" />
                <span>{hasSimulated ? text.run.again : text.run.button}</span>
              </button>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
              <div className="rounded border border-hairline bg-surface p-2.5">
                <div className="font-mono text-[10px] font-bold uppercase text-muted mb-1">
                  Terminal Command
                </div>
                <code className="font-mono text-[11px] text-ink break-all whitespace-pre-wrap">
                  {lesson.command}
                </code>
              </div>
              <div className="rounded border border-hairline bg-[#5eead4]/15 p-2.5">
                <div className="font-mono text-[10px] font-bold uppercase text-muted mb-1">
                  Expected Checkpoint
                </div>
                <div className="font-mono text-[11px] text-ink">
                  {lesson.checkpoint}
                </div>
              </div>
            </div>

            {hasSimulated && (
              <div className="rounded-md border border-emerald-700 bg-[#141413] p-3 font-mono text-[11px] text-zinc-100 overflow-x-auto">
                <div className="mb-1 flex items-center justify-between text-[10px] text-[#5eead4]">
                  <span>{text.run.shown}</span>
                  <span>{text.run.passed}</span>
                </div>
                <pre className="whitespace-pre-wrap leading-relaxed">
                  {lesson.simulatedOutput}
                </pre>
              </div>
            )}
          </div>

          {/* 4. Check Your Understanding Mini-Quiz */}
          {quiz && (
          <div className="rounded-lg border border-hairline bg-paper/70 p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
              <HelpCircle className="h-3.5 w-3.5 text-[#8b5cf6]" />
              <span>Check Your Understanding</span>
            </div>
            <div className="text-xs font-bold text-ink">{renderInlineCode(quiz.question)}</div>
            <div className="space-y-1.5">
              {quiz.options.map((opt, idx) => {
                const isChosen = chosenQuiz === idx;
                const isRight = idx === quiz.correctIndex;
                let cls =
                  "border-hairline bg-surface text-ink hover:border-[var(--border-color)]";
                if (chosenQuiz !== null) {
                  if (isRight) {
                    cls = "border-emerald-700 bg-[#86efac] text-slate-950 font-semibold";
                  } else if (isChosen) {
                    cls = "border-rose-700 bg-rose-200 dark:bg-rose-950/60 text-ink";
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setQuizAnswers((prev) => ({ ...prev, [lesson.id]: idx }))
                    }
                    className={`w-full rounded border px-3 py-2 text-left text-xs transition-colors ${cls}`}
                  >
                    {renderInlineCode(opt)}
                  </button>
                );
              })}
            </div>
            {chosenQuiz !== null && (
              <div className="rounded border border-hairline bg-[var(--bg-subtle)]/80 px-3 py-2 text-xs text-ink/90">
                <strong>
                  {chosenQuiz === quiz.correctIndex ? "✓ Correct: " : "Explanation: "}
                </strong>
                {renderInlineCode(quiz.explanation)}
              </div>
            )}
          </div>
          )}

          {/* 5. SaaS Adaptation & Production Scaling */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-hairline bg-[#86efac]/15 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
                <Rocket className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>SaaS Adaptation &amp; Extensions</span>
              </div>
              <p className="text-xs leading-relaxed text-ink/90">
                {renderInlineCode(lesson.saasPlaybook)}
              </p>
            </div>

            <div className="rounded-lg border border-hairline bg-[#c4b5fd]/15 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
                <ServerCog className="h-3.5 w-3.5 text-violet-700 dark:text-violet-300" />
                <span>Production Scaling &amp; Numerical Safeguards</span>
              </div>
              <p className="text-xs leading-relaxed text-ink/90">
                {renderInlineCode(lesson.productionEngineering)}
              </p>
            </div>
          </div>
            </>
          )}

          {/* 6. Linear Prev / Complete & Continue Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3">
            <button
              type="button"
              disabled={lesson.id === 1}
              onClick={() => switchLesson(Math.max(1, lesson.id - 1))}
              className="brutal-btn inline-flex items-center gap-1.5 rounded-md bg-surface px-3 py-1.5 font-mono text-xs font-semibold text-ink disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Previous Lesson</span>
            </button>

            {lesson.id < lessons.length ? (
              <button
                type="button"
                onClick={() => {
                  markComplete(lesson.id, true);
                  switchLesson(Math.min(lessons.length, lesson.id + 1));
                }}
                className="brutal-btn inline-flex items-center gap-1.5 rounded-md bg-[#5eead4] px-3.5 py-1.5 font-mono text-xs font-bold text-slate-950"
              >
                <span>Complete &amp; Next Lesson</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => markComplete(lesson.id, true)}
                className="brutal-btn inline-flex items-center gap-1.5 rounded-md bg-[#86efac] px-3.5 py-1.5 font-mono text-xs font-bold text-slate-950"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Finish Course</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
