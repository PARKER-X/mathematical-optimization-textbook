"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Circle,
  Filter,
  Home,
  PanelLeftClose,
} from "lucide-react";
import type { PartGroup } from "@/types/book";
import { loadProgress } from "@/lib/progress";

interface LeftSidebarProps {
  parts: PartGroup[];
  currentSlug: string;
  onNavigate?: () => void;
  onCollapseSidebar?: () => void;
}

const PROGRESS_COLLAPSE_KEY = "math-opt-progress-collapsed-v1";

export function LeftSidebar({
  parts,
  currentSlug,
  onNavigate,
  onCollapseSidebar,
}: LeftSidebarProps) {
  const [completedSlugs, setCompletedSlugs] = useState<string[]>([]);
  const [filterText, setFilterText] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [progressCollapsed, setProgressCollapsed] = useState(false);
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
    try {
      const saved = window.localStorage.getItem(PROGRESS_COLLAPSE_KEY);
      if (saved === "true") setProgressCollapsed(true);
    } catch {
      // ignore
    }
    window.addEventListener("math-opt-progress-change", sync);
    return () => window.removeEventListener("math-opt-progress-change", sync);
  }, []);

  const toggleProgressCard = () => {
    setProgressCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(PROGRESS_COLLAPSE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const totalChapters = parts.reduce((acc, p) => acc + p.chapters.length, 0);
  const completedCount = completedSlugs.length;
  const pct =
    totalChapters > 0 ? Math.round((completedCount / totalChapters) * 100) : 0;

  const togglePart = (partKey: string) => {
    setExpandedParts((prev) => ({ ...prev, [partKey]: !prev[partKey] }));
  };

  const q = filterText.trim().toLowerCase();

  return (
    <nav aria-label="Book chapters" className="flex flex-col gap-3.5 text-sm">
      {/* Collapsible Study Progress Card */}
      <div className="brutal-card px-3 py-2.5">
        <div className="flex items-center justify-between gap-2 font-mono text-[11px] font-medium text-muted">
          <button
            type="button"
            onClick={toggleProgressCard}
            aria-expanded={!progressCollapsed}
            title={progressCollapsed ? "Expand progress" : "Collapse progress"}
            className="flex flex-1 items-center justify-between gap-2 text-left hover:text-ink transition-colors"
          >
            <span className="flex items-center gap-1.5">
              {progressCollapsed ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
              <span>PROGRESS</span>
            </span>
            <span className="text-ink font-bold">
              {completedCount}/{totalChapters} ({pct}%)
            </span>
          </button>

          {onCollapseSidebar && (
            <button
              type="button"
              onClick={onCollapseSidebar}
              title="Collapse chapters sidebar"
              aria-label="Collapse chapters sidebar"
              className="rounded p-1 text-muted hover:bg-[var(--bg-subtle)] hover:text-ink transition-colors"
            >
              <PanelLeftClose className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {!progressCollapsed && (
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full border border-[var(--border-color)] bg-paper">
            <div
              className="h-full bg-[#5eead4] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <Link
          href="/"
          onClick={onNavigate}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-muted hover:text-ink transition-colors"
        >
          <Home className="h-3.5 w-3.5" />
          <span>Overview &amp; Labs</span>
        </Link>
        <button
          type="button"
          onClick={() => setUnreadOnly((u) => !u)}
          className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
            unreadOnly
              ? "border-[var(--border-color)] bg-[#5eead4] text-slate-950"
              : "border-hairline bg-surface text-muted hover:text-ink"
          }`}
        >
          {unreadOnly ? "Unread Only ✓" : "Filter Unread"}
        </button>
      </div>

      {/* Quick Chapter Filter */}
      <div className="relative">
        <Filter className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted" />
        <input
          id="sidebar-chapter-filter"
          name="chapterFilter"
          aria-label="Filter chapters"
          type="text"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Filter chapters..."
          className="w-full rounded-md border border-hairline bg-surface py-1.5 pl-8 pr-7 font-mono text-xs text-ink placeholder:text-muted focus:border-[var(--border-color)] focus:outline-none"
        />
        {filterText && (
          <button
            type="button"
            onClick={() => setFilterText("")}
            aria-label="Clear filter"
            className="absolute right-2 top-1.5 rounded px-1 font-mono text-xs text-muted hover:text-ink"
          >
            ×
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        {parts.map((part) => {
          const partDoneCount = part.chapters.filter((c) =>
            completedSlugs.includes(c.slug)
          ).length;
          const matchingChapters = part.chapters.filter((c) => {
            if (unreadOnly && completedSlugs.includes(c.slug) && c.slug !== currentSlug) {
              return false;
            }
            if (!q) return true;
            return (
              c.title.toLowerCase().includes(q) ||
              String(c.chapterNumber).includes(q) ||
              part.partTitle.toLowerCase().includes(q)
            );
          });

          if ((q || unreadOnly) && matchingChapters.length === 0) return null;
          const isOpen = q || unreadOnly ? true : !!expandedParts[part.part];

          return (
            <div key={part.part}>
              <button
                type="button"
                onClick={() => togglePart(part.part)}
                className="flex w-full items-center justify-between gap-1.5 rounded-md px-2 py-1.5 text-left font-mono text-[11px] font-bold uppercase tracking-wider text-muted hover:bg-[var(--bg-subtle)] hover:text-ink transition-colors"
              >
                <span className="truncate">{part.partTitle}</span>
                <span className="flex items-center gap-1 shrink-0">
                  <span className="text-[10px] font-normal">
                    {partDoneCount}/{part.chapters.length}
                  </span>
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                  )}
                </span>
              </button>

              {isOpen && (
                <ul className="mt-1 space-y-0.5 pl-2 border-l border-[var(--border-color)]/30 ml-2">
                  {matchingChapters.map((ch) => {
                    const active = ch.slug === currentSlug;
                    const done = completedSlugs.includes(ch.slug);
                    return (
                      <li key={ch.slug}>
                        <Link
                          href={`/chapters/${ch.slug}`}
                          onClick={onNavigate}
                          className={`flex items-start gap-2 rounded-md px-2.5 py-1.5 text-[12.5px] leading-snug transition-colors ${
                            active
                              ? "border border-[var(--border-color)] bg-[#5eead4] font-bold text-slate-950 shadow-[1.5px_1.5px_0px_#141413]"
                              : "text-muted hover:bg-[var(--bg-subtle)] hover:text-ink"
                          }`}
                        >
                          {done ? (
                            <CheckCircle2
                              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                active
                                  ? "text-slate-950"
                                  : "text-emerald-600 dark:text-emerald-400"
                              }`}
                            />
                          ) : (
                            <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-40" />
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
