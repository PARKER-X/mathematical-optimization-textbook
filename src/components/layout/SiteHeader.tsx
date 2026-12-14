"use client";

import React from "react";
import Link from "next/link";
import {
  BookOpen,
  Download,
  Menu,
  Moon,
  Search,
  Sun,
  Type,
  ListTree,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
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
  const { theme, toggleTheme, fontSize, setFontSize } = useTheme();

  const cycleFontSize = () => {
    const order: FontSizeOption[] = ["sm", "md", "lg"];
    const next = order[(order.indexOf(fontSize) + 1) % order.length];
    setFontSize(next);
  };

  return (
    <header className="no-print sticky top-0 z-40 h-14 border-b border-hairline bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/80">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5 min-w-0">
          {showReadingControls && onOpenLeftDrawer && (
            <button
              type="button"
              onClick={onOpenLeftDrawer}
              aria-label="Open chapter navigation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-hairline bg-surface text-ink hover:bg-[var(--bg-subtle)] xl:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}
          <Link
            href="/"
            className="flex items-center gap-2 text-ink hover:opacity-85 transition-opacity truncate"
          >
            <BookOpen className="h-5 w-5 shrink-0 text-accent" />
            <span className="font-semibold tracking-tight text-sm sm:text-base truncate">
              Mathematical Optimization
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-2 rounded-md border border-hairline bg-surface px-2.5 py-1.5 text-xs sm:text-sm text-muted hover:text-ink hover:border-accent/50 transition-colors"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Search textbook...</span>
            <kbd className="hidden md:inline-block rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-muted border border-hairline">
              Ctrl K
            </kbd>
          </button>

          {showReadingControls && (
            <button
              type="button"
              onClick={cycleFontSize}
              title={`Font size: ${fontSize.toUpperCase()}`}
              aria-label="Adjust reading font size"
              className="inline-flex h-9 items-center gap-1 rounded-md border border-hairline bg-surface px-2.5 text-xs font-medium text-muted hover:text-ink transition-colors"
            >
              <Type className="h-3.5 w-3.5" />
              <span className="uppercase">{fontSize}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-hairline bg-surface text-muted hover:text-ink transition-colors"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <a
            href="/mathematical-optimization-textbook.pdf"
            download="Mathematical-Optimization-Textbook.pdf"
            className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-white dark:text-slate-950 hover:opacity-90 transition-opacity"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Book PDF</span>
          </a>

          {showReadingControls && onOpenRightDrawer && (
            <button
              type="button"
              onClick={onOpenRightDrawer}
              aria-label="Open table of contents"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-hairline bg-surface text-ink hover:bg-[var(--bg-subtle)] lg:hidden"
            >
              <ListTree className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

