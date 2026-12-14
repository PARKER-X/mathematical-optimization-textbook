"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  GraduationCap,
  Layers,
} from "lucide-react";
import type { PartGroup } from "@/types/book";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SearchModal } from "@/components/search/SearchModal";
import { loadProgress } from "@/lib/progress";
import { LPFeasibleRegionViz } from "@/components/math-viz/LPFeasibleRegionViz";

interface HomeClientProps {
  parts: PartGroup[];
  firstSlug: string;
}

const TOPICS = [
  "Mathematical Foundations",
  "Linear Programming (LP)",
  "Integer Linear Programming (ILP)",
  "Mixed Integer Linear Programming (MILP)",
  "Nonlinear Programming (NLP)",
  "Convex Optimization",
  "Operations Research",
  "Real-World Optimization Applications",
  "Building Optimization SaaS",
];

const ROADMAP = [
  {
    step: "01",
    title: "Mathematical Foundations",
    path: "Linear Algebra → Calculus → Geometry → Convexity",
  },
  {
    step: "02",
    title: "Linear Programming",
    path: "Formulation → Polytopes → Simplex → Duality → Sensitivity",
  },
  {
    step: "03",
    title: "Integer & Mixed-Integer",
    path: "Binary Logic → LP Relaxation → Branch & Bound → Cutting Planes",
  },
  {
    step: "04",
    title: "Nonlinear Programming",
    path: "Gradients → Hessians → Lagrange Multipliers → KKT → Convex vs Nonconvex",
  },
  {
    step: "05",
    title: "Advanced OR & Solvers",
    path: "Networks → Scheduling → Stochastic/Robust → Python (PuLP, Pyomo, HiGHS, CVXPY)",
  },
  {
    step: "06",
    title: "Case Studies & SaaS",
    path: "10 Industry Models → Optimization Engine → FastAPI → Commercial SaaS",
  },
];

export function HomeClient({ parts, firstSlug }: HomeClientProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [completedSlugs, setCompletedSlugs] = useState<string[]>([]);
  const [lastReadSlug, setLastReadSlug] = useState<string | null>(null);
  const [openParts, setOpenParts] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    parts.forEach((p, idx) => {
      init[p.part] = idx < 3;
    });
    return init;
  });

  useEffect(() => {
    const sync = () => {
      const p = loadProgress();
      setCompletedSlugs(p.completedSlugs);
      setLastReadSlug(p.lastReadSlug);
    };
    sync();
    window.addEventListener("math-opt-progress-change", sync);
    return () => window.removeEventListener("math-opt-progress-change", sync);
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

  const totalChapters = parts.reduce((acc, p) => acc + p.chapters.length, 0);
  const pct =
    totalChapters > 0
      ? Math.round((completedSlugs.length / totalChapters) * 100)
      : 0;

  const continueSlug = lastReadSlug || firstSlug;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader onOpenSearch={() => setSearchOpen(true)} />

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-12 sm:py-16 space-y-16">
        {/* Hero Section */}
        <section className="space-y-6 border-b border-hairline pb-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface px-3 py-1 text-xs font-medium text-muted">
            <GraduationCap className="h-3.5 w-3.5 text-accent" />
            <span>Open-Access Interactive University Textbook</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-ink">
              Mathematical Optimization
            </h1>
            <p className="font-serif text-xl sm:text-2xl text-muted leading-snug max-w-3xl">
              First Principles of Linear, Integer, Mixed-Integer and Nonlinear
              Programming — From Mathematical Foundations to Real-World
              Optimization SaaS.
            </p>
          </div>

          <p className="max-w-3xl text-base leading-relaxed text-ink/85">
            A rigorous, intuition-first course in mathematical decision-making.
            Rather than treating solvers as black boxes, every chapter starts
            with a concrete operational problem, derives the mathematical
            structure by hand, visualizes the geometry, implements the model in
            Python, and shows how to engineer commercial optimization software.
          </p>

          <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
            <span>
              <strong className="text-ink">Editorial Team:</strong>{" "}
              Mathematical Optimization &amp; Operations Research Collective
            </span>
            <span>·</span>
            <span>{parts.length} Parts</span>
            <span>·</span>
            <span>{totalChapters} Chapters</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={`/chapters/${continueSlug}`}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:opacity-90 transition-opacity"
            >
              <BookOpen className="h-4 w-4" />
              <span>
                {lastReadSlug ? "Continue Reading" : "Start Reading"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <a
              href="/mathematical-optimization-textbook.pdf"
              download="Mathematical-Optimization-Textbook.pdf"
              className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-[var(--bg-subtle)] transition-colors"
            >
              <Download className="h-4 w-4 text-accent" />
              <span>Download Complete Book PDF</span>
            </a>
          </div>

          {/* Reading Progress Summary */}
          <div className="max-w-md rounded-lg border border-hairline bg-surface p-3.5">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-muted">
                Your Study Progress
              </span>
              <span className="font-mono font-semibold text-ink">
                {completedSlugs.length} / {totalChapters} chapters ({pct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full bg-accent transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </section>

        {/* Topics & Prerequisites */}
        <section className="grid gap-8 md:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-lg font-bold tracking-tight text-ink">
              Topics Covered
            </h2>
            <div className="flex flex-wrap gap-2">
              {TOPICS.map((topic) => (
                <span
                  key={topic}
                  className="rounded-md border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-bold tracking-tight text-ink">
              Course Prerequisites
            </h2>
            <ul className="space-y-2 text-sm text-muted">
              <li>
                <strong className="text-ink">Algebra &amp; Functions:</strong>{" "}
                Comfort with systems of equations, inequalities, and logarithms
                (reviewed from scratch in Part I).
              </li>
              <li>
                <strong className="text-ink">Calculus &amp; Vectors:</strong>{" "}
                Basic derivatives and dot products; gradients, Hessians, and
                convexity are derived step by step.
              </li>
              <li>
                <strong className="text-ink">Python Basics:</strong> Ability to
                read functions, loops, and dictionaries for Part VI–VIII solver
                implementations.
              </li>
            </ul>
          </div>
        </section>

        {/* Learning Roadmap */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-accent" />
            <h2 className="text-xl font-bold tracking-tight text-ink">
              Learning Roadmap
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ROADMAP.map((item) => (
              <div
                key={item.step}
                className="rounded-lg border border-hairline bg-surface p-4"
              >
                <div className="font-mono text-xs font-semibold text-accent">
                  STAGE {item.step}
                </div>
                <div className="mt-1 font-semibold text-sm text-ink">
                  {item.title}
                </div>
                <div className="mt-1.5 text-xs text-muted leading-relaxed">
                  {item.path}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Featured Mathematical Illustration */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold tracking-tight text-ink">
            Interactive Mathematical Preview
          </h2>
          <p className="text-sm text-muted max-w-2xl">
            Every core concept is paired with interactive geometry. Below,
            adjust resource capacities and profit weights to observe how optimal
            solutions always live at extreme points (vertices) of the feasible
            polytope.
          </p>
          <LPFeasibleRegionViz />
        </section>

        {/* Complete Table of Contents */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-ink">
            Table of Contents
          </h2>
          <div className="divide-y divide-hairline rounded-xl border border-hairline bg-surface">
            {parts.map((part) => {
              const isOpen = !!openParts[part.part];
              return (
                <div key={part.part}>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenParts((prev) => ({
                        ...prev,
                        [part.part]: !prev[part.part],
                      }))
                    }
                    className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-[var(--bg-subtle)]/50 transition-colors"
                  >
                    <div>
                      <div className="text-sm font-bold text-ink">
                        {part.partTitle}
                      </div>
                      <div className="text-xs text-muted mt-0.5">
                        {part.chapters.length} chapters
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-muted" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="divide-y divide-hairline border-t border-hairline bg-paper/40">
                      {part.chapters.map((ch) => {
                        const done = completedSlugs.includes(ch.slug);
                        return (
                          <Link
                            key={ch.slug}
                            href={`/chapters/${ch.slug}`}
                            className="flex items-start justify-between gap-4 px-5 py-3.5 hover:bg-[var(--bg-subtle)]/60 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                {done && (
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                )}
                                <span className="font-semibold text-sm text-ink">
                                  Chapter {ch.chapterNumber}: {ch.title}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-muted line-clamp-2">
                                {ch.description}
                              </p>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted font-mono">
                              <Clock className="h-3 w-3" />
                              {ch.readingTime}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline py-8 text-center text-xs text-muted">
        <div className="mx-auto max-w-5xl px-4">
          Mathematical Optimization — Open Interactive Textbook Platform
        </div>
      </footer>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

