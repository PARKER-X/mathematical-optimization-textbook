"use client";

import React, { useState } from "react";
import { minCostFlow } from "@/lib/or/min-cost-flow";

export function NetworkMinCostFlowViz() {
  const [supply, setSupply] = useState(8);
  const [capSA, setCapSA] = useState(5);

  const {
    flow: [flowSA, , flowSB],
    cost,
  } = minCostFlow(
    [
      { from: "S", to: "A", cost: 2, capacity: capSA },
      { from: "A", to: "T", cost: 3 },
      { from: "S", to: "B", cost: 4 },
      { from: "B", to: "T", cost: 3 },
    ],
    { S: supply, T: -supply }
  );

  return (
    <div className="not-prose brutal-card my-7 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="font-serif text-base font-bold text-ink">
            Interactive Min-Cost Network Flow &amp; Total Unimodularity
          </h4>
          <p className="text-xs text-muted">
            Cheap upper route S → A → T costs 5 USD/unit (capped at u_SA). Overflow spills to lower route S → B → T (7 USD/unit). Every flow stays an exact integer!
          </p>
        </div>
        <span className="rounded border border-[var(--border-color)] bg-[#86efac] px-2.5 py-1 font-mono text-[11px] font-bold text-slate-950">
          Min Cost: {cost} USD
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-[1.25fr_0.9fr] items-center">
        <div className="rounded-lg border border-hairline bg-paper/70 p-3">
          <svg viewBox="0 0 380 185" className="w-full max-w-[400px] mx-auto select-none">
            <defs>
              <marker id="arrow-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#0d9488" />
              </marker>
              <marker id="arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#b45309" />
              </marker>
            </defs>

            {/* S -> A */}
            <line
              x1="60"
              y1="86"
              x2="170"
              y2="46"
              stroke="#0d9488"
              strokeWidth={flowSA > 0 ? Math.min(5, 1.8 + flowSA * 0.3) : 1.5}
              strokeOpacity={flowSA > 0 ? 1 : 0.3}
              markerEnd="url(#arrow-teal)"
            />
            <text x="108" y="54" textAnchor="middle" className="fill-ink text-[10px] font-mono font-bold">
              {flowSA}/{capSA} · 2 USD
            </text>

            {/* A -> T */}
            <line
              x1="212"
              y1="46"
              x2="320"
              y2="86"
              stroke="#0d9488"
              strokeWidth={flowSA > 0 ? Math.min(5, 1.8 + flowSA * 0.3) : 1.5}
              strokeOpacity={flowSA > 0 ? 1 : 0.3}
              markerEnd="url(#arrow-teal)"
            />
            <text x="272" y="54" textAnchor="middle" className="fill-ink text-[10px] font-mono font-bold">
              {flowSA} · 3 USD
            </text>

            {/* S -> B */}
            <line
              x1="60"
              y1="100"
              x2="170"
              y2="140"
              stroke="#b45309"
              strokeWidth={flowSB > 0 ? Math.min(5, 1.8 + flowSB * 0.3) : 1.5}
              strokeOpacity={flowSB > 0 ? 1 : 0.3}
              markerEnd="url(#arrow-amber)"
            />
            <text x="108" y="138" textAnchor="middle" className="fill-ink text-[10px] font-mono font-bold">
              {flowSB} · 4 USD
            </text>

            {/* B -> T */}
            <line
              x1="212"
              y1="140"
              x2="320"
              y2="100"
              stroke="#b45309"
              strokeWidth={flowSB > 0 ? Math.min(5, 1.8 + flowSB * 0.3) : 1.5}
              strokeOpacity={flowSB > 0 ? 1 : 0.3}
              markerEnd="url(#arrow-amber)"
            />
            <text x="272" y="138" textAnchor="middle" className="fill-ink text-[10px] font-mono font-bold">
              {flowSB} · 3 USD
            </text>

            {/* Nodes */}
            <circle cx="42" cy="93" r="19" fill="#5eead4" stroke="#141413" strokeWidth="1.8" />
            <text x="42" y="91" textAnchor="middle" className="fill-slate-950 text-[11px] font-bold font-mono">S</text>
            <text x="42" y="103" textAnchor="middle" className="fill-slate-950 text-[9px] font-mono">+{supply}</text>

            <circle cx="190" cy="40" r="18" fill="#fffdf8" stroke="#141413" strokeWidth="1.8" />
            <text x="190" y="44" textAnchor="middle" className="fill-slate-950 text-[11px] font-bold font-mono">A</text>

            <circle cx="190" cy="146" r="18" fill="#fffdf8" stroke="#141413" strokeWidth="1.8" />
            <text x="190" y="150" textAnchor="middle" className="fill-slate-950 text-[11px] font-bold font-mono">B</text>

            <circle cx="338" cy="93" r="19" fill="#86efac" stroke="#141413" strokeWidth="1.8" />
            <text x="338" y="91" textAnchor="middle" className="fill-slate-950 text-[11px] font-bold font-mono">T</text>
            <text x="338" y="103" textAnchor="middle" className="fill-slate-950 text-[9px] font-mono">-{supply}</text>
          </svg>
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
            <div className="mb-1 text-ink">Arc Capacity u(S → A) = {capSA}</div>
            <input
              type="range"
              min={0}
              max={12}
              value={capSA}
              onChange={(e) => setCapSA(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div className="rounded border border-hairline bg-paper/70 p-2.5 text-[11px] space-y-0.5 text-muted">
            <div><span className="inline-block w-2.5 h-0.5 bg-[#0d9488] mr-1.5 align-middle" />Upper S→A→T: {flowSA}u × 5 = {5 * flowSA} USD</div>
            <div><span className="inline-block w-2.5 h-0.5 bg-[#b45309] mr-1.5 align-middle" />Lower S→B→T: {flowSB}u × 7 = {7 * flowSB} USD</div>
          </div>
        </div>
      </div>
    </div>
  );
}
