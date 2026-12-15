"use client";

import React, { useEffect, useState } from "react";
import { Play, RotateCcw } from "lucide-react";

const STAGES = [
  {
    name: "ingest",
    desc: "Validates JSON capacities & profit weights via Pydantic ProductionRequest.",
    reads: [],
    writes: ["Input"],
  },
  {
    name: "build",
    desc: "Constructs cost vector c, constraint matrix A, and RHS vector b.",
    reads: ["Input"],
    writes: ["Matrix"],
  },
  {
    name: "presolve",
    desc: "Scales matrix coefficients and eliminates redundant bounds.",
    reads: ["Matrix"],
    writes: ["Matrix"],
  },
  {
    name: "lp_relax",
    desc: "Runs Dual Simplex on continuous LP to compute basis B and upper bound Z_LP.",
    reads: ["Matrix"],
    writes: ["Basis B", "Primal x*"],
  },
  {
    name: "branch_cut",
    desc: "Adds valid cutting planes and branches until integer incumbent matches best bound.",
    reads: ["Basis B", "Primal x*"],
    writes: ["Cuts", "Incumbent"],
  },
  {
    name: "verify",
    desc: "Independently asserts Ax <= b + 1e-6 and integrality in Python.",
    reads: ["Input", "Incumbent", "Primal x*"],
    writes: ["Audit Log"],
  },
  {
    name: "duals",
    desc: "Extracts economic shadow prices y* from optimal basis marginals.",
    reads: ["Basis B", "Primal x*"],
    writes: ["Duals y*", "Audit Log"],
  },
];

const ARTIFACTS = [
  { name: "Input", color: "#5eead4" },
  { name: "Matrix", color: "#93c5fd" },
  { name: "Basis B", color: "#c4b5fd" },
  { name: "Primal x*", color: "#86efac" },
  { name: "Cuts", color: "#f9a8d4" },
  { name: "Incumbent", color: "#fcd34d" },
  { name: "Duals y*", color: "#fdba74" },
  { name: "Audit Log", color: "#a7f3d0" },
];

export function DataFlowMatrixSection() {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= STAGES.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1100);
    return () => clearInterval(timer);
  }, [playing]);

  const activeStage = STAGES[stepIdx];

  return (
    <section id="data-matrix" className="not-prose space-y-5 scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
            06 / HOW THE ARTIFACTS CONNECT
          </div>
          <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
            Which solver stage reads or writes which artifact?
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Press Play (or click any column) to trace every <code className="font-mono">READ</code> and <code className="font-mono">WRITE</code> across the mathematical pipeline.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (stepIdx >= STAGES.length - 1) setStepIdx(0);
              setPlaying((p) => !p);
            }}
            className="brutal-btn inline-flex items-center gap-1.5 rounded-lg bg-[#5eead4] px-3.5 py-2 font-mono text-xs font-bold text-slate-950"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{playing ? "Pause" : "Play"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx(0);
            }}
            className="brutal-btn inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-2 font-mono text-xs font-bold text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="brutal-card w-full min-w-0 max-w-full overflow-x-auto">
        <table className="w-full min-w-[640px] text-xs">
          <thead>
            <tr className="border-b-[1.5px] border-[var(--border-color)]">
              <th className="px-4 py-3 text-left font-mono text-[11px] uppercase tracking-wider text-muted">
                Artifact
              </th>
              {STAGES.map((st, idx) => (
                <th key={st.name} className="px-2 py-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setStepIdx(idx);
                    }}
                    className={`w-full rounded px-2.5 py-1.5 font-mono text-[11px] font-bold transition-colors ${
                      idx === stepIdx
                        ? "bg-[#141413] text-white"
                        : "text-ink hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    {st.name}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {ARTIFACTS.map((art) => (
              <tr key={art.name}>
                <td className="px-4 py-2.5 font-semibold text-ink whitespace-nowrap">
                  <span className="inline-flex items-center gap-2">
                    <span
                      style={{ backgroundColor: art.color }}
                      className="h-2.5 w-2.5 rounded-sm border border-slate-950"
                    />
                    {art.name}
                  </span>
                </td>
                {STAGES.map((st, idx) => {
                  const r = st.reads.includes(art.name);
                  const w = st.writes.includes(art.name);
                  const label = r && w ? "RW" : r ? "R" : w ? "W" : "·";
                  const isCol = idx === stepIdx;
                  return (
                    <td
                      key={st.name}
                      className={`px-2 py-2 text-center font-mono ${
                        isCol ? "bg-[var(--bg-subtle)]/70" : ""
                      }`}
                    >
                      {label === "·" ? (
                        <span className="text-muted">·</span>
                      ) : (
                        <span
                          style={{
                            backgroundColor: isCol ? art.color : "var(--bg-surface)",
                          }}
                          className={`inline-block rounded border px-2 py-0.5 text-[10px] font-bold ${
                            isCol
                              ? "border-slate-950 text-slate-950"
                              : "border-hairline text-ink"
                          }`}
                        >
                          {label}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-[1.5px] border-[var(--border-color)] bg-paper/60 px-4 py-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-mono text-muted">Active stage:</span>
            <span className="rounded bg-[#141413] px-2 py-0.5 font-mono font-bold text-white">
              {activeStage.name}()
            </span>
          </div>
          <span className="text-muted">{activeStage.desc}</span>
        </div>
      </div>
    </section>
  );
}

