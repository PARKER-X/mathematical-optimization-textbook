"use client";

import React from "react";
import Link from "next/link";
import {
  Download,
  Menu,
  Moon,
  Search,
  Sun,
  ListTree,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
import bookPdf from "@/data/book-pdf.json";
import type { FontSizeOption } from "@/types/book";

interface SiteHeaderProps {
  onOpenSearch: () => void;
  onOpenLeftDrawer?: () => void;
  onOpenRightDrawer?: () => void;
  showReadingControls?: boolean;
}

export function SiteHeader({
  onOpenSearch,
  onOpenLeftDrawer,
  onOpenRightDrawer,
  showReadingControls = false,
}: SiteHeaderProps) {
  const { theme, toggleTheme, textSize, setTextSize } = useTheme();
  const textSizes: FontSizeOption[] = ["sm", "md", "lg"];

  const cycleTextSize = () => {
    const idx = textSizes.indexOf(textSize);
    setTextSize(textSizes[(idx + 1) % textSizes.length]);
  };

  return (
    <>
    <a
      href="#content"
      className="no-print sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:border-[1.5px] focus:border-[var(--border-color)] focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink"
    >
      Skip to the content
    </a>
    <header className="no-print sticky top-0 z-40 border-b-[1.5px] border-[var(--border-color)] bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      <div className={`mx-auto flex h-14 ${showReadingControls ? "max-w-[1920px] lg:pr-[18px]" : "max-w-[1400px]"} items-center justify-between gap-1.5 sm:gap-2 px-3 sm:px-6`}>
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          {showReadingControls && onOpenLeftDrawer && (
            <button
              type="button"
              onClick={onOpenLeftDrawer}
              aria-label="Open chapter navigation"
              className="brutal-btn inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface text-ink xl:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}
          <Link
            href="/"
            className="font-serif text-sm sm:text-lg font-bold tracking-tight text-ink hover:opacity-80 transition-opacity truncate"
          >
            math<span className="text-muted font-normal mx-0.5">/</span>
            optimization
          </Link>
        </div>

        {!showReadingControls && (
          <nav className="hidden md:flex items-center gap-4 text-xs font-medium text-muted">
            <a href="#taxonomy" className="hover:text-ink transition-colors">
              Families
            </a>
            <a href="#pipeline" className="hover:text-ink transition-colors">
              Pipeline
            </a>
            <a href="#explorer" className="hover:text-ink transition-colors">
              Labs &amp; Case Studies
            </a>
            <a href="#curriculum" className="hover:text-ink transition-colors">
              Curriculum
            </a>
            <a href="#saas-studio" className="hover:text-ink transition-colors">
              SaaS Studio
            </a>
            <a href="#sponsors" className="hover:text-ink transition-colors">
              Sponsors
            </a>
          </nav>
        )}

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search the book"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border-[1.5px] border-[var(--border-color)] bg-surface px-2 sm:px-2.5 text-xs font-medium text-muted hover:text-ink transition-colors"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Search</span>
            <kbd className="hidden lg:inline-block rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-ink border border-hairline">
              Ctrl K
            </kbd>
          </button>

          {showReadingControls && (
            <>
              <button
                type="button"
                onClick={cycleTextSize}
                aria-label={`Cycle text size (current ${textSize})`}
                className="sm:hidden inline-flex h-8 items-center justify-center rounded-md border-[1.5px] border-[var(--border-color)] bg-surface px-2 font-mono text-[10px] font-bold uppercase text-ink"
              >
                {textSize}
              </button>
              <div
                role="group"
                aria-label="Reading text size"
                className="hidden sm:inline-flex h-8 overflow-hidden rounded-md border-[1.5px] border-[var(--border-color)] bg-surface font-mono text-[11px] font-bold"
              >
                {textSizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setTextSize(sz)}
                    className={`px-2 uppercase transition-colors ${
                      textSize === sz
                        ? "bg-[#5eead4] text-slate-950"
                        : "text-muted hover:text-ink hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </>
          )}

          <a
            href="/mathematical-optimization-textbook.pdf"
            download="Mathematical-Optimization-Textbook.pdf"
            title={`Download the whole book as a PDF: ${bookPdf.pages} pages, ${bookPdf.megabytes} MB`}
            className="brutal-btn inline-flex h-8 items-center gap-1.5 rounded-md bg-[#5eead4] px-2 sm:px-3 text-xs font-semibold text-slate-950 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Book PDF</span>
            <span className="hidden sm:inline lg:hidden">PDF</span>
          </a>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="brutal-btn inline-flex h-8 items-center gap-1.5 rounded-md bg-surface px-2 sm:px-2.5 text-xs font-semibold text-ink whitespace-nowrap"
          >
            {theme === "dark" ? (
              <>
                <Sun className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Dark mode</span>
              </>
            )}
          </button>

          {showReadingControls && onOpenRightDrawer && (
            <button
              type="button"
              onClick={onOpenRightDrawer}
              aria-label="Open table of contents"
              className="brutal-btn inline-flex h-8 w-8 items-center justify-center rounded-md bg-surface text-ink lg:hidden"
            >
              <ListTree className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {!showReadingControls && (
        <div className="md:hidden border-t border-hairline bg-paper px-3 py-1.5 overflow-x-auto">
          <div className="flex items-center gap-3 font-mono text-[11px] text-muted whitespace-nowrap">
            <a href="#taxonomy" className="hover:text-ink">Families</a>
            <a href="#pipeline" className="hover:text-ink">Pipeline</a>
            <a href="#explorer" className="hover:text-ink">Labs</a>
            <a href="#curriculum" className="hover:text-ink">Curriculum</a>
            <a href="#saas-studio" className="hover:text-ink">SaaS Studio</a>
            <a href="#sponsors" className="hover:text-ink">Sponsors</a>
          </div>
        </div>
      )}
    </header>
    </>
  );
}
