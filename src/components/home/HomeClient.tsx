"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Compass,
  Download,
  ExternalLink,
  Layers,
  Mail,
  Play,
  Rocket,
  Sliders,
  Truck,
} from "lucide-react";
import type { PartGroup } from "@/types/book";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SearchModal } from "@/components/search/SearchModal";
import { partNumber, refText } from "@/lib/numbering.mjs";
import { loadProgress } from "@/lib/progress";
import bookPdf from "@/data/book-pdf.json";
import { SPONSORS, UPCOMING_SPONSOR_SLOTS } from "@/data/sponsors";
import {
  DataFlowMatrixSection,
  FastApiConsoleSection,
  FollowJobViz,
  LPFeasibleRegionViz,
  LiveLabSimulator,
  ProjectExplorer,
  RushViz,
  SolverGraphSection,
  TwelveLessonCourse,
} from "@/components/widgets";

interface HomeClientProps {
  parts: PartGroup[];
  firstSlug: string;
}

const ch = (to: string) => refText(to, "short");
const FIRST_APPLIED_PART = partNumber("python-solvers");

const PILLARS = [
  {
    id: "01",
    name: "Foundations",
    color: "#5eead4",
    slug: "mathematics-of-decision-making",
    x: 64,
    y: 80,
    plainDesc: "Turn real operational trade-offs into clean decision variables, goals, and limits.",
  },
  {
    id: "02",
    name: "Linear (LP)",
    color: "#c4b5fd",
    slug: "introduction-to-linear-programming",
    x: 76,
    y: 30,
    plainDesc: "Allocate hours, freight, and capital across proportional limits — and price bottlenecks with duals.",
  },
  {
    id: "03",
    name: "Integer (ILP)",
    color: "#fcd34d",
    slug: "why-integer-variables",
    x: 78,
    y: 58,
    plainDesc: "Handle indivisible machines, batches, and shifts using Branch & Bound.",
  },
  {
    id: "04",
    name: "MILP",
    color: "#86efac",
    slug: "binary-decision-variables",
    x: 24,
    y: 58,
    plainDesc: "Mix binary open/close switches with continuous flows for logistics and scheduling.",
  },
  {
    id: "05",
    name: "Convex NLP",
    color: "#93c5fd",
    slug: "convex-nonlinear-programming",
    x: 50,
    y: 18,
    plainDesc: "Capture diminishing returns and portfolio risk curves with guaranteed global optima.",
  },
  {
    id: "06",
    name: "Nonconvex",
    color: "#f9a8d4",
    slug: "nonconvex-optimization",
    x: 36,
    y: 80,
    plainDesc: "Navigate multi-valley physics and pricing curves via KKT checks and global relaxations.",
  },
  {
    id: "07",
    name: "Opt SaaS",
    color: "#fdba74",
    slug: "end-to-end-optimization-saas-project",
    x: 24,
    y: 28,
    plainDesc: "Package solvers in FastAPI, background queues, Postgres snapshots, and scenario UIs.",
  },
];

const TAXONOMY_ROWS = [
  {
    num: "01",
    name: "Linear (LP)",
    bg: "#5eead4",
    pain: "Factory overtime & continuous blending",
    summary: "Continuous decisions, proportional profits/costs, and polytope corners. Solved reliably to global optimality via Simplex or Interior-Point.",
    meta: "Form: min cᵀx s.t. Ax ≤ b, x ≥ 0",
    links: [
      { label: `${ch("LP-01")}: Intro to LP`, slug: "introduction-to-linear-programming" },
      { label: `${ch("LP-05")}: Simplex`, slug: "simplex-algorithm-first-principles" },
    ],
  },
  {
    num: "02",
    name: "Integer (ILP)",
    bg: "#fcd34d",
    pain: "Whole units, staffing shifts & capital picks",
    summary: "Pure discrete choices where naive LP rounding breaks feasibility or leaves profit behind.",
    meta: "Domain: x ∈ ℤⁿ (or {0, 1}ⁿ)",
    links: [
      { label: `${ch("IP-01")}: Why Integers`, slug: "why-integer-variables" },
      { label: `${ch("IP-06")}: Branch & Bound`, slug: "branch-and-bound" },
    ],
  },
  {
    num: "03",
    name: "Mixed-Integer",
    bg: "#86efac",
    pain: "Warehouse leases + freight lanes & vehicle routes",
    summary: "Combines binary switches (open a depot, start a machine) with continuous product flows. The workhorse of industrial Operations Research.",
    meta: "Engine: LP Relaxation + Branch & Cut",
    links: [
      { label: `${ch("IP-02")}: Binary Logic`, slug: "binary-decision-variables" },
      { label: `${ch("IP-08")}: Advanced MILP`, slug: "advanced-milp-modeling" },
      { label: `${ch("NET-01")}: Network & Hungarian`, slug: "network-optimization" },
      { label: `${ch("APP-04")}: Scheduling & CPM`, slug: "scheduling-and-production-optimization" },
    ],
  },
  {
    num: "04",
    name: "Convex NLP",
    bg: "#93c5fd",
    pain: "Markowitz portfolio risk & ad saturation curves",
    summary: "Curved objectives and constraints where bowl convexity guarantees any stationary point is globally optimal.",
    meta: "Curvature: ∇²f(x) ⪰ 0 · Single global valley",
    links: [
      { label: `${ch("FND-06")}: Convexity`, slug: "convexity-the-most-important-bridge" },
      { label: `${ch("NLP-07")}: Convex NLP`, slug: "convex-nonlinear-programming" },
    ],
  },
  {
    num: "05",
    name: "Nonconvex NLP",
    bg: "#f9a8d4",
    pain: "Power grids, pricing elasticity & pooling",
    summary: "Multiple local valleys and saddle points. Gradient and SQP methods certify KKT points; spatial Branch & Bound seeks global bounds.",
    meta: "Solvers: IPOPT, SQP, Spatial Branch & Bound",
    links: [
      { label: `${ch("NLP-05")}: KKT Rules`, slug: "constrained-nonlinear-optimization" },
      { label: `${ch("NLP-11")}: Nonconvex NLP`, slug: "nonconvex-optimization" },
    ],
  },
  {
    num: "06",
    name: "Stochastic",
    bg: "#c4b5fd",
    pain: "Uncertain demand surges & supplier disruption",
    summary: "Decisions made before random demand or prices realize, hedged with two-stage recourse or robust worst-case protection.",
    meta: "Form: min cᵀx + E[Q(x, ω)] (Here-and-now + Expected Recourse)",
    links: [
      { label: `${ch("APP-01")}: Inventory Optimization`, slug: "inventory-optimization" },
      { label: `${ch("UNC-02")}: Stochastic & Robust`, slug: "stochastic-and-robust-optimization" },
      { label: `${ch("BIG-01")}: Decomposition`, slug: "decomposition-and-large-scale-optimization" },
      { label: `${ch("STO-01")}: Markov Chains & MDPs`, slug: "markov-chains-queuing-and-mdps" },
      { label: `${ch("STO-03")}: Queues`, slug: "queues-you-can-solve-exactly" },
    ],
  },
  {
    num: "07",
    name: "Steps, Rivals & Heuristics",
    bg: "#a5f3fc",
    pain: "Replacement dates, pricing rivals & huge routing plans",
    summary: "Decisions made one after the other, decisions against somebody who decides too, several goals at once, and good plans when a proof takes too long.",
    meta: "Bellman: V(s) = max [ r(s, a) + V(next s) ]",
    links: [
      { label: `${ch("DYN-01")}: Dynamic Programming`, slug: "dynamic-programming-and-bellman-optimality" },
      { label: `${ch("GAM-04")}: Games & Goals`, slug: "game-theory-goal-and-multi-objective-optimization" },
      { label: `${ch("BIG-06")}: Heuristics`, slug: "metaheuristics-and-routing-heuristics" },
    ],
  },
  {
    num: "08",
    name: "Opt SaaS",
    bg: "#fdba74",
    pain: "Fragile spreadsheets & multi-team ERP planning",
    summary: "Wrap mathematical kernels in Pydantic contracts, job tables, Postgres audit trails, and what-if scenario dashboards.",
    meta: "Stack: FastAPI + HiGHS / PuLP / CVXPY + Postgres",
    links: [
      { label: `${ch("PROD-03")}: Service Architecture`, slug: "end-to-end-optimization-saas-project" },
      { label: `${ch("PROD-05")}: Customers & Bills`, slug: "production-saas-billing-workers-and-iis-ux" },
      { label: `${ch("PROD-09")}: Build a Micro-SaaS`, slug: "four-shippable-or-micro-saas-blueprints" },
      { label: `${ch("PROD-14")}: End-to-End SaaS Project`, slug: "optimization-saas-from-math-to-production" },
    ],
  },
];

const NOTATION_GLOSSARY = [
  { sym: "x ∈ ℝⁿ, ℤⁿ, {0,1}", name: "Decision Variables", id: "START-02", slug: "mathematics-of-decision-making", desc: "Unknown quantities chosen by the solver: continuous amounts (ℝ), whole units (ℤ), or yes/no switches ({0,1})." },
  { sym: "cᵀx", name: "Linear Objective", id: "LP-01", slug: "introduction-to-linear-programming", desc: "Weighted sum c₁x₁ + c₂x₂ + ... measuring weekly profit (maximize) or total cost (minimize)." },
  { sym: "Ax ≤ b", name: "Resource Constraints", id: "FND-04", slug: "geometry-of-optimization", desc: "Machine hours, budget caps, or warehouse limits; sᵢ = bᵢ − aᵢᵀx measures idle leftover slack." },
  { sym: "y* (duals)", name: "Shadow Prices", id: "LP-08", slug: "duality-theory", desc: "Extra profit gained per +1 unit of bottleneck resource bᵢ; automatically $0 whenever slack sᵢ > 0." },
  { sym: "∇f(x), KKT", name: "Slope & Balance Rules", id: "NLP-05", slug: "constrained-nonlinear-optimization", desc: "Gradient slope vector of a curved function; KKT checks when curved slopes balance constraint boundaries." },
  { sym: "∇²f(x) ⪰ 0, E[·]", name: "Bowl Shape & Scenarios", id: "FND-06", slug: "convexity-the-most-important-bridge", desc: "Positive semidefinite Hessian curves upward in all directions (local = global); E[·] averages across random scenarios." },
];

const PIPELINE_STAGES = [
  {
    stage: "STAGE 01",
    title: "Real Problem",
    desc: "Identify decisions, trade-offs & bottlenecks",
    pills: [
      { label: `${refText("part:foundations")}: Foundations`, color: "#5eead4", slug: "history-of-operations-research" },
      { label: `${refText("part:case-studies")}: Case Studies`, color: "#fdba74", slug: "project-production-and-manufacturing" },
    ],
    detail: "Start with an operational bottleneck—never a bare formula. Separate controllable decisions from fixed parameters.",
    chapters: [
      { label: `${ch("START-02")}: Decisions`, slug: "mathematics-of-decision-making" },
      { label: `${ch("CASE-01")}: Production`, slug: "project-production-and-manufacturing" },
    ],
  },
  {
    stage: "STAGE 02",
    title: "Math Model",
    desc: "Variables, objective & tight constraints",
    pills: [
      { label: `${refText("part:linear-programming")}: LP`, color: "#c4b5fd", slug: "introduction-to-linear-programming" },
      { label: `${refText("part:integer-programming")}: MILP`, color: "#86efac", slug: "binary-decision-variables" },
      { label: `${refText("part:nonlinear-programming")}: NLP`, color: "#93c5fd", slug: "why-nonlinear-programming" },
    ],
    detail: "Translate business rules into tight equations. Check units, convexity, and Big-M bounds before writing code.",
    chapters: [
      { label: `${ch("LP-01")}: Intro to LP`, slug: "introduction-to-linear-programming" },
      { label: `${ch("IP-02")}: Binary Vars`, slug: "binary-decision-variables" },
      { label: `${ch("BIG-09")}: Model Selection`, slug: "choosing-the-right-optimization-model" },
    ],
  },
  {
    stage: "STAGE 03",
    title: "Relaxation",
    desc: "Drop integrality to bound the optimum",
    pills: [
      { label: "LP Relaxation", color: "#fcd34d", slug: "lp-relaxation" },
      { label: "Valid Cuts", color: "#f9a8d4", slug: "cutting-plane-methods" },
    ],
    detail: "LP relaxations and cutting planes compute provable dual bounds without brute-force enumeration.",
    chapters: [
      { label: `${ch("IP-05")}: LP Relaxation`, slug: "lp-relaxation" },
      { label: `${ch("IP-07")}: Cutting Planes`, slug: "cutting-plane-methods" },
    ],
  },
  {
    stage: "STAGE 04",
    title: "Solver Engine",
    desc: "Simplex, Branch & Cut, Interior-Point, SQP",
    pills: [
      { label: "HiGHS / CBC", color: "#5eead4", slug: "the-python-optimization-ecosystem" },
      { label: "IPOPT / CVXPY", color: "#93c5fd", slug: "nonlinear-optimization-algorithms-and-solvers" },
    ],
    detail: "Presolve, basis pivots, tree search, or Newton-KKT steps execute inside isolated Python/C++ solver kernels.",
    chapters: [
      { label: `${ch("LP-05")}: Simplex`, slug: "simplex-algorithm-first-principles" },
      { label: `${ch("IP-06")}: Branch & Bound`, slug: "branch-and-bound" },
      { label: `${ch("SOL-01")}: Python Solvers`, slug: "the-python-optimization-ecosystem" },
    ],
  },
  {
    stage: "STAGE 05",
    title: "Duals & Debug",
    desc: "Shadow prices, sensitivity & IIS diagnosis",
    pills: [
      { label: "Duality", color: "#c4b5fd", slug: "duality-theory" },
      { label: "IIS Debugging", color: "#fdba74", slug: "solver-engineering-and-debugging" },
    ],
    detail: "Extract shadow prices to value scarce resources, or compute an Irreducible Infeasible Subsystem (IIS) when constraints clash.",
    chapters: [
      { label: `${ch("LP-08")}: Duality`, slug: "duality-theory" },
      { label: `${ch("LP-09")}: Sensitivity`, slug: "sensitivity-and-post-optimality-analysis" },
      { label: `${ch("SOL-08")}: Solver Debug`, slug: "solver-engineering-and-debugging" },
    ],
  },
  {
    stage: "STAGE 06",
    title: "Opt SaaS",
    desc: "Async queues, APIs & scenario UI",
    pills: [
      { label: "FastAPI", color: "#86efac", slug: "end-to-end-optimization-saas-project" },
      { label: "Workers & Postgres", color: "#fcd34d", slug: "production-saas-billing-workers-and-iis-ux" },
    ],
    detail: "Wrap the reusable optimization engine in FastAPI, a job table with workers, versioned Postgres datasets, and scenario comparison views.",
    chapters: [
      { label: `${ch("PROD-03")}: Service`, slug: "end-to-end-optimization-saas-project" },
      { label: `${ch("PROD-05")}: Customers & Bills`, slug: "production-saas-billing-workers-and-iis-ux" },
      { label: `${ch("PROD-09")}: CutOpt`, slug: "four-shippable-or-micro-saas-blueprints" },
      { label: `${ch("PROD-14")}: End-to-End SaaS`, slug: "optimization-saas-from-math-to-production" },
    ],
  },
];

const LAB_DIRECTORY = [
  {
    tag: `${ch("LP-05")} · Simplex`,
    title: "Vertex-to-Vertex Pivots & Ratio Test",
    desc: "Step edge-by-edge around a polytope and watch reduced costs drop to zero.",
    slug: "simplex-algorithm-first-principles",
    accent: "#c4b5fd",
  },
  {
    tag: `${ch("IP-06")} · Branch & Bound`,
    title: "LP Relaxation & Branch-and-Bound Tree",
    desc: "Branch on fractional solutions to cut infeasible halves and certify integer optima.",
    slug: "branch-and-bound",
    accent: "#fcd34d",
  },
  {
    tag: `${ch("CASE-01")} · Manufacturing MILP`,
    title: "A Workshop Week with Setup Costs",
    desc: "Turn a manager's message into a model, have it tested, and try to beat the solver by hand.",
    slug: "project-production-and-manufacturing",
    accent: "#5eead4",
  },
  {
    tag: `${ch("CASE-02")} · Network & VRP`,
    title: "Which Warehouses, Which Van?",
    desc: "Choose the sites to rent, then plan the routes of three vans on a map.",
    slug: "project-warehouse-location-and-vrp",
    accent: "#86efac",
  },
  {
    tag: `${ch("CASE-04")} · Convex QP`,
    title: "A Portfolio for a School",
    desc: "Mix four funds by hand, compare with the solver, and see how far estimates can be trusted.",
    slug: "case-studies-energy-and-portfolio",
    accent: "#93c5fd",
  },
  {
    tag: `${ch("CASE-05")} · KKT Water-Filling`,
    title: "Diminishing-Returns Ad Budget NLP",
    desc: "Equalize marginal conversions per $1k across competing media channels.",
    slug: "case-studies-telecom-pricing-capital",
    accent: "#f9a8d4",
  },
  {
    tag: `${ch("CASE-03")} · Stock & Shifts`,
    title: "Orders and Shifts",
    desc: "Plan the orders of four weeks and the people on three shifts, and test your plan against the solver.",
    slug: "project-inventory-and-workforce",
    accent: "#fdba74",
  },
  {
    tag: `${ch("STO-03")} · Queues`,
    title: "A Queue Beside Its Formula",
    desc: "Watch people arrive and wait, and compare the measured wait with the formula.",
    slug: "queues-you-can-solve-exactly",
    accent: "#c4b5fd",
  },
  {
    tag: `${ch("BIG-06")} · Heuristics`,
    title: "Search by Small Steps",
    desc: "Improve a delivery tour step by step, and see where the search gets stuck.",
    slug: "metaheuristics-and-routing-heuristics",
    accent: "#5eead4",
  },
];

type StudioTab = "course" | "code" | "api" | "graph" | "matrix" | "lab" | "job" | "rush";

const STUDIO_TABS: Array<{ id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "course", label: "1. 12-Lesson Course", icon: BookOpen },
  { id: "code", label: "2. opt_saas/ Code (17 Files)", icon: Code2 },
  { id: "api", label: "3. FastAPI Console", icon: Play },
  { id: "graph", label: "4. Solver Graph", icon: Compass },
  { id: "matrix", label: "5. Data Flow", icon: Layers },
  { id: "lab", label: "6. Live Lab", icon: Sliders },
  { id: "job", label: "7. Follow One Order", icon: Truck },
  { id: "rush", label: "8. Monday Rush", icon: Rocket },
];

export function HomeClient({ parts, firstSlug }: HomeClientProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [completedSlugs, setCompletedSlugs] = useState<string[]>([]);
  const [lastReadSlug, setLastReadSlug] = useState<string | null>(null);
  const [activePillar, setActivePillar] = useState("01");
  const [activeTaxRow, setActiveTaxRow] = useState(0);
  const [activeStage, setActiveStage] = useState(0);
  const [studioTab, setStudioTab] = useState<StudioTab>("course");
  const [curriculumFilter, setCurriculumFilter] = useState<"all" | "unread" | "applied">("all");
  const [openParts, setOpenParts] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    parts.forEach((p, idx) => {
      init[p.part] = idx < 2 || p.partNumber >= FIRST_APPLIED_PART;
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

  const allChapters = useMemo(
    () => parts.flatMap((p) => p.chapters),
    [parts]
  );

  const totalChapters = allChapters.length;
  const pct =
    totalChapters > 0
      ? Math.round((completedSlugs.length / totalChapters) * 100)
      : 0;

  const continueChapter =
    allChapters.find((c) => c.slug === lastReadSlug) || allChapters[0];
  const nextUnreadChapter =
    allChapters.find((c) => !completedSlugs.includes(c.slug)) || null;

  const allCompleted = totalChapters > 0 && completedSlugs.length >= totalChapters;
  const primarySlug = allCompleted
    ? "end-to-end-optimization-saas-project"
    : continueChapter?.slug || firstSlug;

  const selectedPillar =
    PILLARS.find((p) => p.id === activePillar) || PILLARS[0];
  const selectedStageObj = PIPELINE_STAGES[activeStage];
  const studioChapterId = studioTab === "job" || studioTab === "rush" ? "PROD-03" : "PROD-14";
  const studioChapter = allChapters.find((c) => c.id === studioChapterId) ?? allChapters[0];

  return (
    <div className="min-h-screen text-ink">
      <SiteHeader onOpenSearch={() => setSearchOpen(true)} />

      <main id="content" tabIndex={-1} className="mx-auto max-w-[1400px] px-4 sm:px-6 py-8 sm:py-10 space-y-14 scroll-mt-16 outline-none">
        {/* HERO SECTION */}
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
              Learn how to pick the best factory plan, warehouse network, delivery route, or investment mix under hard real-world limits—from first-principles intuition and hand calculations to Python solvers and commercial{" "}
              <strong className="text-ink font-semibold">
                Optimization SaaS
              </strong>
              .
            </p>

            {/* Progress-aware primary CTAs */}
            {allCompleted ? (
              <div className="brutal-card !bg-[#86efac]/25 p-4 space-y-3">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-ink">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <span>ALL {totalChapters} CHAPTERS COMPLETED — ENGINEERING &amp; LAB REFERENCE MODE</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <a
                    href="#saas-studio"
                    onClick={() => setStudioTab("code")}
                    className="brutal-btn inline-flex items-center gap-2 rounded-lg bg-[#5eead4] px-4 py-2 text-xs font-bold text-slate-950"
                  >
                    <Rocket className="h-4 w-4" />
                    <span>Open opt_saas/ Workbench</span>
                  </a>
                  <a
                    href="#labs"
                    className="brutal-btn inline-flex items-center gap-2 rounded-lg bg-surface px-4 py-2 text-xs font-bold text-ink"
                  >
                    <Sliders className="h-4 w-4" />
                    <span>Case Study Simulators</span>
                  </a>
                  <a
                    href="/mathematical-optimization-textbook.pdf"
                    download="Mathematical-Optimization-Textbook.pdf"
                    className="brutal-btn inline-flex items-center gap-2 rounded-lg bg-surface px-4 py-2 text-xs font-bold text-ink"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Full PDF ({bookPdf.megabytes} MB)</span>
                  </a>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={`/chapters/${primarySlug}`}
                  className="brutal-btn inline-flex items-center gap-2 rounded-lg bg-[#5eead4] px-5 py-2.5 text-sm font-bold text-slate-950"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>
                    {lastReadSlug && continueChapter
                      ? `Continue Ch. ${continueChapter.chapterNumber}: ${continueChapter.title}`
                      : `Start ${ch("START-01")}: History of OR`}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                {nextUnreadChapter &&
                  lastReadSlug &&
                  nextUnreadChapter.slug !== primarySlug && (
                    <Link
                      href={`/chapters/${nextUnreadChapter.slug}`}
                      className="brutal-btn inline-flex items-center gap-2 rounded-lg bg-[#fcd34d] px-4 py-2.5 text-xs font-bold text-slate-950"
                    >
                      <span>
                        Next Unread: Ch. {nextUnreadChapter.chapterNumber}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}

                <a
                  href="/mathematical-optimization-textbook.pdf"
                  download="Mathematical-Optimization-Textbook.pdf"
                  className="brutal-btn inline-flex items-center gap-2 rounded-lg bg-surface px-5 py-2.5 text-sm font-bold text-ink"
                >
                  <Download className="h-4 w-4" />
                  <span>Book PDF ({bookPdf.megabytes} MB)</span>
                </a>
              </div>
            )}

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
              {SPONSORS.map((sponsor) => (
                <a
                  key={sponsor.id}
                  href={sponsor.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ backgroundColor: sponsor.badgeColor }}
                  className="inline-flex items-center gap-1 rounded border border-[var(--border-color)] px-2.5 py-0.5 font-bold text-slate-950 hover:opacity-90 transition-opacity"
                >
                  <span>{sponsor.name}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              ))}
              <a
                href="#sponsors"
                className="text-muted underline underline-offset-4 hover:text-ink transition-colors"
              >
                More sponsors joining soon →
              </a>
            </div>
          </div>

          {/* FIG. 1 Interactive Hub-and-Spoke Diagram */}
          <div className="brutal-card p-5 space-y-3">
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

              <div
                style={{ left: "50%", top: "48%" }}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border-[1.5px] border-[var(--border-color)] bg-[#141413] px-3.5 py-2 text-center font-mono text-xs font-bold tracking-wider text-white shadow-sm"
              >
                OPTIMIZE
              </div>

              {PILLARS.map((p) => {
                const isActive = p.id === activePillar;
                return (
                  <Link
                    key={p.id}
                    href={`/chapters/${p.slug}`}
                    onMouseEnter={() => setActivePillar(p.id)}
                    onFocus={() => setActivePillar(p.id)}
                    style={{
                      left: `${p.x}%`,
                      top: `${p.y}%`,
                      backgroundColor: isActive ? p.color : "var(--bg-surface)",
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border-[1.5px] border-[var(--border-color)] px-2 sm:px-2.5 py-1.5 text-center transition-transform ${
                      isActive
                        ? "scale-105 text-slate-950 shadow-[2px_2px_0px_#141413]"
                        : "text-ink hover:scale-105"
                    }`}
                  >
                    <div className="font-serif text-xs sm:text-sm font-bold leading-none">
                      {p.id}
                    </div>
                    <div className="mt-0.5 text-[10px] font-medium whitespace-nowrap">
                      {p.name}
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="border-t border-hairline pt-3 space-y-2">
              <p className="text-xs text-ink/90 leading-relaxed">
                <strong className="font-mono text-[11px] uppercase tracking-wider text-muted mr-1.5">
                  {selectedPillar.id} {selectedPillar.name}:
                </strong>
                {selectedPillar.plainDesc}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted">
                <span>FIG. 1 — Click a box to open its chapter</span>
                <Link
                  href={`/chapters/${selectedPillar.slug}`}
                  style={{ backgroundColor: selectedPillar.color }}
                  className="rounded border border-[var(--border-color)] px-2.5 py-0.5 font-semibold text-slate-950 hover:opacity-90"
                >
                  Open {selectedPillar.name} →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* GUIDED CURRICULUM ROUTES & NOTATION CHEAT SHEET */}
        <section className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/chapters/history-of-operations-research"
              className="brutal-card p-4 hover:bg-[#5eead4]/15 transition-colors space-y-1.5"
            >
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-teal-800 dark:text-[#5eead4]">
                {refText("part:foundations..part:advanced-or")} · Core Theory ({ch("START-01..BIG-06")})
              </div>
              <div className="font-serif text-lg font-bold text-ink">
                First Principles &amp; Algorithms →
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Start with the history & applications of OR and a two-product workshop story, then derive Simplex, Duality, Network/Hungarian, Inventory, Queuing/MDPs, Game Theory, and Metaheuristics by hand.
              </p>
            </Link>

            <Link
              href="/chapters/the-python-optimization-ecosystem"
              className="brutal-card p-4 hover:bg-[#fcd34d]/15 transition-colors space-y-1.5"
            >
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                {refText("part:python-solvers")} · Solver Engineering ({ch("SOL-01..SOL-08")})
              </div>
              <div className="font-serif text-lg font-bold text-ink">
                Python Solvers &amp; Debugging →
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Master SciPy/HiGHS, PuLP, Pyomo, OR-Tools, CVXPY, scaling hygiene, and Irreducible Infeasible Subsystem (IIS) troubleshooting.
              </p>
            </Link>

            <Link
              href="/chapters/project-production-and-manufacturing"
              className="brutal-card p-4 hover:bg-[#93c5fd]/15 transition-colors space-y-1.5"
            >
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                {refText("part:case-studies")} · Applied ({ch("CASE-01..CASE-05")})
              </div>
              <div className="font-serif text-lg font-bold text-ink">
                Case Studies →
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Plan a workshop, delivery routes, shifts, a battery and a portfolio yourself, and compare your plan with the solver.
              </p>
            </Link>

            <Link
              href="/chapters/end-to-end-optimization-saas-project"
              className="brutal-card p-4 hover:bg-[#fdba74]/15 transition-colors space-y-1.5"
            >
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-orange-800 dark:text-orange-300">
                {refText("part:optimization-saas")} · Products ({ch("PROD-03..PROD-14")})
              </div>
              <div className="font-serif text-lg font-bold text-ink">
                Optimization SaaS →
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Turn a solver into a service with customers, limits and bills. Then build a complete small product, file by file.
              </p>
            </Link>
          </div>

          <details className="brutal-card px-4 py-3 text-xs">
            <summary className="cursor-pointer font-mono font-bold text-ink select-none">
              + First-Principles Math Notation Cheat Sheet (6 Core Symbols Used Throughout the Book)
            </summary>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 pt-2 border-t border-hairline">
              {NOTATION_GLOSSARY.map((item) => (
                <Link key={item.sym} href={`/chapters/${item.slug}`} className="block rounded border border-hairline bg-paper/60 p-2.5 transition-colors hover:border-[var(--border-color)]">
                  <div className="font-mono text-xs font-bold text-ink">
                    {item.sym} <span className="font-sans font-semibold text-muted">— {item.name}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">{item.desc}</p>
                  <div className="mt-1 font-mono text-[11px] font-semibold text-ink">{ch(item.id)} →</div>
                </Link>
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
              Match the business problem to the right math
            </h2>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-muted">
              Choosing the right mathematical formulation matters far more than tweaking solver flags. Click a family to open its first chapter, or pick one of the chapters in its row.
            </p>
          </div>

          <div className="border-t-[1.5px] border-[var(--border-color)] divide-y divide-[var(--border-color)]">
            {TAXONOMY_ROWS.map((row, idx) => {
              const active = idx === activeTaxRow;
              return (
                <div
                  key={row.num}
                  onMouseEnter={() => setActiveTaxRow(idx)}
                  onFocus={() => setActiveTaxRow(idx)}
                  style={{
                    backgroundColor: active ? row.bg : "transparent",
                  }}
                  className={`relative grid gap-3 px-4 py-4 transition-colors md:grid-cols-[72px_185px_1fr] items-start md:items-center ${
                    active ? "text-slate-950" : "text-ink"
                  }`}
                >
                  <div className="font-serif text-2xl sm:text-3xl font-extrabold">
                    {row.num}
                  </div>
                  <div>
                    {/* The link reaches over the whole row. The chapters in the row lie above it. */}
                    <Link href={`/chapters/${row.links[0].slug}`} className="font-serif text-xl font-bold leading-tight after:absolute after:inset-0 after:content-['']">
                      {row.name}
                    </Link>
                    <div className={`font-mono text-[10px] mt-0.5 ${active ? "text-slate-800 font-semibold" : "text-muted"}`}>
                      {row.pain}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm leading-snug">{row.summary}</p>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5 font-mono text-[11px]">
                      <span
                        className={`rounded border px-2 py-0.5 ${
                          active
                            ? "border-slate-950/30 bg-white/70 text-slate-950"
                            : "border-hairline bg-surface text-muted"
                        }`}
                      >
                        {row.meta}
                      </span>
                      {row.links.map((l) => (
                        <Link
                          key={l.slug}
                          href={`/chapters/${l.slug}`}
                          className={`relative z-10 rounded border px-2 py-0.5 font-semibold transition-colors ${
                            active
                              ? "border-slate-950 bg-white/95 text-slate-950 hover:bg-white"
                              : "border-hairline bg-paper text-ink hover:border-[var(--border-color)]"
                          }`}
                        >
                          {l.label} →
                        </Link>
                      ))}
                    </div>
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
                Every consulting engagement and SaaS system moves from a messy business problem to an audited decision along this six-stage spine. Click a stage or one of its colored tags to open the chapter.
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
                <div
                  key={st.stage}
                  onMouseEnter={() => setActiveStage(idx)}
                  onFocus={() => setActiveStage(idx)}
                  className={`brutal-card relative p-3.5 text-left transition-all flex flex-col justify-between sm:min-h-[168px] ${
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
                    <Link href={`/chapters/${st.chapters[0].slug}`} className="mt-1 block font-serif text-base font-bold leading-tight after:absolute after:inset-0 after:content-['']">
                      {st.title} →
                    </Link>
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
                      <Link
                        key={pill.label}
                        href={`/chapters/${pill.slug}`}
                        style={{ backgroundColor: pill.color }}
                        className="relative z-10 rounded border border-slate-950 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-950 hover:underline"
                      >
                        {pill.label}
                      </Link>
                    ))}
                  </div>
                </div>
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

        {/* SECTION 03 / INTERACTIVE GEOMETRY & CASE STUDY LABS */}
        <section id="explorer" className="space-y-6 scroll-mt-20">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
              03 / INTERACTIVE GEOMETRY &amp; CASE STUDY LABS
            </div>
            <h2 className="mt-1 font-serif text-3xl font-extrabold tracking-tight text-ink">
              See the polytope, shadow prices &amp; industrial labs in action
            </h2>
            <p className="mt-1 text-sm text-muted max-w-2xl">
              Move the hours and the profits of a small workshop, and watch its corners, its best plan and the worth of one more hour. Or open a chapter below and work on its case yourself.
            </p>
          </div>

          <LPFeasibleRegionViz />
          <p className="font-mono text-xs">
            <Link href="/chapters/graphical-solution-of-linear-programming" className="font-semibold text-ink underline underline-offset-4">
              {ch("LP-03")} explains this picture →
            </Link>
          </p>

          <div id="labs" className="space-y-3 scroll-mt-20">
            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
              Chapter Simulators &amp; Interactive Case Studies
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {LAB_DIRECTORY.map((lab) => (
                <Link
                  key={lab.slug}
                  href={`/chapters/${lab.slug}`}
                  className="brutal-card group p-4 hover:bg-[var(--bg-subtle)]/50 transition-colors flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <span
                      style={{ backgroundColor: lab.accent }}
                      className="inline-block rounded border border-slate-950 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-950"
                    >
                      {lab.tag}
                    </span>
                    <div className="mt-2 font-serif text-base font-bold text-ink group-hover:underline underline-offset-4">
                      {lab.title}
                    </div>
                    <p className="mt-1 text-xs text-muted leading-relaxed">
                      {lab.desc}
                    </p>
                  </div>
                  <div className="font-mono text-[11px] font-semibold text-ink inline-flex items-center gap-1">
                    <span>Open interactive lab</span>
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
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
            <div className="flex flex-wrap gap-2 font-mono text-xs">
              {(
                [
                  { id: "all", label: "All Parts" },
                  { id: "unread", label: "Unread Only" },
                  { id: "applied", label: "Python, Case Studies & SaaS" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setCurriculumFilter(f.id);
                    const openAll: Record<string, boolean> = {};
                    parts.forEach((p) => (openAll[p.part] = true));
                    setOpenParts(openAll);
                  }}
                  className={`brutal-btn rounded-md px-3 py-1.5 font-semibold ${
                    curriculumFilter === f.id
                      ? "bg-[#5eead4] text-slate-950"
                      : "bg-surface text-ink"
                  }`}
                >
                  {f.label}
                </button>
              ))}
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
            {parts
              .filter((p) => curriculumFilter !== "applied" || p.partNumber >= FIRST_APPLIED_PART)
              .map((part) => {
                const doneCount = part.chapters.filter((c) =>
                  completedSlugs.includes(c.slug)
                ).length;
                const filteredChs =
                  curriculumFilter === "unread"
                    ? part.chapters.filter((c) => !completedSlugs.includes(c.slug))
                    : part.chapters;

                if (curriculumFilter === "unread" && filteredChs.length === 0) {
                  return null;
                }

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
                          {filteredChs.length}{" "}
                          {filteredChs.length === 1 ? "chapter" : "chapters"} ·{" "}
                          <span className="text-ink font-semibold">
                            {doneCount}/{part.chapters.length} done
                          </span>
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
                        {filteredChs.map((ch) => {
                          const done = completedSlugs.includes(ch.slug);
                          return (
                            <Link
                              key={ch.slug}
                              href={`/chapters/${ch.slug}`}
                              className="block px-5 py-3.5 hover:bg-[var(--bg-subtle)]/70 transition-colors"
                            >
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

        {/* SECTION 05 / END-TO-END OPTIMIZATION SAAS WORKBENCH */}
        <section id="saas-studio" className="border-t-[1.5px] border-[var(--border-color)] pt-10 space-y-6 scroll-mt-20">
          <div className="brutal-card !bg-[#fdba74]/20 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
                05 / END-TO-END OPTIMIZATION SAAS WORKBENCH ({refText("part:optimization-saas").toUpperCase()} · {ch("PROD-03..PROD-14").toUpperCase()})
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-ink mt-1">
                From mathematical equations to commercial SaaS software
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-muted">
                Click through the 12-lesson course, open all 17 files of the project, and try its API. Then follow one order from the browser to the solver and back, and see what a queue does for a busy Monday. {ch("PROD-14")} has the whole project, and {ch("PROD-09")} builds a smaller product, CutOpt, from the first idea to its first customer.
              </p>
            </div>
            <Link
              href="/chapters/optimization-saas-from-math-to-production"
              className="brutal-btn rounded-md bg-[#5eead4] px-4 py-2 font-mono text-xs font-bold text-slate-950 shrink-0"
            >
              Open Full {ch("PROD-14")} Manual →
            </Link>
          </div>

          {/* Workbench tabs */}
          <div className="flex flex-wrap gap-2">
            {STUDIO_TABS.map((t) => {
              const Icon = t.icon;
              const active = studioTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStudioTab(t.id)}
                  className={`brutal-btn inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-mono text-xs font-bold transition-colors ${
                    active
                      ? "!bg-[#141413] !text-white"
                      : "bg-surface text-ink hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <p className="font-mono text-xs">
            <Link href={`/chapters/${studioChapter.slug}`} className="font-semibold text-ink underline underline-offset-4">
              Read the chapter: {ch(studioChapter.id)}, {studioChapter.title} →
            </Link>
          </p>

          <div>
            {studioTab === "course" && <TwelveLessonCourse embedded />}
            {studioTab === "code" && <ProjectExplorer embedded />}
            {studioTab === "api" && <FastApiConsoleSection embedded />}
            {studioTab === "graph" && <SolverGraphSection embedded />}
            {studioTab === "matrix" && <DataFlowMatrixSection embedded />}
            {studioTab === "job" && <FollowJobViz />}
            {studioTab === "rush" && <RushViz />}
            {studioTab === "lab" && <LiveLabSimulator embedded />}
          </div>
        </section>

        {/* SECTION 06 / SPONSORS & PARTNERS */}
        <section id="sponsors" className="space-y-5 scroll-mt-20 border-t-[1.5px] border-[var(--border-color)] pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
                06 / SPONSORS &amp; SUPPORTING PARTNERS
              </div>
              <h2 className="mt-1 font-serif text-3xl font-extrabold tracking-tight text-ink">
                Open Textbook Sponsors
              </h2>
              <p className="mt-1.5 text-sm text-muted max-w-2xl">
                Kept free, interactive, and downloadable without login thanks to industry partners applying mathematical optimization in production. Many more sponsors are on the way.
              </p>
            </div>
            <a
              href="mailto:harshrawat096@gmail.com?subject=Sponsor%20%2F%20Partner%20Inquiry%20%E2%80%94%20Mathematical%20Optimization"
              className="brutal-btn inline-flex items-center gap-1.5 rounded-md bg-surface px-3.5 py-2 font-mono text-xs font-semibold text-ink"
            >
              <Mail className="h-3.5 w-3.5 text-teal-700 dark:text-[#5eead4]" />
              <span>Sponsor / Partner: harshrawat096@gmail.com</span>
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
                className={`flex flex-col justify-between rounded-xl border-[1.5px] border-dashed border-[var(--border-color)] bg-paper/50 p-5 ${
                  SPONSORS.length % 3 === 0
                    ? "lg:col-span-3 lg:flex-row lg:items-center lg:gap-6"
                    : ""
                }`}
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
                <div
                  className={`mt-4 pt-3 border-t border-hairline font-mono text-[11px] text-muted shrink-0 ${
                    SPONSORS.length % 3 === 0 ? "lg:mt-0 lg:pt-0 lg:border-t-0" : ""
                  }`}
                >
                  Status: <span className="font-semibold text-ink">More sponsors on the way</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t-[1.5px] border-[var(--border-color)] py-8 text-center font-mono text-xs text-muted">
        <div className="mx-auto max-w-6xl px-4">
          Mathematical Optimization — First Principles Interactive Textbook
        </div>
      </footer>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
