"use client";

import React, { useState } from "react";

export function NetworkMinCostFlowViz() {
  // 4-node network: S (supply +D) -> A, B -> T (demand -D)
  // Path 1: S -> A -> T: cost = 2 + 3 = 5/unit, cap(S->A) = uSA
  // Path 2: S -> B -> T: cost = 4 + 3 = 7/unit, uncapacitated
  const [supply, setSupply] = useState(8);
  const [capSA, setCapSA] = useState(5);

  const flowSA = Math.min(supply, capSA);
  const flowSB = supply - flowSA;
  const cost = 5 * flowSA + 7 * flowSB;

  return (
    <div className="not-prose brutal-card my-7 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="font-serif text-base font-bold text-ink">
            Interactive Min-Cost Network Flow &amp; Total Unimodularity
          </h4>
          <p className="text-xs text-muted">
            Cheap upper route S→A→T costs $5/unit (capped at u_SA). Overflow spills to lower route S→B→T ($7/unit). Notice all flows stay integer!
          </p>
        </div>
        <span className="rounded border border-[var(--border-color)] bg-[#86efac] px-2.5 py-1 font-mono text-[11px] font-bold text-slate-950">
          Min Cost: ${cost}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 items-center">
        <div className="rounded-lg border border-hairline bg-paper/70 p-4 font-mono text-xs space-y-2">
          <div className="flex justify-between">
            <span>S (+{supply}) ──[{flowSA} / cap {capSA}]──▶ A</span>
            <span className="text-muted">$2/u</span>
          </div>
          <div className="flex justify-between">
            <span>A ─────────[{flowSA}]──────────▶ T (−{supply})</span>
            <span className="text-muted">$3/u</span>
          </div>
          <div className="border-t border-hairline my-1" />
          <div className="flex justify-between">
            <span>S (+{supply}) ──[{flowSB}]───────────▶ B</span>
            <span className="text-muted">$4/u</span>
          </div>
          <div className="flex justify-between">
            <span>B ─────────[{flowSB}]──────────▶ T (−{supply})</span>
            <span className="text-muted">$3/u</span>
          </div>
        </div>

        <div className="space-y-3 text-xs font-mono">
          <div>
            <div className="mb-1 text-ink">Source Supply D = {supply} units</div>
            <input
              type="range"
              min={1}
              max={12}
              value={supply}
              onChange={(e) => setSupply(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div>
            <div className="mb-1 text-ink">Arc Capacity u(S→A) = {capSA}</div>
            <input
              type="range"
              min={0}
              max={12}
              value={capSA}
              onChange={(e) => setCapSA(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

