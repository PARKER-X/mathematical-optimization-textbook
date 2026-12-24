"use client";

import React, { useEffect, useState } from "react";
import { PanelLeftOpen, X } from "lucide-react";
import type { PartGroup } from "@/types/book";
import { SiteHeader } from "./SiteHeader";
import { LeftSidebar } from "./LeftSidebar";
import { RightSidebar, type SidebarHeading } from "./RightSidebar";
import { SearchModal } from "@/components/search/SearchModal";
import { useTheme } from "./ThemeProvider";
import { setLastRead } from "@/lib/progress";

interface ReadingShellProps {
  parts: PartGroup[];
  currentSlug: string;
  headings: SidebarHeading[];
  children: React.ReactNode;
}

const LEFT_COLLAPSED_KEY = "math-opt-left-collapsed-v1";

export function ReadingShell({
  parts,
  currentSlug,
  headings,
  children,
}: ReadingShellProps) {
  const { textSize } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    setLastRead(currentSlug);
    try {
      if (window.localStorage.getItem(LEFT_COLLAPSED_KEY) === "true") {
        setLeftCollapsed(true);
      }
    } catch {
      // ignore
    }
  }, [currentSlug]);

  const updateLeftCollapsed = (next: boolean) => {
    setLeftCollapsed(next);
    try {
      window.localStorage.setItem(LEFT_COLLAPSED_KEY, String(next));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      if (max <= 0) {
        setScrollPct(100);
        return;
      }
      setScrollPct(Math.min(100, Math.max(0, (window.scrollY / max) * 100)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const sizeClass =
    textSize === "sm"
      ? "prose-size-sm"
      : textSize === "lg"
        ? "prose-size-lg"
        : "prose-size-md";

  return (
    <div className="min-h-screen flex flex-col text-ink">
      <SiteHeader
        showReadingControls
        onOpenSearch={() => setSearchOpen(true)}
        onOpenLeftDrawer={() => setLeftDrawerOpen(true)}
        onOpenRightDrawer={() => setRightDrawerOpen(true)}
      />

      {/* Chapter Reading Scroll Progress Bar */}
      <div className="no-print sticky top-14 z-30 h-1 w-full bg-[var(--bg-subtle)]">
        <div
          className="h-full bg-[#5eead4] transition-[width] duration-100"
          style={{ width: `${scrollPct}%` }}
        />
      </div>

      <div
        className={`mx-auto flex w-full max-w-[1920px] flex-1 px-4 sm:px-6 lg:pr-3 py-6 print:p-0 ${
          leftCollapsed ? "gap-3" : "gap-5"
        }`}
      >
        {/* Desktop Left Sidebar */}
        {leftCollapsed ? (
          <div className="no-print hidden xl:block shrink-0">
            <button
              type="button"
              onClick={() => updateLeftCollapsed(false)}
              title="Expand chapters sidebar"
              className="brutal-btn sticky top-20 inline-flex items-center gap-1.5 rounded-md bg-surface px-2.5 py-2 font-mono text-xs font-semibold text-ink"
            >
              <PanelLeftOpen className="h-4 w-4" />
              <span className="sr-only">Chapters</span>
            </button>
          </div>
        ) : (
          <aside className="no-print hidden xl:block w-[256px] shrink-0">
            <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-1.5">
              <LeftSidebar
                parts={parts}
                currentSlug={currentSlug}
                onCollapseSidebar={() => updateLeftCollapsed(true)}
              />
            </div>
          </aside>
        )}

        {/* Center Content */}
        <main id="content" tabIndex={-1} className="min-w-0 flex-1 scroll-mt-20 outline-none">
          <article className={`w-full ${sizeClass}`}>
            {children}
          </article>
        </main>

        {/* Desktop Right Sidebar */}
        <aside className="no-print hidden lg:block w-[216px] shrink-0">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pl-1.5 pr-1.5 [scrollbar-width:thin]">
            <RightSidebar headings={headings} slug={currentSlug} />
          </div>
        </aside>
      </div>

      {/* Mobile Left Drawer */}
      {leftDrawerOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex bg-black/50 backdrop-blur-sm xl:hidden"
          onClick={() => setLeftDrawerOpen(false)}
        >
          <div
            className="h-full w-80 max-w-[85vw] overflow-y-auto border-r-[1.5px] border-[var(--border-color)] bg-paper p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="font-serif text-base font-bold text-ink">
                Chapters
              </span>
              <button
                type="button"
                onClick={() => setLeftDrawerOpen(false)}
                className="rounded p-1 text-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <LeftSidebar
              parts={parts}
              currentSlug={currentSlug}
              onNavigate={() => setLeftDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Mobile Right Drawer */}
      {rightDrawerOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setRightDrawerOpen(false)}
        >
          <div
            className="h-full w-72 max-w-[85vw] overflow-y-auto border-l-[1.5px] border-[var(--border-color)] bg-paper p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="font-serif text-base font-bold text-ink">
                On This Page
              </span>
              <button
                type="button"
                onClick={() => setRightDrawerOpen(false)}
                className="rounded p-1 text-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <RightSidebar
              headings={headings}
              slug={currentSlug}
              onNavigate={() => setRightDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
