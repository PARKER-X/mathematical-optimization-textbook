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
  ExternalLink,
  Play,
  Sparkles,
} from "lucide-react";
import type { PartGroup } from "@/types/book";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SearchModal } from "@/components/search/SearchModal";
import { loadProgress } from "@/lib/progress";
import { SPONSORS, UPCOMING_SPONSOR_SLOTS } from "@/data/sponsors";
import { LPFeasibleRegionViz } from "@/components/math-viz/LPFeasibleRegionViz";
import { ProjectExplorer } from "@/components/interactive/ProjectExplorer";
import { SolverGraphSection } from "@/components/interactive/SolverGraphSection";
import { FastApiConsoleSection } from "@/components/interactive/FastApiConsoleSection";
import { DataFlowMatrixSection } from "@/components/interactive/DataFlowMatrixSection";
import { TwelveLessonCourse } from "@/components/interactive/TwelveLessonCourse";
import { LiveLabSimulator } from "@/components/interactive/LiveLabSimulator";

interface HomeClientProps {
  parts: PartGroup[];
  firstSlug: string;
}

const PILLARS = [
  { id: "01", name: "Foundations", color: "#5eead4", slug: "mathematics-of-decision-making", x: 64, y: 80 },
  { id: "02", name: "Linear (LP)", color: "#c4b5fd", slug: "introduction-to-linear-programming", x: 78, y: 30 },
  { id: "03", name: "Integer (ILP)", color: "#fcd34d", slug: "why-integer-variables", x: 82, y: 58 },
  { id: "04", name: "MILP", color: "#86efac", slug: "binary-decision-variables", x: 22, y: 58 },
  { id: "05", name: "Convex NLP", color: "#93c5fd", slug: "convex-nonlinear-programming", x: 50, y: 18 },
  { id: "06", name: "Nonconvex", color: "#f9a8d4", slug: "nonconvex-optimization", x: 36, y: 80 },
  { id: "07", name: "Opt SaaS", color: "#fdba74", slug: "end-to-end-optimization-saas-project", x: 20, y: 28 },
];

const TAXONOMY_ROWS = [
  {
    num: "01",
    name: "Linear (LP)",
    bg: "#5eead4",
    summary: "Continuous decisions, linear objectives, and polytope geometry. Solved to global optimality via Simplex or Interior-Point.",
    meta: "Form: min cᵀx s.t. Ax ≤ b, x ≥ 0",
    links: [
      { label: "ch07-intro-lp", slug: "introduction-to-linear-programming" },
      { label: "ch10-simplex", slug: "simplex-algorithm-first-principles" },
    ],
  },
  {
    num: "02",
    name: "Integer (ILP)",
    bg: "#fcd34d",
    summary: "Pure discrete choices—yes/no selections, routing, and scheduling—where rounding an LP solution breaks feasibility.",
    meta: "Domain: x ∈ ℤⁿ (or {0, 1}ⁿ)",
    links: [
      { label: "ch15-why-integers", slug: "why-integer-variables" },
      { label: "ch19-branch-bound", slug: "branch-and-bound" },
    ],
  },
  {
    num: "03",
    name: "Mixed-Integer",
    bg: "#86efac",
    summary: "Combines binary switches (open a warehouse) with continuous flows (ship units). The workhorse of industrial Operations Research.",
    meta: "Engine: LP Relaxation + Branch & Cut",
    links: [
      { label: "ch16-binary-logic", slug: "binary-decision-variables" },
      { label: "ch21-advanced-milp", slug: "advanced-milp-modeling" },
    ],
  },
  {
    num: "04",
    name: "Convex NLP",
    bg: "#93c5fd",
    summary: "Curved objectives and constraints (portfolio variance, diminishing returns) where every local optimum is a certified global optimum.",
    meta: "Condition: ∇²f(x) ⪰ 0 · Bowl-shaped (convex) so local = global",
    links: [
      { label: "ch06-convexity", slug: "convexity-the-most-important-bridge" },
      { label: "ch26-convex-nlp", slug: "convex-nonlinear-programming" },
    ],
  },
  {
    num: "05",
    name: "Nonconvex NLP",
    bg: "#f9a8d4",
    summary: "Multiple local valleys and saddle points. Gradient methods find local KKT points; spatial Branch & Bound seeks global certificates.",
    meta: "Solvers: IPOPT, SQP, Spatial Branch & Bound",
    links: [
      { label: "ch25-kkt", slug: "constrained-nonlinear-optimization" },
      { label: "ch27-nonconvex", slug: "nonconvex-optimization" },
    ],
  },
  {
    num: "06",
    name: "Stochastic",
    bg: "#c4b5fd",
    summary: "Decisions made before uncertain demand or prices are realized, hedged with two-stage recourse or robust uncertainty sets.",
    meta: "Form: min cᵀx + E[Q(x, ω)] (Here-and-now + Expected Future Recourse)",
    links: [
      { label: "ch32-stochastic", slug: "stochastic-and-robust-optimization" },
      { label: "ch33-decomposition", slug: "decomposition-and-large-scale-optimization" },
    ],
  },
  {
    num: "07",
    name: "Opt SaaS",
    bg: "#fdba74",
    summary: "Turning mathematical models into multi-tenant commercial software with FastAPI, Redis worker queues, and scenario dashboards.",
    meta: "Stack: FastAPI + HiGHS/Pyomo + Postgres",
    links: [
      { label: "ch44-end-to-end-saas", slug: "end-to-end-optimization-saas-project" },
    ],
  },
];

const NOTATION_GLOSSARY = [
  { sym: "x in R^n, Z^n, {0,1}", name: "Decision Variables", desc: "Unknown quantities chosen by the solver: continuous (R), whole integers (Z), or yes/no switches ({0,1})." },
  { sym: "c^T x", name: "Linear Objective", desc: "Weighted sum c_1 x_1 + c_2 x_2 + ... measuring total profit (max) or cost (min)." },
  { sym: "Ax <= b", name: "Linear Constraints", desc: "Resource limits, demand balances, or capacity rules; s_i = b_i - a_i^T x is leftover slack." },
  { sym: "y* (duals)", name: "Shadow Prices", desc: "Extra profit gained per +1 unit of constraint resource b_i; equals 0 whenever s_i > 0." },
  { sym: "nabla f(x), KKT", name: "Gradient & Optimality Rules", desc: "Partial-derivative uphill slope; KKT conditions test optimality when curved constraints meet." },
  { sym: "H >= 0 (PSD), E[.]", name: "Convexity & Expectation", desc: "PSD Hessian curves upward in every direction (local = global); E[.] averages across random scenarios." },
];

const PIPELINE_STAGES = [
  {
    stage: "STAGE 01",
    title: "Real Problem",
    desc: "Identify decisions, trade-offs & bottlenecks",
    pills: [
      { label: "01 Foundations", color: "#5eead4" },
      { label: "07 Case Studies", color: "#fdba74" },
    ],
    detail: "Start with an operational bottleneck—never a bare formula. Separate controllable decisions from fixed parameters.",
    chapters: [
      { label: "Ch. 1: Decisions", slug: "mathematics-of-decision-making" },
      { label: "Ch. 39: Production", slug: "project-production-and-manufacturing" },
    ],
  },
  {
    stage: "STAGE 02",
    title: "Math Model",
    desc: "Variables, objective & linear/nonlinear constraints",
    pills: [
      { label: "02 LP", color: "#c4b5fd" },
      { label: "03 MILP", color: "#86efac" },
      { label: "04 NLP", color: "#93c5fd" },
    ],
    detail: "Translate business rules into tight equations. Check units, convexity, and Big-M bounds before touching code.",
    chapters: [
      { label: "Ch. 7: Intro to LP", slug: "introduction-to-linear-programming" },
      { label: "Ch. 16: Binary Vars", slug: "binary-decision-variables" },
      { label: "Ch. 29: Model Selection", slug: "choosing-the-right-optimization-model" },
    ],
  },
  {
    stage: "STAGE 03",
    title: "Relaxation",
    desc: "Drop integrality or linearize to bound optimum",
    pills: [
      { label: "03 LP Relax", color: "#fcd34d" },
      { label: "05 Cuts", color: "#f9a8d4" },
    ],
    detail: "LP relaxations and valid inequalities (cutting planes) compute provable dual bounds without enumerating combinations.",
    chapters: [
      { label: "Ch. 18: LP Relaxation", slug: "lp-relaxation" },
      { label: "Ch. 20: Cutting Planes", slug: "cutting-plane-methods" },
    ],
  },
  {
    stage: "STAGE 04",
    title: "Solver Engine",
    desc: "Simplex, Branch & Cut, Interior-Point, SQP",
    pills: [
      { label: "06 HiGHS / SCIP", color: "#5eead4" },
      { label: "06 IPOPT / CVXPY", color: "#93c5fd" },
    ],
    detail: "Presolve, basis pivots, tree search, or Newton-KKT steps execute inside isolated Python/C++ solver kernels.",
    chapters: [
      { label: "Ch. 10: Simplex", slug: "simplex-algorithm-first-principles" },
      { label: "Ch. 19: Branch & Bound", slug: "branch-and-bound" },
      { label: "Ch. 34: Python Ecosystem", slug: "the-python-optimization-ecosystem" },
    ],
  },
  {
    stage: "STAGE 05",
    title: "Duals & Debug",
    desc: "Shadow prices, sensitivity & IIS diagnosis",
    pills: [
      { label: "02 Duality", color: "#c4b5fd" },
      { label: "06 Debugging", color: "#fdba74" },
    ],
    detail: "Extract shadow prices to value scarce resources, or compute an Irreducible Infeasible Subsystem (IIS) when rules clash.",
    chapters: [
      { label: "Ch. 12: Duality", slug: "duality-theory" },
      { label: "Ch. 13: Sensitivity", slug: "sensitivity-and-post-optimality-analysis" },
      { label: "Ch. 38: Solver Debug", slug: "solver-engineering-and-debugging" },
    ],
  },
  {
    stage: "STAGE 06",
    title: "Opt SaaS",
    desc: "Async queues, APIs & scenario comparison UI",
    pills: [
      { label: "08 FastAPI", color: "#86efac" },
      { label: "08 Workers", color: "#fcd34d" },
    ],
    detail: "Wrap the reusable optimization engine in FastAPI, Redis queues, versioned Postgres datasets, and executive what-if dashboards.",
    chapters: [
      { label: "Ch. 40: Facility & VRP", slug: "project-warehouse-location-and-vrp" },
      { label: "Ch. 41: Inventory SaaS", slug: "project-inventory-and-workforce" },
      { label: "Ch. 44: End-to-End SaaS", slug: "end-to-end-optimization-saas-project" },
    ],
  },
];

export function HomeClient({ parts, firstSlug }: HomeClientProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [completedSlugs, setCompletedSlugs] = useState<string[]>([]);
  const [lastReadSlug, setLastReadSlug] = useState<string | null>(null);
  const [activePillar, setActivePillar] = useState("01");
  const [activeTaxRow, setActiveTaxRow] = useState(0);
  const [activeStage, setActiveStage] = useState(0);
  const [openParts, setOpenParts] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    parts.forEach((p, idx) => {
      init[p.part] = idx < 2;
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
  const selectedPillar =
    PILLARS.find((p) => p.id === activePillar) || PILLARS[0];
  const selectedStageObj = PIPELINE_STAGES[activeStage];

  return (
    <div className="min-h-screen text-ink">
      <SiteHeader onOpenSearch={() => setSearchOpen(true)} />

      <main className="mx-auto max-w-[1400px] px-4 sm:px-6 py-8 sm:py-10 space-y-14">
        {/* HERO SECTION (Field Guide Style) */}
        <section className="grid gap-8 lg:grid-cols-[1.05fr_1fr] items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-muted">
              <span className="inline-block h-2 w-2 bg-ink" />
              <span>A First-Principles Course · {totalChapters} Chapters</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.08] text-ink">
              Mathematical{" "}
              <span className="italic wavy-underline">Optimization</span>
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-muted max-w-xl">
              First Principles of Linear, Integer, Mixed-Integer and Nonlinear
              Programming—from real-world operational trade-offs and Gilbert
              Strang–style derivations to Python solvers and commercial{" "}
              <strong className="text-ink font-semibold">
                Optimization SaaS
              </strong>
              .
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={`/chapters/${continueSlug}`}
                className="brutal-btn inline-flex items-center gap-2 rounded-lg bg-[#5eead4] px-5 py-2.5 text-sm font-bold text-slate-950"
              >
                <BookOpen className="h-4 w-4" />
                <span>
                  {lastReadSlug ? "Continue reading" : "Start reading Ch. 1"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <a
                href="/mathematical-optimization-textbook.pdf"
                download="Mathematical-Optimization-Textbook.pdf"
                className="brutal-btn inline-flex items-center gap-2 rounded-lg bg-surface px-5 py-2.5 text-sm font-bold text-ink"
              >
                <Download className="h-4 w-4" />
                <span>Download Book PDF</span>
              </a>
            </div>

            <div className="max-w-sm pt-1">
              <div className="flex items-center justify-between font-mono text-[11px] text-muted mb-1">
                <span>STUDY PROGRESS</span>
                <span className="text-ink font-semibold">
                  {completedSlugs.length}/{totalChapters} ({pct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full border border-[var(--border-color)] bg-surface">
                <div
                  className="h-full bg-[#5eead4] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px]">
              <span className="rounded border border-[var(--border-color)] bg-surface px-2 py-0.5 text-muted">
                SPONSORED BY
              </span>
              <a
                href="https://www.gaganlabs.co.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded border border-[var(--border-color)] bg-[#5eead4] px-2.5 py-0.5 font-bold text-slate-950 hover:opacity-90 transition-opacity"
              >
                <span>Gagan Labs</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="#sponsors"
                className="text-muted underline underline-offset-4 hover:text-ink transition-colors"
              >
                More sponsors joining soon →
              </a>
            </div>
          </div>

          {/* FIG. 1 Interactive Hub-and-Spoke Diagram */}
          <div className="brutal-card p-5">
            <div className="relative h-[290px] w-full select-none">
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full"
              >
                {PILLARS.map((p) => (
                  <line
                    key={p.id}
                    x1={50}
                    y1={48}
                    x2={p.x}
                    y2={p.y}
                    stroke={p.id === activePillar ? p.color : "currentColor"}
                    strokeOpacity={p.id === activePillar ? 0.95 : 0.22}
                    strokeWidth={p.id === activePillar ? 0.9 : 0.45}
                    strokeDasharray="1.8 1.5"
                  />
                ))}
              </svg>

              {/* Center Hub */}
              <div
                style={{ left: "50%", top: "48%" }}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border-[1.5px] border-[var(--border-color)] bg-[#141413] px-4 py-2.5 text-center font-mono text-xs font-bold tracking-wider text-white shadow-sm"
              >
                OPTIMIZE
              </div>

              {/* Surrounding Nodes */}
              {PILLARS.map((p) => {
                const isActive = p.id === activePillar;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActivePillar(p.id)}
                    style={{
                      left: `${p.x}%`,
                      top: `${p.y}%`,
                      backgroundColor: isActive ? p.color : "var(--bg-surface)",
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border-[1.5px] border-[var(--border-color)] px-2.5 py-1.5 text-center transition-transform ${
                      isActive
                        ? "scale-105 text-slate-950 shadow-[2px_2px_0px_#141413]"
                        : "text-ink hover:scale-105"
                    }`}
                  >
                    <div className="font-serif text-sm font-bold leading-none">
                      {p.id}
                    </div>
                    <div className="mt-0.5 text-[10px] font-medium whitespace-nowrap">
                      {p.name}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-hairline pt-3 font-mono text-[11px] text-muted">
              <span>FIG. 1 — Seven pillars of modern optimization</span>
              <Link
                href={`/chapters/${selectedPillar.slug}`}
                style={{ backgroundColor: selectedPillar.color }}
                className="rounded border border-[var(--border-color)] px-2 py-0.5 font-semibold text-slate-950 hover:opacity-90"
              >
                {selectedPillar.id} {selectedPillar.name} →
              </Link>
            </div>
          </div>
        </section>

        {/* BEGINNER TRACKS & NOTATION CHEAT SHEET */}
        <section className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <Link
              href="/chapters/mathematics-of-decision-making"
              className="brutal-card p-4 hover:bg-[#5eead4]/15 transition-colors space-y-1.5"
            >
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-teal-800 dark:text-[#5eead4]">
                Track A · Complete Beginner
              </div>
              <div className="font-serif text-lg font-bold text-ink">
                Learn OR from Zero (Ch. 1–28) →
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Start with a two-product factory story, then derive LP Simplex, Duality, MILP Branch-and-Bound, and KKT conditions step by step.
              </p>
            </Link>

            <Link
              href="/chapters/project-production-and-manufacturing"
              className="brutal-card p-4 hover:bg-[#fcd34d]/15 transition-colors space-y-1.5"
            >
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Track B · Industry Practitioner
              </div>
              <div className="font-serif text-lg font-bold text-ink">
                Python Solvers &amp; Case Studies →
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Debug infeasible models with HiGHS, PuLP, and CVXPY across manufacturing, facility location, inventory, routing, and portfolios.
              </p>
            </Link>

            <Link
              href="/chapters/end-to-end-optimization-saas-project"
              className="brutal-card p-4 hover:bg-[#93c5fd]/15 transition-colors space-y-1.5"
            >
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                Track C · SaaS Builder
              </div>
              <div className="font-serif text-lg font-bold text-ink">
                Build &amp; Ship opt_saas/ (Ch. 44) →
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Follow the 12-lesson interactive engineering course: Pydantic schemas, FastAPI 202 async queues, PostgreSQL schemas, and pytest verification.
              </p>
            </Link>
          </div>

          <details className="brutal-card px-4 py-3 text-xs">
            <summary className="cursor-pointer font-mono font-bold text-ink select-none">
              + First-Principles Math Notation Cheat Sheet (Click to expand before starting Ch. 1)
            </summary>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 pt-2 border-t border-hairline">
              {NOTATION_GLOSSARY.map((item) => (
                <div key={item.sym} className="rounded border border-hairline bg-paper/60 p-2.5">
                  <div className="font-mono text-xs font-bold text-ink">
                    {item.sym} <span className="font-sans font-semibold text-muted">— {item.name}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">{item.desc}</p>
                </div>
              ))}
            </div>
          </details>
        </section>

        {/* SECTION 01 / TAXONOMY */}
        <section id="taxonomy" className="space-y-5 scroll-mt-20">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
              01 / TAXONOMY
            </div>
            <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
              Not one algorithm. Seven families.
            </h2>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-muted">
              Choosing the right mathematical formulation matters more than
              tuning solver flags. Hover or click any row to inspect its
              structure and jump straight to the chapters.
            </p>
          </div>

          <div className="border-t-[1.5px] border-[var(--border-color)] divide-y divide-[var(--border-color)]">
            {TAXONOMY_ROWS.map((row, idx) => {
              const active = idx === activeTaxRow;
              return (
                <div
                  key={row.num}
                  onMouseEnter={() => setActiveTaxRow(idx)}
                  onClick={() => setActiveTaxRow(idx)}
                  style={{
                    backgroundColor: active ? row.bg : "transparent",
                  }}
                  className={`grid gap-4 px-4 py-4 transition-colors cursor-pointer md:grid-cols-[80px_190px_1fr] items-center ${
                    active ? "text-slate-950" : "text-ink"
                  }`}
                >
                  <div className="font-serif text-2xl sm:text-3xl font-extrabold">
                    {row.num}
                  </div>
                  <div className="font-serif text-xl font-bold">{row.name}</div>
                  <div className="space-y-2">
                    <p className="text-sm leading-snug">{row.summary}</p>
                    {active && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5 font-mono text-[11px]">
                        <span className="rounded border border-slate-950/30 bg-white/60 px-2 py-0.5">
                          {row.meta}
                        </span>
                        {row.links.map((l) => (
                          <Link
                            key={l.slug}
                            href={`/chapters/${l.slug}`}
                            className="rounded border border-slate-950 bg-white/90 px-2 py-0.5 font-semibold hover:bg-white"
                          >
                            {l.label} →
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 02 / THE BIG PICTURE (6-Stage Spine) */}
        <section id="pipeline" className="space-y-5 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
                02 / THE BIG PICTURE
              </div>
              <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
                The 6-stage optimization pipeline
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-muted">
                Every chapter and SaaS project follows this six-stage spine.
                Click any stage to see how theory connects to production solvers.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setActiveStage((s) => (s + 1) % PIPELINE_STAGES.length)
              }
              className="brutal-btn inline-flex items-center gap-1.5 rounded-lg bg-surface px-3.5 py-2 font-mono text-xs font-semibold text-ink"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Step stage</span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {PIPELINE_STAGES.map((st, idx) => {
              const isSelected = idx === activeStage;
              return (
                <button
                  key={st.stage}
                  type="button"
                  onClick={() => setActiveStage(idx)}
                  className={`brutal-card p-3.5 text-left transition-all flex flex-col justify-between min-h-[175px] ${
                    isSelected
                      ? "!bg-[#141413] !text-white ring-2 ring-[#fcd34d]"
                      : "hover:-translate-y-0.5"
                  }`}
                >
                  <div>
                    <div
                      className={`font-mono text-[10px] uppercase tracking-wider ${
                        isSelected ? "text-zinc-400" : "text-muted"
                      }`}
                    >
                      {st.stage}
                    </div>
                    <div className="mt-1 font-serif text-base font-bold leading-tight">
                      {st.title}
                    </div>
                    <p
                      className={`mt-1.5 text-xs leading-snug ${
                        isSelected ? "text-zinc-300" : "text-muted"
                      }`}
                    >
                      {st.desc}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {st.pills.map((pill) => (
                      <span
                        key={pill.label}
                        style={{ backgroundColor: pill.color }}
                        className="rounded border border-slate-950 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-950"
                      >
                        {pill.label}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="brutal-card flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                {selectedStageObj.stage} — {selectedStageObj.title}
              </div>
              <div className="mt-0.5 text-sm font-medium text-ink">
                {selectedStageObj.detail}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
              <span className="text-muted mr-1">Covered in:</span>
              {selectedStageObj.chapters.map((c) => (
                <Link
                  key={c.slug}
                  href={`/chapters/${c.slug}`}
                  className="rounded border border-[var(--border-color)] bg-[#5eead4] px-2 py-0.5 font-semibold text-slate-950 hover:opacity-85 transition-opacity"
                >
                  {c.label} →
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 03 / INTERACTIVE LP GEOMETRY */}
        <section id="explorer" className="space-y-4 scroll-mt-20">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
              03 / INTERACTIVE GEOMETRY
            </div>
            <h2 className="mt-1 font-serif text-3xl font-extrabold tracking-tight text-ink">
              See the polytope move in real time
            </h2>
            <p className="mt-1 text-sm text-muted max-w-2xl">
              Drag resource bounds and profit weights below to watch the
              feasible region, binding constraints, and optimal extreme point
              update live before touching Python code.
            </p>
          </div>
          <LPFeasibleRegionViz />
        </section>

        {/* SECTION 04 / COMPLETE CURRICULUM */}
        <section id="curriculum" className="space-y-5 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
                04 / COMPLETE CURRICULUM
              </div>
              <h2 className="mt-1 font-serif text-3xl font-extrabold tracking-tight text-ink">
                Table of Contents ({totalChapters} Chapters)
              </h2>
            </div>
            <div className="flex gap-2 font-mono text-xs">
              <button
                type="button"
                onClick={() => {
                  const allOpen: Record<string, boolean> = {};
                  parts.forEach((p) => (allOpen[p.part] = true));
                  setOpenParts(allOpen);
                }}
                className="brutal-btn rounded-md bg-surface px-3 py-1.5 font-semibold text-ink"
              >
                Expand all
              </button>
              <button
                type="button"
                onClick={() => setOpenParts({})}
                className="brutal-btn rounded-md bg-surface px-3 py-1.5 font-semibold text-ink"
              >
                Collapse all
              </button>
            </div>
          </div>

          <div className="brutal-card overflow-hidden divide-y divide-[var(--border-color)]">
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
                      <div className="font-serif text-base font-bold text-ink">
                        {part.partTitle}
                      </div>
                      <div className="font-mono text-xs text-muted mt-0.5">
                        {part.chapters.length} {part.chapters.length === 1 ? "chapter" : "chapters"}
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-ink" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-ink" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="divide-y divide-hairline border-t border-[var(--border-color)] bg-paper/50">
                      {part.chapters.map((ch) => {
                        const done = completedSlugs.includes(ch.slug);
                        return (
                          <Link
                            key={ch.slug}
                            href={`/chapters/${ch.slug}`}
                            className="flex items-start justify-between gap-4 px-5 py-3.5 hover:bg-[var(--bg-subtle)]/70 transition-colors"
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

        {/* PART VIII ENGINEERING STUDIO */}
        <div className="border-t-[1.5px] border-[var(--border-color)] pt-10 space-y-12">
          <div className="brutal-card bg-[#fdba74]/20 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
                PART VIII PREVIEW · OPTIMIZATION SAAS ENGINEERING STUDIO
              </div>
              <div className="font-serif text-xl font-bold text-ink mt-0.5">
                Ready to turn optimization math into production software?
              </div>
            </div>
            <Link
              href="/chapters/end-to-end-optimization-saas-project"
              className="brutal-btn rounded-md bg-[#5eead4] px-3.5 py-2 font-mono text-xs font-bold text-slate-950"
            >
              Read Full Ch. 44 Guide →
            </Link>
          </div>

          <ProjectExplorer />
          <SolverGraphSection />
          <FastApiConsoleSection />
          <DataFlowMatrixSection />
          <TwelveLessonCourse />
          <LiveLabSimulator />
        </div>

        {/* SECTION 05 / SPONSORS & PARTNERS */}
        <section id="sponsors" className="space-y-5 scroll-mt-20 border-t-[1.5px] border-[var(--border-color)] pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
                05 / SPONSORS &amp; SUPPORTING PARTNERS
              </div>
              <h2 className="mt-1 font-serif text-3xl font-extrabold tracking-tight text-ink">
                Open Textbook Sponsors
              </h2>
              <p className="mt-1.5 text-sm text-muted max-w-2xl">
                Kept free, interactive, and downloadable without login thanks to industry partners applying mathematical optimization in production. Many more sponsors are on the way.
              </p>
            </div>
            <a
              href="https://github.com/PARKER-X/mathematical-optimization-textbook"
              target="_blank"
              rel="noopener noreferrer"
              className="brutal-btn inline-flex items-center gap-1.5 rounded-md bg-surface px-3.5 py-2 font-mono text-xs font-semibold text-ink"
            >
              <Sparkles className="h-3.5 w-3.5 text-teal-700 dark:text-[#5eead4]" />
              <span>Sponsor / Partner on GitHub</span>
            </a>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SPONSORS.map((sponsor) => (
              <a
                key={sponsor.id}
                href={sponsor.url}
                target="_blank"
                rel="noopener noreferrer"
                className="brutal-card group flex flex-col justify-between p-5 bg-surface hover:bg-[var(--bg-subtle)]/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-950"
                      style={{ backgroundColor: sponsor.badgeColor }}
                    >
                      {sponsor.tier}
                    </span>
                    <ExternalLink className="h-4 w-4 text-muted group-hover:text-ink transition-colors" />
                  </div>
                  <div>
                    <h3 className="font-serif text-xl font-extrabold text-ink group-hover:underline underline-offset-4">
                      {sponsor.name}
                    </h3>
                    <div className="font-mono text-[11px] font-semibold text-teal-800 dark:text-[#5eead4] mt-0.5">
                      {sponsor.tagline}
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-muted">
                    {sponsor.description}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-hairline flex flex-wrap gap-1.5">
                  {sponsor.focusAreas.map((area) => (
                    <span
                      key={area}
                      className="rounded border border-[var(--border-color)] bg-paper px-2 py-0.5 font-mono text-[10px] text-ink"
                    >
                      {area}
                    </span>
                  ))}
                </div>
              </a>
            ))}

            {UPCOMING_SPONSOR_SLOTS.map((slot) => (
              <div
                key={slot.slot}
                className="flex flex-col justify-between rounded-xl border-[1.5px] border-dashed border-[var(--border-color)] bg-paper/50 p-5"
              >
                <div className="space-y-2">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
                    {slot.slot}
                  </div>
                  <h3 className="font-serif text-lg font-bold text-ink">
                    {slot.label}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted">
                    {slot.note}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-hairline font-mono text-[11px] text-muted">
                  Status: <span className="font-semibold text-ink">More sponsors on the way</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t-[1.5px] border-[var(--border-color)] py-8 text-center font-mono text-xs text-muted">
        <div className="mx-auto max-w-6xl px-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span>Mathematical Optimization — First Principles Interactive Textbook</span>
          <span>·</span>
          <span>
            Sponsored by{" "}
            <a
              href="https://www.gaganlabs.co.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-teal-800 dark:text-[#5eead4] underline underline-offset-4"
            >
              Gagan Labs
            </a>
          </span>
        </div>
      </footer>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
