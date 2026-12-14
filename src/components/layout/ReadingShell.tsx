"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { HeadingItem, PartGroup } from "@/types/book";
import { SiteHeader } from "./SiteHeader";
import { LeftSidebar } from "./LeftSidebar";
import { RightSidebar } from "./RightSidebar";
import { SearchModal } from "@/components/search/SearchModal";
import { useTheme } from "./ThemeProvider";
import { setLastRead } from "@/lib/progress";

interface ReadingShellProps {
  parts: PartGroup[];
  currentSlug: string;
  headings: HeadingItem[];
  children: React.ReactNode;
}

export function ReadingShell({
  parts,
  currentSlug,
  headings,
  children,
}: ReadingShellProps) {
  const { fontSize } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);

  useEffect(() => {
    setLastRead(currentSlug);
  }, [currentSlug]);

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
    fontSize === "sm"
      ? "prose-size-sm"
      : fontSize === "lg"
        ? "prose-size-lg"
        : "prose-size-md";

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <SiteHeader
        showReadingControls
        onOpenSearch={() => setSearchOpen(true)}
        onOpenLeftDrawer={() => setLeftDrawerOpen(true)}
        onOpenRightDrawer={() => setRightDrawerOpen(true)}
      />

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-8 px-4 sm:px-6 py-8">
        {/* Desktop Left Sidebar */}
        <aside className="no-print hidden xl:block w-[270px] shrink-0">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2">
            <LeftSidebar parts={parts} currentSlug={currentSlug} />
          </div>
        </aside>

        {/* Center Content */}
        <main className="min-w-0 flex-1">
          <article className={`mx-auto max-w-[72ch] ${sizeClass}`}>
            {children}
          </article>
        </main>

        {/* Desktop Right Sidebar */}
        <aside className="no-print hidden lg:block w-[230px] shrink-0">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pl-2">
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
            className="h-full w-80 max-w-[85vw] overflow-y-auto border-r border-hairline bg-paper p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-ink">Chapters</span>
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
            className="h-full w-72 max-w-[85vw] overflow-y-auto border-l border-hairline bg-paper p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-ink">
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

