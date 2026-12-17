"use client";

import React, { useState } from "react";

export function SensitivityRangeViz() {
  // max 40*x1 + 30*x2  s.t. 2*x1 + x2 <= 10 (Carpentry/Machining), x1 + 2*x2 <= b2 (Finishing/Assembly)
  // Allowable range for same basis {x1, x2}: 5 <= b2 <= 20
  const [b2, setB2] = useState(11);

  let x1 = 0;
  let x2 = 0;
  let z = 0;
  let y2 = 0;
  let y2Minus = 0;
  let y2Plus = 0;
  let regime = "";

  if (b2 < 5) {
    x1 = b2;
    x2 = 0;
    z = 40 * b2;
    y2 = 40;
    y2Minus = 40;
    y2Plus = 40;
    regime = "Below allowable range (b₂ < 5): Resource 1 has slack, Resource 2 (Finishing/Assembly) is sole bottleneck.";
  } else if (b2 === 5) {
    x1 = 5;
    x2 = 0;
    z = 200;
    y2 = 20 / 3;
    y2Minus = 40;
    y2Plus = 20 / 3;
    regime = "Degenerate Kink at b₂ = 5: reducing b₂ costs $40.00/hr (y₂⁻), whereas expanding b₂ adds +$6.67/hr (y₂⁺).";
  } else if (b2 < 20) {
    x1 = (20 - b2) / 3;
    x2 = (2 * b2 - 10) / 3;
    z = (500 + 20 * b2) / 3;
    y2 = 20 / 3;
    y2Minus = 20 / 3;
    y2Plus = 20 / 3;
    regime = "Inside allowable basis range (5 < b₂ < 20): Shadow price y₂* = 6.67 USD/hr stays constant.";
  } else if (b2 === 20) {
    x1 = 0;
    x2 = 10;
    z = 300;
    y2 = 0;
    y2Minus = 20 / 3;
    y2Plus = 0;
    regime = "Degenerate Kink at b₂ = 20: expanding b₂ further adds $0.00/hr (y₂⁺ = 0), whereas losing b₂ costs $6.67/hr (y₂⁻).";
  } else {
    x1 = 0;
    x2 = 10;
    z = 300;
    y2 = 0;
    y2Minus = 0;
    y2Plus = 0;
    regime = "Above allowable range (b₂ > 20): Resource 2 has excess slack, so y₂* = 0 USD/hr.";
  }

  // Piecewise-linear concave profit curve Z*(b2) for SVG
  const w = 380;
  const h = 140;
  const px = 38;
  const py = 20;
  const sx = (val: number) => px + (val / 25) * (w - 2 * px);
  const sy = (profit: number) => h - py - (profit / 330) * (h - 2 * py);

  return (
    <div className="not-prose brutal-card my-7 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="font-serif text-base font-bold text-ink">
            RHS Sensitivity &amp; Allowable Basis Range Explorer
          </h4>
          <p className="text-xs text-muted">
            Vary Resource 2 capacity b₂ (Finishing/Assembly) in max 40x₁ + 30x₂ s.t. 2x₁ + x₂ ≤ 10, x₁ + 2x₂ ≤ b₂.
          </p>
        </div>
        <span className="rounded border border-[var(--border-color)] bg-[#c4b5fd] px-2.5 py-1 font-mono text-[11px] font-bold text-slate-950">
          y₂* = {y2.toFixed(2)} USD/hr
        </span>
      </div>

      {/* Piecewise-Linear Concave Optimal Profit Curve Z*(b2) */}
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-[460px] mx-auto select-none">
        <line x1={sx(0)} y1={sy(0)} x2={sx(25)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.3} />
        <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(320)} stroke="currentColor" strokeOpacity={0.3} />
        <line x1={sx(5)} y1={sy(0)} x2={sx(5)} y2={sy(200)} stroke="currentColor" strokeOpacity={0.2} strokeDasharray="3 3" />
        <line x1={sx(20)} y1={sy(0)} x2={sx(20)} y2={sy(300)} stroke="currentColor" strokeOpacity={0.2} strokeDasharray="3 3" />

        <polyline
          fill="none"
          stroke="#1e3a5f"
          className="dark:stroke-sky-400"
          strokeWidth={2.2}
          points={`${sx(0)},${sy(0)} ${sx(5)},${sy(200)} ${sx(20)},${sy(300)} ${sx(25)},${sy(300)}`}
        />
        <circle cx={sx(5)} cy={sy(200)} r={3.5} fill="#b45309" />
        <circle cx={sx(20)} cy={sy(300)} r={3.5} fill="#b45309" />
        <circle cx={sx(b2)} cy={sy(z)} r={5.5} fill="#15803d" stroke="#ffffff" strokeWidth={1.8} />

        {[0, 5, 11, 20, 25].map((tick) => (
          <text key={tick} x={sx(tick)} y={sy(0) + 12} textAnchor="middle" className="fill-muted text-[9px] font-mono">
            {tick}
          </text>
        ))}
        <text x={sx(12.5)} y={sy(250) - 8} textAnchor="middle" className="fill-ink text-[9px] font-mono">
          slope = 20/3
        </text>
      </svg>

      <div className="space-y-1.5 text-xs font-mono">
        <div className="flex justify-between text-ink font-semibold">
          <span>Resource 2 Hours b₂ = {b2}</span>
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
          <div className="font-bold text-ink mt-0.5">{z.toFixed(2)} USD</div>
        </div>
        <div className="rounded border border-hairline bg-paper/70 p-2.5">
          <div className="text-[10px] text-muted uppercase">Shadow Price (Expand / Cut)</div>
          <div className="font-bold text-ink mt-0.5">
            {y2Plus.toFixed(2)} / {y2Minus.toFixed(2)} USD/hr
          </div>
        </div>
      </div>

      <p className="text-xs text-muted">{regime}</p>
    </div>
  );
}
