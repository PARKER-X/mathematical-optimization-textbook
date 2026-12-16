"use client";

import React, { useState } from "react";

type BranchState = "root" | "left" | "right";

export function LPRelaxationBranchBoundViz() {
  const [branch, setBranch] = useState<BranchState>("root");

  // Illustrative MILP:
  // max 5*x1 + 4*x2
  // s.t. x1 + x2 <= 4.5
  //      2*x1 + x2 <= 7.5
  //      x1, x2 >= 0, integer
  // Root LP optimum: x1 = 3, x2 = 1.5 -> Z = 21 (Wait: 3+1.5=4.5, 6+1.5=7.5 -> Z=21)
  // Branch on x2: x2 <= 1 (Z_LP = 5*3.25 + 4*1 = 20.25 -> wait) or x2 >= 2 (x1=2.5, x2=2 -> Z=20.5)
  // Even cleaner:
  // max 5*x1 + 6*x2
  // s.t. x1 + x2 <= 4
  //      x1 + 2*x2 <= 6.5 -> root opt: x1=1.5, x2=2.5, Z = 22.5
  // Let's use: max 3*x1 + 4*x2 s.t. 2*x1 + x2 <= 6, x1 + 2*x2 <= 6.5 -> opt at (1.83, 2.33)
  // Actually simplest exact numbers:
  // max x1 + 2*x2
  // s.t. x1 + x2 <= 4.5
  //      x1 <= 3.2
  // Let's keep integer lattice points 0..5 x 0..5!
  const lattice: { x: number; y: number }[] = [];
  for (let x = 0; x <= 5; x++) {
    for (let y = 0; y <= 5; y++) {
      if (x + y <= 4.5 && 2 * x + y <= 7.2) {
        lattice.push({ x, y });
      }
    }
  }

  const width = 380;
  const height = 280;
  const pad = 36;
  const maxC = 5;
  const sx = (x: number) => pad + (x / maxC) * (width - 2 * pad);
  const sy = (y: number) => height - pad - (y / maxC) * (height - 2 * pad);

  const info = {
    root: {
      title: "Root Node (LP Relaxation)",
      opt: "(2.70, 1.80)",
      z: "LP Bound = 18.90",
      desc: "For max 5x₁ + 3x₂, LP relaxation allows fractional x₁ = 2.70, x₂ = 1.80. We branch on x₁ ≤ 2 vs x₁ ≥ 3.",
    },
    left: {
      title: "Left Branch: x₁ ≤ 2",
      opt: "(2.00, 2.50)",
      z: "LP Bound = 17.50 (x₂ fractional)",
      desc: "Adding x₁ ≤ 2 removes the fractional root optimum and tightens the upper bound for max 5x₁ + 3x₂ to 17.50.",
    },
    right: {
      title: "Right Branch: x₁ ≥ 3",
      opt: "(3.00, 1.20)",
      z: "LP Bound = 18.60 · Int (3, 1) → Z = 18",
      desc: "Adding x₁ ≥ 3 isolates the right subregion; branching further yields integer (3, 1) with Z = 18 > 17.50, pruning Left by bound.",
    },
  }[branch];

  return (
    <div className="my-7 rounded-xl border border-hairline bg-surface p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="text-sm font-semibold text-ink">
            LP Relaxation vs. Integer Lattice &amp; Branching
          </h4>
          <p className="text-xs text-muted">
            Objective: max 5x₁ + 3x₂ s.t. x₁ + x₂ ≤ 4.5, 2x₁ + x₂ ≤ 7.2. Inspect how branching partitions the feasible region.
          </p>
        </div>
        <div className="flex gap-1.5 text-xs">
          {(["root", "left", "right"] as BranchState[]).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBranch(b)}
              className={`rounded-md border px-2.5 py-1 font-semibold capitalize ${
                branch === b
                  ? "border-[var(--border-color)] bg-[#5eead4] text-slate-950"
                  : "border-hairline bg-surface text-muted hover:text-ink"
              }`}
            >
              {b === "root" ? "Root LP" : b === "left" ? "x₁ ≤ 2" : "x₁ ≥ 3"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_220px] items-center">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[400px] mx-auto">
          {/* Axes & Ticks */}
          {[0, 1, 2, 3, 4, 5].map((v) => (
            <g key={v}>
              <line x1={sx(v)} y1={sy(0)} x2={sx(v)} y2={sy(maxC)} stroke="currentColor" strokeOpacity={0.06} />
              <line x1={sx(0)} y1={sy(v)} x2={sx(maxC)} y2={sy(v)} stroke="currentColor" strokeOpacity={0.06} />
              <text x={sx(v)} y={sy(0) + 12} textAnchor="middle" className="fill-muted text-[9px] font-mono">{v}</text>
              {v > 0 && <text x={sx(0) - 7} y={sy(v) + 3} textAnchor="end" className="fill-muted text-[9px] font-mono">{v}</text>}
            </g>
          ))}
          <line x1={sx(0)} y1={sy(0)} x2={sx(maxC)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.35} />
          <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(maxC)} stroke="currentColor" strokeOpacity={0.35} />
          <text x={sx(maxC) - 3} y={sy(0) - 5} textAnchor="end" className="fill-ink text-[10px] font-semibold">x₁</text>
          <text x={sx(0) + 6} y={sy(maxC) + 9} className="fill-ink text-[10px] font-semibold">x₂</text>

          {/* Root LP feasible region: (0,0), (3.6,0), (2.7,1.8), (0,4.5) */}
          <polygon
            points={`${sx(0)},${sy(0)} ${sx(3.6)},${sy(0)} ${sx(2.7)},${sy(1.8)} ${sx(0)},${sy(4.5)}`}
            className="fill-sky-500/15 stroke-sky-600/60"
            strokeWidth={1.5}
          />

          {branch === "left" && (
            <polygon
              points={`${sx(0)},${sy(0)} ${sx(2)},${sy(0)} ${sx(2)},${sy(2.5)} ${sx(0)},${sy(4.5)}`}
              className="fill-emerald-500/20 stroke-emerald-600"
              strokeWidth={2}
            />
          )}
          {branch === "right" && (
            <polygon
              points={`${sx(3)},${sy(0)} ${sx(3.6)},${sy(0)} ${sx(3)},${sy(1.2)}`}
              className="fill-amber-500/25 stroke-amber-600"
              strokeWidth={2}
            />
          )}

          {/* Integer lattice */}
          {lattice.map((pt, i) => {
            const active =
              branch === "root" ||
              (branch === "left" && pt.x <= 2) ||
              (branch === "right" && pt.x >= 3);
            return (
              <circle
                key={i}
                cx={sx(pt.x)}
                cy={sy(pt.y)}
                r={active ? 4 : 2.5}
                fill={active ? "#1e3a5f" : "#a1a1aa"}
                className={active ? "dark:fill-sky-300" : ""}
              />
            );
          })}

          {/* LP optimum marker */}
          <circle
            cx={sx(branch === "root" ? 2.7 : branch === "left" ? 2.0 : 3.0)}
            cy={sy(branch === "root" ? 1.8 : branch === "left" ? 2.5 : 1.2)}
            r={5.5}
            fill="#b45309"
            stroke="#ffffff"
            strokeWidth={1.5}
          />
        </svg>

        <div className="space-y-2 text-xs">
          <div className="font-semibold text-ink">{info.title}</div>
          <div className="rounded bg-[var(--bg-subtle)] p-2 font-mono text-[11px] text-ink">
            <div>Optimum: {info.opt}</div>
            <div className="text-teal-800 dark:text-[#5eead4] font-semibold mt-0.5">{info.z}</div>
          </div>
          <p className="text-muted leading-relaxed">{info.desc}</p>
        </div>
      </div>
    </div>
  );
}

