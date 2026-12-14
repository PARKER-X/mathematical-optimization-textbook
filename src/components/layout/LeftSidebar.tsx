"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronDown, ChevronRight, Circle } from "lucide-react";
import type { PartGroup } from "@/types/book";
import { loadProgress } from "@/lib/progress";

interface LeftSidebarProps {
  parts: PartGroup[];
  currentSlug: string;
  onNavigate?: () => void;
}

export function LeftSidebar({
  parts,
  currentSlug,
  onNavigate,
}: LeftSidebarProps) {
  const [completedSlugs, setCompletedSlugs] = useState<string[]>([]);
  const [expandedParts, setExpandedParts] = useState<Record<string, boolean>>(
    () => {
      const init: Record<string, boolean> = {};
      for (const p of parts) {
        init[p.part] = p.chapters.some((c) => c.slug === currentSlug);
      }
      return init;
    }
  );

  useEffect(() => {
    const sync = () => setCompletedSlugs(loadProgress().completedSlugs);
    sync();
    window.addEventListener("math-opt-progress-change", sync);
    return () => window.removeEventListener("math-opt-progress-change", sync);
  }, []);

  const totalChapters = parts.reduce((acc, p) => acc + p.chapters.length, 0);
  const completedCount = completedSlugs.length;
  const pct =
    totalChapters > 0 ? Math.round((completedCount / totalChapters) * 100) : 0;

  const togglePart = (partKey: string) => {
    setExpandedParts((prev) => ({ ...prev, [partKey]: !prev[partKey] }));
  };

  return (
    <nav aria-label="Book chapters" className="flex flex-col gap-4 text-sm">
      <div className="rounded-lg border border-hairline bg-surface p-3">
        <div className="flex items-center justify-between text-xs font-medium text-muted mb-1.5">
          <span>Reading Progress</span>
          <span className="font-mono text-ink">
            {completedCount}/{totalChapters} ({pct}%)
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            className="h-full bg-accent transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        {parts.map((part) => {
          const isOpen = !!expandedParts[part.part];
          return (
            <div key={part.part}>
              <button
                type="button"
                onClick={() => togglePart(part.part)}
                className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs font-semibold uppercase tracking-wider text-muted hover:bg-[var(--bg-subtle)] hover:text-ink transition-colors"
              >
                <span className="truncate">{part.partTitle}</span>
                {isOpen ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                )}
              </button>

              {isOpen && (
                <ul className="mt-1 space-y-0.5 pl-2 border-l border-hairline ml-2">
                  {part.chapters.map((ch) => {
                    const active = ch.slug === currentSlug;
                    const done = completedSlugs.includes(ch.slug);
                    return (
                      <li key={ch.slug}>
                        <Link
                          href={`/chapters/${ch.slug}`}
                          onClick={onNavigate}
                          className={`flex items-start gap-2 rounded-md px-2.5 py-1.5 text-[13px] leading-snug transition-colors ${
                            active
                              ? "bg-accent/10 font-semibold text-accent"
                              : "text-muted hover:bg-[var(--bg-subtle)] hover:text-ink"
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-35" />
                          )}
                          <span>
                            {ch.chapterNumber}. {ch.title}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}

