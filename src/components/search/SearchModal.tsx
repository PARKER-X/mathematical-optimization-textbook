"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { createSearch, mark } from "@/lib/search/find.mjs";

type Result = import("@/lib/search/find.mjs").Result;
type Piece = ReturnType<typeof mark>[number];

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

/** Outside the component, so that everything it has loaded stays for the next search. */
const search = createSearch(async (name) => {
  const response = await fetch(`/search/${name}.json`);
  if (!response.ok) throw new Error(`${response.url}: ${response.status}`);
  return response.json();
});

function Marked({ pieces }: { pieces: Piece[] }) {
  return pieces.map(({ text, found }, i) =>
    found ? (
      <mark key={i} className="rounded bg-amber-200/70 px-0.5 text-ink dark:bg-amber-500/30">
        {text}
      </mark>
    ) : (
      text
    )
  );
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  return open ? <SearchDialog onClose={onClose} /> : null;
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  /** The results on screen. They stay until those of the next query are there. */
  const [found, setFound] = useState<{ query: string; results: Result[]; excerpts: Piece[][] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  /** What to return to, noted before the field takes the focus */
  const [before] = useState(() => document.activeElement);

  useEffect(() => {
    // A failure shows once there is a query
    search.open().catch(() => {});
    return () => {
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, [before]);

  useEffect(() => {
    setFailed(false);
    if (!query.trim()) {
      setFound(null);
      return;
    }
    let current = true;
    const show = (results: Result[], excerpts: Piece[][]) => {
      if (current) setFound({ query, results, excerpts });
    };
    search
      .find(query)
      .then(async (results) => {
        if (current) setSelected(0);
        show(results, []);
        show(results, await Promise.all(results.map((result) => search.excerpt(result, query))));
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [query]);

  const results = found?.results ?? [];

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      onClose();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = selected + (event.key === "ArrowDown" ? 1 : -1);
      setSelected(Math.max(0, Math.min(next, results.length - 1)));
    } else if (event.key === "Enter" && event.target instanceof HTMLInputElement && results[selected]) {
      event.preventDefault();
      router.push(results[selected].href);
      onClose();
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-16 backdrop-blur-sm sm:pt-24"
      onClick={onClose}
      onKeyDown={onKeyDown}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search the book"
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-hairline bg-surface shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-hairline px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-muted" />
          <input
            name="searchQuery"
            role="combobox"
            aria-label="Search the sections of the book"
            aria-expanded={results.length > 0}
            aria-controls="search-results"
            aria-activedescendant={results.length > 0 ? `search-result-${selected}` : undefined}
            autoComplete="off"
            autoFocus
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search every section of the book..."
            className="w-full bg-transparent text-base text-ink placeholder:text-muted focus:outline-none sm:text-sm"
          />
          <button type="button" onClick={onClose} aria-label="Close search" className="rounded p-1 text-muted hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>

        {(failed || !found || results.length === 0) && (
          <p role="status" className="px-6 py-10 text-center text-sm text-muted">
            {failed
              ? "The search could not be loaded. Check your connection and type again."
              : found
                ? `No section contains “${found.query.trim()}”.`
                : "Type a topic, a name, a theorem number or a Python function."}
          </p>
        )}

        <div
          ref={list}
          id="search-results"
          role="listbox"
          aria-label="Sections"
          className={`max-h-[60vh] divide-y divide-hairline overflow-y-auto ${failed ? "hidden" : ""}`}
        >
          {found &&
            results.map((result, i) => (
              <Link
                key={result.href}
                id={`search-result-${i}`}
                role="option"
                aria-selected={i === selected}
                href={result.href}
                prefetch={false}
                tabIndex={-1}
                onClick={onClose}
                onMouseMove={() => setSelected(i)}
                className={`block px-4 py-3 ${i === selected ? "bg-[var(--bg-subtle)]" : ""}`}
              >
                <span className="block text-xs font-medium text-teal-800 dark:text-[#5eead4]">
                  {result.chapter}
                  {result.under && ` › ${result.under}`}
                </span>
                <span className="mt-0.5 block text-sm font-semibold text-ink">
                  <Marked pieces={mark(result.heading, found.query)} />
                </span>
                {/* Two lines high from the start, so nothing moves when the text arrives */}
                <span className="mt-1 line-clamp-2 min-h-[2rem] text-xs text-muted">
                  <Marked pieces={found.excerpts[i] ?? []} />
                </span>
              </Link>
            ))}
        </div>
      </div>
    </div>
  );
}
