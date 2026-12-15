"use client";

import React, { useState } from "react";

export function SensitivityRangeViz() {
  // max 40*x1 + 30*x2  s.t. 2*x1 + x2 <= 10 (b1=10), x1 + 2*x2 <= b2
  // Allowable range for same basis {x1, x2}: 5 <= b2 <= 20
  const [b2, setB2] = useState(11);

  let x1 = 0;
  let x2 = 0;
  let z = 0;
  let y2 = 0;
  let regime = "";

  if (b2 < 5) {
    x1 = b2;
    x2 = 0;
    z = 40 * b2;
    y2 = 40;
    regime = "Below allowable range (b₂ < 5): Machining has slack, Assembly is sole bottleneck";
  } else if (b2 <= 20) {
    x1 = (20 - b2) / 3;
    x2 = (2 * b2 - 10) / 3;
    z = (500 + 20 * b2) / 3;
    y2 = 20 / 3;
    regime = "Inside allowable basis range [5, 20]: Shadow price y₂* = 6.67 USD/hr is constant!";
  } else {
    x1 = 0;
    x2 = 10;
    z = 300;
    y2 = 0;
    regime = "Above allowable range (b₂ > 20): Assembly has excess slack, so y₂* = 0!";
  }

  return (
    <div className="not-prose brutal-card my-7 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="font-serif text-base font-bold text-ink">
            RHS Sensitivity &amp; Allowable Basis Range Explorer
          </h4>
          <p className="text-xs text-muted">
            Vary Assembly capacity b₂ in max 40x₁ + 30x₂ s.t. 2x₁ + x₂ ≤ 10, x₁ + 2x₂ ≤ b₂.
          </p>
        </div>
        <span className="rounded border border-[var(--border-color)] bg-[#c4b5fd] px-2.5 py-1 font-mono text-[11px] font-bold text-slate-950">
          y₂* = {y2.toFixed(2)} $/hr
        </span>
      </div>

      <div className="space-y-1.5 text-xs font-mono">
        <div className="flex justify-between text-ink font-semibold">
          <span>Assembly Hours b₂ = {b2}</span>
          <span>Allowable basis range: [5, 20]</span>
        </div>
        <input
          type="range"
          min={2}
          max={25}
          step={0.5}
          value={b2}
          onChange={(e) => setB2(Number(e.target.value))}
          className="w-full accent-accent"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3 font-mono text-xs">
        <div className="rounded border border-hairline bg-paper/70 p-2.5">
          <div className="text-[10px] text-muted uppercase">Optimal Plan</div>
          <div className="font-bold text-ink mt-0.5">
            ({x1.toFixed(2)}, {x2.toFixed(2)})
          </div>
        </div>
        <div className="rounded border border-hairline bg-paper/70 p-2.5">
          <div className="text-[10px] text-muted uppercase">Optimal Profit Z*</div>
          <div className="font-bold text-ink mt-0.5">${z.toFixed(2)}</div>
        </div>
        <div className="rounded border border-hairline bg-paper/70 p-2.5">
          <div className="text-[10px] text-muted uppercase">Shadow Price y₂*</div>
          <div className="font-bold text-ink mt-0.5">${y2.toFixed(2)}/hr</div>
        </div>
      </div>

      <p className="text-xs text-muted">{regime}</p>
    </div>
  );
}

