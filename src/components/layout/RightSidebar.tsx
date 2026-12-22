"use client";

import React, { useEffect, useState } from "react";
import katex from "katex";
import { CheckCircle2, Circle, Download, Printer } from "lucide-react";
import type { HeadingItem } from "@/types/book";
import { loadProgress, toggleChapterComplete } from "@/lib/progress";

interface RightSidebarProps {
  headings: HeadingItem[];
  slug: string;
  onNavigate?: () => void;
}

export function RightSidebar({
  headings,
  slug,
  onNavigate,
}: RightSidebarProps) {
  const [activeId, setActiveId] = useState<string>("");
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    const sync = () => {
      const p = loadProgress();
      setCompleted(p.completedSlugs.includes(slug));
    };
    sync();
    window.addEventListener("math-opt-progress-change", sync);
    return () => window.removeEventListener("math-opt-progress-change", sync);
  }, [slug]);

  useEffect(() => {
    if (headings.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: "-80px 0px -70% 0px", threshold: 0.1 }
    );

    for (const h of headings) {
      const el = document.getElementById(h.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [headings]);

  const handleToggleComplete = () => {
    const next = toggleChapterComplete(slug);
    setCompleted(next.completedSlugs.includes(slug));
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="space-y-2">
        <button
          type="button"
          onClick={handleToggleComplete}
          className={`flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2 font-medium transition-colors ${
            completed
              ? "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : "border-hairline bg-surface text-ink hover:bg-[var(--bg-subtle)]"
          }`}
        >
          {completed ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Chapter Completed</span>
            </>
          ) : (
            <>
              <Circle className="h-3.5 w-3.5" />
              <span>Mark as Completed</span>
            </>
          )}
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center gap-1.5 rounded-md border border-hairline bg-surface px-2.5 py-2 text-muted hover:text-ink transition-colors"
            title="Save this chapter as PDF via Print"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Save PDF</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center gap-1.5 rounded-md border border-hairline bg-surface px-2.5 py-2 text-muted hover:text-ink transition-colors"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {headings.length > 0 && (
        <div>
          <div className="mb-2.5 font-semibold uppercase tracking-wider text-muted">
            On this page
          </div>
          <ul className="space-y-1.5 border-l border-hairline">
            {headings.map((h) => {
              const isActive = activeId === h.id;
              return (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    onClick={onNavigate}
                    className={`block border-l-2 -ml-px py-0.5 transition-colors ${
                      h.level === 3 ? "pl-5" : "pl-3"
                    } ${
                      isActive
                        ? "border-[#0d9488] dark:border-[#5eead4] font-semibold text-teal-800 dark:text-[#5eead4]"
                        : "border-transparent text-muted hover:text-ink"
                    }`}
                  >
                    {h.text.split(/\$([^$]+)\$/).map((piece, i) =>
                      i % 2 === 0 ? (
                        piece
                      ) : (
                        <span
                          key={i}
                          dangerouslySetInnerHTML={{
                            __html: katex.renderToString(piece, { throwOnError: false }),
                          }}
                        />
                      )
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

