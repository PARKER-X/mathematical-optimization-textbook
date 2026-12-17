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
  const fontSizes: FontSizeOption[] = ["sm", "md", "lg"];

  return (
    <header className="no-print sticky top-0 z-40 h-14 border-b-[1.5px] border-[var(--border-color)] bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      <div className="mx-auto flex h-full max-w-[1400px] items-center justify-between gap-2 px-4 sm:px-6">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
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
            className="font-serif text-base sm:text-lg font-bold tracking-tight text-ink hover:opacity-80 transition-opacity whitespace-nowrap"
          >
            math<span className="text-muted font-normal mx-0.5">/</span>
            optimization
          </Link>
        </div>

        {!showReadingControls && (
          <nav className="hidden lg:flex items-center gap-3.5 text-xs font-medium text-muted">
            <a href="#taxonomy" className="hover:text-ink transition-colors">
              Seven families
            </a>
            <a href="#pipeline" className="hover:text-ink transition-colors">
              Pipeline
            </a>
            <a href="#explorer" className="hover:text-ink transition-colors">
              Geometry
            </a>
            <a href="#curriculum" className="hover:text-ink transition-colors">
              Curriculum
            </a>
            <a href="#explorer-project" className="hover:text-ink transition-colors">
              SaaS Code
            </a>
            <a href="#fastapi-console" className="hover:text-ink transition-colors">
              FastAPI
            </a>
            <a href="#tutorial-course" className="hover:text-ink transition-colors">
              Course
            </a>
            <a href="#live-lab" className="hover:text-ink transition-colors">
              Simulator
            </a>
            <a href="#sponsors" className="hover:text-ink transition-colors">
              Sponsors
            </a>
          </nav>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border-[1.5px] border-[var(--border-color)] bg-surface px-2.5 text-xs font-medium text-muted hover:text-ink transition-colors"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Search</span>
            <kbd className="hidden lg:inline-block rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-ink border border-hairline">
              Ctrl K
            </kbd>
          </button>

          {showReadingControls && (
            <div
              role="group"
              aria-label="Reading text size"
              className="inline-flex h-8 overflow-hidden rounded-md border-[1.5px] border-[var(--border-color)] bg-surface font-mono text-[11px] font-bold"
            >
              {fontSizes.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontSize(sz)}
                  className={`px-2 uppercase transition-colors ${
                    fontSize === sz
                      ? "bg-[#5eead4] text-slate-950"
                      : "text-muted hover:text-ink hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          )}

          <a
            href="/mathematical-optimization-textbook.pdf"
            download="Mathematical-Optimization-Textbook.pdf"
            title="Download Complete Textbook PDF"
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
            className="brutal-btn inline-flex h-8 items-center gap-1.5 rounded-md bg-surface px-2.5 text-xs font-semibold text-ink whitespace-nowrap"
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
    </header>
  );
}
