"use client";

import React, { useMemo, useRef, useState } from "react";
import { BookOpen, Check, Copy, FileCode2, Folder, HelpCircle, TerminalSquare } from "lucide-react";
import { OPT_SAAS_FILES } from "@/data/optSaasProject";

interface ProjectExplorerProps {
  embedded?: boolean;
}

const FOLDERS: ("CORE" | "MODELS" | "SOLVERS" | "TESTS" | "INFRA")[] = [
  "CORE",
  "MODELS",
  "SOLVERS",
  "TESTS",
  "INFRA",
];

const READING_ORDER = [
  "schemas.py",
  "models/production_lp.py",
  "solvers/sensitivity.py",
  "solvers/validator.py",
  "engine.py",
  "main.py",
  "docker-compose.yml",
];

export function ProjectExplorer({ embedded = false }: ProjectExplorerProps) {
  const [selectedPath, setSelectedPath] = useState("schemas.py");
  const [activeAnnIdx, setActiveAnnIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copiedBundle, setCopiedBundle] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const lineRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const filePathsSet = useMemo(
    () => new Set(OPT_SAAS_FILES.map((f) => f.path)),
    []
  );

  const file =
    OPT_SAAS_FILES.find((f) => f.path === selectedPath) || OPT_SAAS_FILES[0];
  const codeLines = file.code.split("\n");
  const activeAnn = file.annotations[activeAnnIdx] || file.annotations[0];

  const handleSelectFile = (path: string) => {
    setSelectedPath(path);
    setActiveAnnIdx(0);
  };

  const handleSelectAnn = (idx: number) => {
    setActiveAnnIdx(idx);
    const ann = file.annotations[idx];
    if (ann) {
      const target = lineRefs.current[ann.startLine];
      target?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(file.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleCopyBundle = async () => {
    const script = [
      "mkdir -p opt_saas/models opt_saas/solvers opt_saas/tests",
      "touch opt_saas/models/__init__.py opt_saas/solvers/__init__.py opt_saas/tests/__init__.py",
      ...OPT_SAAS_FILES.map(
        (f) =>
          `cat << 'EOF' > opt_saas/${f.path}\n${f.code}\nEOF`
      ),
      'echo "Created complete opt_saas/ bundle. Run: cd opt_saas && python -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt && python -m pytest -v"',
    ].join("\n\n");
    try {
      await navigator.clipboard.writeText(script);
      setCopiedBundle(true);
      setTimeout(() => setCopiedBundle(false), 2000);
    } catch {
      // ignore
    }
  };

  const renderDependencyChip = (dep: string) => {
    const isClickable = filePathsSet.has(dep);
    if (!isClickable) {
      return (
        <span
          key={dep}
          className="rounded border border-hairline bg-[var(--bg-subtle)] px-2 py-0.5 text-ink"
        >
          {dep}
        </span>
      );
    }
    return (
      <button
        key={dep}
        type="button"
        onClick={() => handleSelectFile(dep)}
        className="rounded border border-[var(--border-color)] bg-surface px-2 py-0.5 text-ink underline underline-offset-2 hover:bg-[#5eead4] hover:text-slate-950 transition-colors"
      >
        {dep}
      </button>
    );
  };

  return (
    <section id="explorer-project" className="not-prose space-y-6 scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {!embedded && (
            <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
              03 / PROJECT EXPLORER
            </div>
          )}
          <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
            Every file in <code className="font-mono text-2xl sm:text-3xl">opt_saas/</code>, explained line by line
          </h2>
          <p className="mt-2 max-w-3xl text-sm sm:text-base text-muted">
            Inspect all {OPT_SAAS_FILES.length} source, test, and deployment files. Click annotations or dependency chips to jump cleanly across modules, or copy the one-command scaffold script.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyBundle}
          className="brutal-btn inline-flex items-center gap-2 rounded-lg bg-[#5eead4] px-3.5 py-2 font-mono text-xs font-bold text-slate-950"
        >
          {copiedBundle ? <Check className="h-3.5 w-3.5" /> : <TerminalSquare className="h-3.5 w-3.5" />}
          <span>{copiedBundle ? "Copied bash scaffold!" : `Copy full ${OPT_SAAS_FILES.length}-file scaffold`}</span>
        </button>
      </div>

      {/* Suggested Reading Order Bar */}
      <div className="brutal-card px-4 py-2.5 flex flex-wrap items-center gap-2 font-mono text-xs">
        <span className="text-muted">Suggested reading order:</span>
        {READING_ORDER.map((p, idx) => (
          <React.Fragment key={p}>
            <button
              type="button"
              onClick={() => handleSelectFile(p)}
              className={`underline underline-offset-4 hover:text-ink transition-colors ${
                selectedPath === p ? "font-bold text-ink" : "text-muted"
              }`}
            >
              {p}
            </button>
            {idx < READING_ORDER.length - 1 && (
              <span className="text-muted">→</span>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* 5-Column File Tree */}
      <div className="brutal-card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2 font-mono text-xs font-bold text-ink">
          <span className="flex items-center gap-2">
            <Folder className="h-4 w-4" />
            <span>opt_saas/ ({OPT_SAAS_FILES.length} files)</span>
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {FOLDERS.map((folder) => {
            const folderFiles = OPT_SAAS_FILES.filter((f) => f.folder === folder);
            return (
              <div
                key={folder}
                className="rounded-lg border border-hairline bg-paper/60 p-3 space-y-2"
              >
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                  {folder}/
                </div>
                <div className="space-y-1.5">
                  {folderFiles.map((f) => {
                    const isSelected = f.path === selectedPath;
                    return (
                      <button
                        key={f.path}
                        type="button"
                        onClick={() => handleSelectFile(f.path)}
                        className={`flex w-full items-center justify-between rounded-md border px-2.5 py-1.5 font-mono text-xs transition-colors ${
                          isSelected
                            ? "border-[var(--border-color)] bg-[#141413] text-white font-semibold"
                            : "border-hairline bg-surface text-ink hover:border-[var(--border-color)]"
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-70" />
                          <span className="truncate">{f.path}</span>
                        </span>
                        <span
                          style={{ backgroundColor: f.dotColor }}
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-950"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3-Column Code + Line Guide + Connects To */}
      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.9fr_0.85fr]">
        {/* Code Viewer */}
        <div className="brutal-card min-w-0 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b-[1.5px] border-[var(--border-color)] bg-[var(--bg-subtle)] px-4 py-2.5">
            <span className="font-mono text-xs font-bold text-ink">
              opt_saas/{file.path}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded border border-[var(--border-color)] bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold text-ink hover:bg-[#5eead4] hover:text-slate-950 transition-colors"
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
          <div className="overflow-x-auto p-3 font-mono text-xs leading-relaxed max-h-[380px] overflow-y-auto">
            {codeLines.map((line, i) => {
              const lineNum = i + 1;
              const highlighted =
                activeAnn &&
                lineNum >= activeAnn.startLine &&
                lineNum <= activeAnn.endLine;
              return (
                <div
                  key={lineNum}
                  ref={(el) => {
                    lineRefs.current[lineNum] = el;
                  }}
                  onClick={() => {
                    const idx = file.annotations.findIndex(
                      (a) => lineNum >= a.startLine && lineNum <= a.endLine
                    );
                    if (idx !== -1) setActiveAnnIdx(idx);
                  }}
                  className={`flex gap-3 px-2 rounded cursor-pointer transition-colors ${
                    highlighted
                      ? "bg-[#fcd34d]/30 dark:bg-[#fcd34d]/15"
                      : "hover:bg-[var(--bg-subtle)]/50"
                  }`}
                >
                  <span className="w-6 shrink-0 select-none text-right text-muted">
                    {lineNum}
                  </span>
                  <code className="whitespace-pre font-mono text-ink">{line || " "}</code>
                </div>
              );
            })}
          </div>
        </div>

        {/* Line-by-line guide */}
        <div className="brutal-card p-4 space-y-3">
          <div className="flex items-center gap-2 font-serif text-lg font-bold text-ink">
            <BookOpen className="h-4 w-4" />
            <span>Line-by-line guide</span>
          </div>
          <div className="space-y-2.5">
            {file.annotations.map((ann, idx) => {
              const isActive = idx === activeAnnIdx;
              return (
                <button
                  key={ann.lines}
                  type="button"
                  onClick={() => handleSelectAnn(idx)}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    isActive
                      ? "border-[var(--border-color)] bg-[#fcd34d]/25"
                      : "border-hairline bg-paper/50 hover:border-[var(--border-color)]"
                  }`}
                >
                  <div className="font-mono text-[10px] font-bold text-muted">
                    {ann.lines}
                  </div>
                  <div className="mt-0.5 font-sans text-xs font-bold text-ink">
                    {ann.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {ann.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Connects to + Why it exists */}
        <div className="space-y-4">
          <div className="brutal-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-serif text-lg font-bold text-ink">
                Connects to
              </span>
              <span
                style={{ backgroundColor: file.badgeColor }}
                className="rounded border border-slate-950 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-950"
              >
                {file.badge}
              </span>
            </div>

            <div className="space-y-1.5 text-center font-mono text-[11px]">
              <div className="text-[10px] uppercase tracking-wider text-muted">
                Called By
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {file.calledBy.map((c) => renderDependencyChip(c))}
              </div>
              <div className="text-muted">↓</div>
              <div
                style={{ backgroundColor: file.badgeColor }}
                className="rounded-md border-[1.5px] border-slate-950 px-3 py-2 font-bold text-slate-950"
              >
                {file.path}
              </div>
              <div className="text-muted">↓</div>
              <div className="text-[10px] uppercase tracking-wider text-muted">
                Calls / Imports
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {file.calls.length > 0 ? (
                  file.calls.map((c) => renderDependencyChip(c))
                ) : (
                  <span className="text-muted">Pure Python</span>
                )}
              </div>
            </div>

            <div className="border-t border-hairline pt-2.5 text-xs text-muted">
              <span className="font-mono text-[10px] uppercase tracking-wider text-ink block mb-0.5">
                Reads / Writes
              </span>
              {file.readsWrites}
            </div>
          </div>

          <div className="brutal-card p-4">
            <div className="font-serif text-base font-bold text-ink">
              Why it exists
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {file.whyExists}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Check Quiz */}
      <div className="brutal-card p-5 space-y-4">
        <div className="flex items-center gap-2 font-serif text-lg font-bold text-ink">
          <HelpCircle className="h-4 w-4 text-[#8b5cf6]" />
          <span>
            Quick Check: <code className="font-mono text-base">{file.path}</code>
          </span>
        </div>

        <div className={`grid gap-4 ${file.quiz.length > 1 ? "md:grid-cols-3" : ""}`}>
          {file.quiz.map((q, qIdx) => {
            const key = `${file.path}-${qIdx}`;
            const chosen = answers[key];
            return (
              <div
                key={key}
                className="rounded-lg border border-hairline bg-paper/60 p-3.5 space-y-2.5"
              >
                <div className="font-mono text-[10px] text-muted">
                  Question {qIdx + 1} of {file.quiz.length}
                </div>
                <div className="text-xs font-bold text-ink leading-snug">
                  {q.question}
                </div>
                <div className="space-y-1.5">
                  {q.options.map((opt, optIdx) => {
                    const isChosen = chosen === optIdx;
                    const isRight = optIdx === q.correctIndex;
                    let cls =
                      "border-hairline bg-surface text-ink hover:border-[var(--border-color)]";
                    if (chosen !== undefined) {
                      if (isRight) {
                        cls =
                          "border-emerald-700 bg-[#86efac] text-slate-950 font-semibold";
                      } else if (isChosen) {
                        cls =
                          "border-rose-700 bg-rose-200 dark:bg-rose-950/60 text-ink";
                      }
                    }
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [key]: optIdx }))
                        }
                        className={`w-full rounded border px-2.5 py-2 text-left text-[11px] leading-snug transition-colors ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {chosen !== undefined && q.explanation && (
                  <p className="rounded border border-hairline bg-[var(--bg-subtle)]/75 px-2.5 py-1.5 text-[11px] text-ink/90 leading-snug">
                    <strong>{chosen === q.correctIndex ? "✓ " : "Why: "}</strong>
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
