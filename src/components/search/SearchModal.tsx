"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, ArrowRight, FileText } from "lucide-react";
import type { SearchDocument } from "@/types/book";

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

function highlightMatch(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "gi");
  const parts = text.split(regex);
  return parts.map((part, i) =>
    regex.test(part) ? (
      <mark
        key={i}
        className="rounded bg-amber-200/70 dark:bg-amber-500/30 px-0.5 text-ink"
      >
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [docs, setDocs] = useState<SearchDocument[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    if (!open || docs.length > 0) return;
    fetch("/search-index.json")
      .then((res) => (res.ok ? res.json() : []))
      .then((data: SearchDocument[]) => setDocs(data))
      .catch(() => {});
  }, [open, docs.length]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return docs.slice(0, 8);
    return docs
      .filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q) ||
          d.partTitle.toLowerCase().includes(q) ||
          d.bodyText.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [docs, query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(i + 1, Math.max(0, results.length - 1)));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" && results[selectedIdx]) {
        e.preventDefault();
        router.push(`/chapters/${results[selectedIdx].slug}`);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, results, selectedIdx, router, onClose]);

  if (!open) return null;

  const getSnippet = (doc: SearchDocument): string => {
    const q = query.trim().toLowerCase();
    if (!q) return doc.description || doc.excerpt;
    const idx = doc.bodyText.toLowerCase().indexOf(q);
    if (idx === -1) return doc.description || doc.excerpt;
    const start = Math.max(0, idx - 60);
    const end = Math.min(doc.bodyText.length, idx + 140);
    return (start > 0 ? "..." : "") + doc.bodyText.slice(start, end) + "...";
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm pt-16 sm:pt-24 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-hairline bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-hairline px-4 py-3">
          <Search className="h-4 w-4 text-muted shrink-0" />
          <input
            id="global-search-input"
            name="searchQuery"
            aria-label="Search chapters, theorems, algorithms, or Python solvers"
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chapters, theorems, algorithms, or Python solvers..."
            className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded p-1 text-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-hairline">
          {results.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-muted">
              No matching chapters or concepts found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((doc, idx) => (
              <button
                key={doc.slug}
                type="button"
                onClick={() => {
                  router.push(`/chapters/${doc.slug}`);
                  onClose();
                }}
                onMouseEnter={() => setSelectedIdx(idx)}
                className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                  idx === selectedIdx
                    ? "bg-[var(--bg-subtle)]"
                    : "hover:bg-[var(--bg-subtle)]/60"
                }`}
              >
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-teal-800 dark:text-[#5eead4]" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-teal-800 dark:text-[#5eead4]">
                      Ch. {doc.chapterNumber} · {doc.partTitle}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted shrink-0" />
                  </div>
                  <div className="font-semibold text-sm text-ink mt-0.5">
                    {highlightMatch(doc.title, query)}
                  </div>
                  <p className="mt-1 text-xs text-muted line-clamp-2">
                    {highlightMatch(getSnippet(doc), query)}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

