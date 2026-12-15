"use client";

import React, { useState } from "react";

const CONCEPTS = [
  {
    title: "Matrix Formulation",
    desc: "Maps business tables into c, A, b with strict unit consistency.",
  },
  {
    title: "Presolve & Scaling",
    desc: "Eliminates redundant rows and balances matrix conditioning before pivots.",
  },
  {
    title: "LP Relaxation",
    desc: "Drops integrality x ∈ ℤ to compute a fast, provable dual bound.",
  },
  {
    title: "Branch & Cut",
    desc: "Generates Gomory/cover cuts and prunes subtrees via incumbent bounds.",
  },
  {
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
    desc: "Validates Pydantic schemas (gt=0 capacities, ge=0 profits) and normalizes units.",
    snippet: `def validate_input(req: ProductionRequest):\n    assert req.machining_hours > 0\n    assert req.assembly_hours > 0`,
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
    desc: "Computes shadow prices y* via Complementary Slackness (non-binding => y_i* = 0).",
    snippet: `duals = (-res.ineqlin.marginals).tolist()\n# At (40, 20): machining = 10.0 $/hr, assembly = 20.0 $/hr`,
  },
];

export function SolverGraphSection() {
  const [selectedId, setSelectedId] = useState("branch_cut");
  const active =
    GRAPH_NODES.find((n) => n.id === selectedId) || GRAPH_NODES[0];

  return (
    <section id="solver-graph" className="not-prose space-y-6 scroll-mt-20">
      <div>
        <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
          04 / SOLVER EXECUTION GRAPH
        </div>
        <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
          Formulation, Relaxation, Branch &amp; Cut &amp; <code className="font-mono text-2xl sm:text-3xl">solve()</code>
        </h2>
        <p className="mt-2 max-w-3xl text-sm sm:text-base text-muted">
          Think of a modern optimization solver as a deterministic pipeline: each node transforms your mathematical model closer to a certified optimal decision. Click any node below to inspect its exact math and Python code.
        </p>
      </div>

      {/* 5 Top Concept Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {CONCEPTS.map((c) => (
          <div key={c.title} className="brutal-card p-3.5">
            <div className="font-mono text-xs font-bold text-ink">{c.title}</div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">{c.desc}</p>
          </div>
        ))}
      </div>

      {/* Interactive Node Graph + Inspector */}
      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr] items-start">
        <div className="brutal-card min-w-0 p-5 space-y-4">
          <div className="font-mono text-xs text-muted">
            Interactive Solver Graph from <code className="text-ink font-semibold">engine.py</code> — click a node
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {GRAPH_NODES.map((node, idx) => {
              const isActive = node.id === selectedId;
              return (
                <React.Fragment key={node.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(node.id)}
                    style={{
                      backgroundColor: isActive ? node.color : "var(--bg-surface)",
                    }}
                    className={`rounded-lg border-[1.5px] border-[var(--border-color)] px-3 py-2 font-mono text-xs font-semibold transition-transform ${
                      isActive
                        ? "text-slate-950 scale-[1.03] shadow-[2px_2px_0px_#141413]"
                        : "text-ink hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    {node.label}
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
              {active.label} — Python slice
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

