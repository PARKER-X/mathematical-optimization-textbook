"use client";

import React, { useEffect, useRef, useState } from "react";
import { BookOpen, Check, Copy, Terminal } from "lucide-react";
import { CodeOutput } from "./CodeOutput";
import { RunPanel } from "./RunPanel";

export interface LineGuide {
  lines: string;
  startLine: number;
  endLine: number;
  title: string;
  explanation: string;
}

interface AnnotatedCodeExplorerProps {
  /** A file in code/<chapter slug>/. */
  file: string;
  /** Filled in from the file by src/lib/book.mjs, never typed. */
  code: string;
  output?: string;
  /** For a listing that also runs in a browser: what that takes, as JSON */
  run?: string;
  guides: LineGuide[];
}

export function AnnotatedCodeExplorer({
  file,
  code,
  output,
  run,
  guides,
}: AnnotatedCodeExplorerProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const codeContainerRef = useRef<HTMLDivElement | null>(null);
  const lineRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const lines = code.trimEnd().split("\n");
  const activeGuide = guides[activeIdx] || guides[0];

  useEffect(() => {
    if (!activeGuide || !codeContainerRef.current) return;
    const container = codeContainerRef.current;
    const target = lineRefs.current[activeGuide.startLine];
    if (!target) return;
    const targetTop = target.offsetTop - container.offsetTop;
    const desiredScroll = Math.max(0, targetTop - container.clientHeight * 0.25);
    container.scrollTo({ top: desiredScroll, behavior: "smooth" });
  }, [activeIdx, activeGuide]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code.trimEnd());
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="not-prose my-8 space-y-3">
      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.95fr] items-start">
        {/* Left: Line-Numbered Code Panel */}
        <div className="brutal-card min-w-0 overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b-[1.5px] border-[var(--border-color)] bg-[var(--bg-subtle)] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2 font-mono text-xs font-bold text-ink">
              <Terminal className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{file}</span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="no-print inline-flex shrink-0 items-center gap-1 rounded border border-[var(--border-color)] bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold text-ink hover:bg-[#5eead4] hover:text-slate-950 transition-colors"
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>

          <div
            ref={codeContainerRef}
            className="max-h-[430px] overflow-auto p-3 font-mono text-xs leading-relaxed print:max-h-none print:overflow-visible"
          >
            <div className="w-max min-w-full print:w-auto">
              {lines.map((line, i) => {
                const ln = i + 1;
                const isHighlighted =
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
                      const found = guides.findIndex(
                        (g) => ln >= g.startLine && ln <= g.endLine
                      );
                      if (found !== -1) setActiveIdx(found);
                    }}
                    className={`flex gap-3 rounded px-2 py-0.5 cursor-pointer transition-colors ${
                      isHighlighted
                        ? "bg-[#fcd34d]/30 dark:bg-[#fcd34d]/15"
                        : "hover:bg-[var(--bg-subtle)]/60"
                    }`}
                  >
                    <span className="w-6 shrink-0 select-none text-right text-muted">
                      {ln}
                    </span>
                    <code className="whitespace-pre font-mono text-ink print:whitespace-pre-wrap">
                      {line || " "}
                    </code>
                  </div>
                );
              })}
            </div>
          </div>
          <CodeOutput output={output} />
          {run && <RunPanel file={file} code={code} changed={false} output={output} {...JSON.parse(run)} />}
        </div>

        {/* Right: Line-by-Line Guide */}
        <div className="brutal-card min-w-0 p-4 space-y-3">
          <div className="flex items-center gap-2 border-b border-hairline pb-2 font-serif text-base font-bold text-ink">
            <BookOpen className="h-4 w-4 text-[#0d9488] dark:text-[#5eead4]" />
            <span>Line-by-Line Code &amp; Math Guide</span>
          </div>

          <div className="max-h-[375px] overflow-y-auto space-y-2.5 pr-1 print:max-h-none print:overflow-visible">
            {guides.map((g, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={g.lines}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`w-full rounded-lg border p-3 text-left transition-colors print:break-inside-avoid ${
                    active
                      ? "border-[var(--border-color)] bg-[#fcd34d]/25"
                      : "border-hairline bg-paper/60 hover:border-[var(--border-color)]"
                  }`}
                >
                  <div className="font-mono text-[10px] font-bold text-muted">
                    {g.lines}
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-ink">
                    {g.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-ink/85">
                    {g.explanation}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

