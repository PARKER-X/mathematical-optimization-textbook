"use client";

import React, { useState } from "react";

interface SolverGraphSectionProps {
  embedded?: boolean;
}

const CONCEPTS = [
  {
    nodeId: "build",
    title: "Matrix Formulation",
    desc: "Maps business tables into c, A, b with strict unit consistency.",
  },
  {
    nodeId: "presolve",
    title: "Presolve & Scaling",
    desc: "Eliminates redundant rows and balances matrix conditioning before pivots.",
  },
  {
    nodeId: "lp_relax",
    title: "LP Relaxation",
    desc: "Drops integrality x ∈ ℤ to compute a fast, provable dual bound.",
  },
  {
    nodeId: "branch_cut",
    title: "Branch & Cut",
    desc: "Generates Gomory/cover cuts and prunes subtrees via incumbent bounds.",
  },
  {
    nodeId: "duals",
    title: "Duals & Verification",
    desc: "Extracts shadow prices y* and independently asserts Ax ≤ b.",
  },
];

const GRAPH_NODES = [
  {
    id: "ingest",
    label: "ingest_data",
    badge: "01 Validation",
    color: "#5eead4",
    desc: "Validates Pydantic v2 schemas (gt=0 capacities, finite bounds) before allocating solver memory.",
    snippet: `class ProductionRequest(BaseModel):\n    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)\n    machining_hours: float = Field(default=100.0, gt=0, le=1_000_000)\n    assembly_hours: float = Field(default=80.0, gt=0, le=1_000_000)`,
  },
  {
    id: "build",
    label: "build_matrices",
    badge: "02 Linear Algebra",
    color: "#c4b5fd",
    desc: "Assembles sparse constraint matrix A, RHS vector b, and negated cost vector -c.",
    snippet: `c = np.array([-req.profit_valve, -req.profit_pump])\nA = np.array([[2.0, 1.0], [1.0, 2.0]])\nb = np.array([req.machining_hours, req.assembly_hours])`,
  },
  {
    id: "presolve",
    label: "presolve_scale",
    badge: "02 Solver Kernel",
    color: "#93c5fd",
    desc: "Fixes singleton rows, tightens variable bounds, and equilibrates row/column norms.",
    snippet: `# HiGHS presolve automatically removes redundant bounds\n# and scales matrix entries near [1e-3, 1e3]`,
  },
  {
    id: "lp_relax",
    label: "solve_lp_relax",
    badge: "03 LP Bound",
    color: "#fcd34d",
    desc: "Runs Dual Simplex on the continuous relaxation to obtain Z_LP* and vertex x_LP*.",
    snippet: `res = linprog(c, A_ub=A, b_ub=b, bounds=[(0, None), (0, None)], method="highs")\n# Provides upper bound on maximization integer optimum`,
  },
  {
    id: "branch_cut",
    label: "branch_and_cut",
    badge: "03 MILP Search",
    color: "#86efac",
    desc: "If fractional variables exist under integer_only=True, adds cuts and branches x_k <= floor(v) vs x_k >= ceil(v).",
    snippet: `res = milp(c=c, integrality=[1, 1], bounds=Bounds(0, np.inf),\n           constraints=LinearConstraint(A, -np.inf, b))`,
  },
  {
    id: "iis_branch",
    label: "diagnose_iis",
    badge: "06 Error Guard",
    color: "#fca5a5",
    desc: "Fallback branch if res.x is None: isolates conflicting constraints via elastic slack minimization instead of returning silent nulls.",
    snippet: `if raw["x"] is None:\n    return {**raw, "shadow_prices": None, "diagnosis": diagnose_production_conflict(req)}`,
  },
  {
    id: "verify",
    label: "verify_solution",
    badge: "06 Sanity Check",
    color: "#f9a8d4",
    desc: "Independently verifies non-negativity, Ax <= b + 1e-6, and integrality before returning.",
    snippet: `if 2 * v + p > req.machining_hours + 1e-6:\n    raise ValueError("Machining capacity violated")`,
  },
  {
    id: "duals",
    label: "extract_duals",
    badge: "02 Shadow Prices",
    color: "#fdba74",
    desc: "Computes shadow prices y* via Complementary Slackness (non-binding => y_i* = 0; skipped on ILPs).",
    snippet: `duals = compute_shadow_prices(raw, ot_mach, ot_asm)\n# At (40, 20): machining = 10.0 $/hr, assembly = 20.0 $/hr`,
  },
];

export function SolverGraphSection({ embedded = false }: SolverGraphSectionProps) {
  const [selectedId, setSelectedId] = useState("ingest");
  const active =
    GRAPH_NODES.find((n) => n.id === selectedId) || GRAPH_NODES[0];

  return (
    <section id="solver-graph" className="not-prose space-y-6 scroll-mt-20">
      <div>
        {!embedded && (
          <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
            04 / SOLVER EXECUTION GRAPH
          </div>
        )}
        <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
          Formulation, Relaxation, Branch &amp; Cut &amp; <code className="font-mono text-2xl sm:text-3xl">solve()</code>
        </h2>
        <p className="mt-2 max-w-3xl text-sm sm:text-base text-muted">
          Every optimization request flows through a deterministic state machine—including a defensive <code className="font-mono">diagnose_iis</code> fallback branch if constraints clash. Click any card or node below.
        </p>
      </div>

      {/* 5 Clickable Concept Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {CONCEPTS.map((c) => {
          const linked = selectedId === c.nodeId;
          return (
            <button
              key={c.title}
              type="button"
              onClick={() => setSelectedId(c.nodeId)}
              className={`brutal-card p-3.5 text-left transition-colors ${
                linked ? "!bg-[var(--bg-subtle)]" : "hover:bg-[var(--bg-subtle)]/50"
              }`}
            >
              <div className="font-mono text-xs font-bold text-ink">{c.title}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">{c.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Interactive Node Graph + Inspector */}
      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr] items-start">
        <div className="brutal-card min-w-0 p-5 space-y-4">
          <div className="font-mono text-xs text-muted">
            Execution Graph in <code className="text-ink font-semibold">engine.py</code> — start left to right (or inspect the IIS fallback)
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {GRAPH_NODES.map((node, idx) => {
              const isActive = node.id === selectedId;
              const isFallback = node.id === "iis_branch";
              return (
                <React.Fragment key={node.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(node.id)}
                    style={{
                      backgroundColor: isActive ? node.color : "var(--bg-surface)",
                    }}
                    className={`rounded-lg border-[1.5px] px-3 py-2 font-mono text-xs font-semibold transition-transform ${
                      isFallback ? "border-dashed border-rose-500" : "border-[var(--border-color)]"
                    } ${
                      isActive
                        ? "text-slate-950 scale-[1.03] shadow-[2px_2px_0px_#141413]"
                        : "text-ink hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    {isFallback ? `↳ ${node.label} (if None)` : node.label}
                  </button>
                  {idx < GRAPH_NODES.length - 1 && (
                    <span className="font-mono text-muted">→</span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        <div className="min-w-0 space-y-3">
          <div className="brutal-card min-w-0 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold text-ink">
                {active.label}()
              </span>
              <span
                style={{ backgroundColor: active.color }}
                className="rounded border border-slate-950 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-950"
              >
                {active.badge}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {active.desc}
            </p>
          </div>

          <div className="brutal-card min-w-0 overflow-hidden">
            <div className="border-b border-[var(--border-color)] bg-[var(--bg-subtle)] px-3.5 py-2 font-mono text-[11px] font-bold text-ink">
              {active.label} — Python snippet
            </div>
            <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-ink">
              {active.snippet}
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
