"use client";

import React, { useState } from "react";
import { showPoint } from "@/lib/or/notation";
import { linearProgram, simplex } from "@/lib/or/simplex";
import { shadowPrices, slope, valueCurve } from "@/lib/or/value-curve";

/** max 40 x1 + 30 x2 with 2 x1 + x2 <= 10 and x1 + 2 x2 <= hours */
const workshop = (hours: number) => linearProgram("max", [40, 30], [[[2, 1], "<=", 10], [[1, 2], "<=", hours]]);
const RESOURCE = 1;
const CURVE = valueCurve(workshop(0), RESOURCE, 0, 25)!;
const CORNERS = CURVE.slice(1, -1);

export function SensitivityRangeViz() {
  const [b2, setB2] = useState(11);

  const solution = simplex(workshop(b2), "largest");
  const [x1, x2] = solution.x!;
  const z = solution.value!.toNumber();
  const { more, less } = shadowPrices(workshop(b2), RESOURCE)!;
  const [y2Plus, y2Minus] = [more!.price.toDecimal(2), less!.price.toDecimal(2)];
  const kink = y2Plus !== y2Minus;
  // The straight piece of the curve that b2 is on, taking the one to the right at a corner
  const start = CURVE.findLast((point, i) => i < CURVE.length - 1 && point.at.compare(b2) <= 0)!;
  const range = `[${start.at}, ${more!.until ?? "∞"}${more!.until ? "]" : ")"}`;
  const regime = kink
    ? `Kink at b₂ = ${b2}: one hour less costs ${y2Minus} USD, but one hour more adds only ${y2Plus} USD. Two different bases meet here.`
    : `Between b₂ = ${start.at} and ${more!.until ?? "infinity"} every extra hour is worth ${y2Plus} USD.${y2Plus === "0.00" ? " Finishing/Assembly has hours to spare, so more of them add nothing." : ""}`;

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
          y₂* = {y2Plus} USD/hr
        </span>
      </div>

      {/* Piecewise-Linear Concave Optimal Profit Curve Z*(b2) */}
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-[460px] mx-auto select-none">
        <line x1={sx(0)} y1={sy(0)} x2={sx(25)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.3} />
        <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(320)} stroke="currentColor" strokeOpacity={0.3} />
        {CORNERS.map(({ at, value }) => (
          <line key={`${at}`} x1={sx(at.toNumber())} y1={sy(0)} x2={sx(at.toNumber())} y2={sy(value.toNumber())} stroke="currentColor" strokeOpacity={0.2} strokeDasharray="3 3" />
        ))}

        <polyline
          fill="none"
          stroke="#1e3a5f"
          className="dark:stroke-sky-400"
          strokeWidth={2.2}
          points={CURVE.map(({ at, value }) => `${sx(at.toNumber())},${sy(value.toNumber())}`).join(" ")}
        />
        {CORNERS.map(({ at, value }) => (
          <circle key={`${at}`} cx={sx(at.toNumber())} cy={sy(value.toNumber())} r={3.5} fill="#b45309" />
        ))}
        <circle cx={sx(b2)} cy={sy(z)} r={5.5} fill="#15803d" stroke="#ffffff" strokeWidth={1.8} />

        {CURVE.map(({ at }) => at.toNumber()).map((tick) => (
          <text key={tick} x={sx(tick)} y={sy(0) + 12} textAnchor="middle" className="fill-muted text-[9px] font-mono">
            {tick}
          </text>
        ))}
        {CURVE.slice(1).map(({ at, value }, i) => (
          <text
            key={`${at}`}
            x={sx((CURVE[i].at.toNumber() + at.toNumber()) / 2) + (i === 0 ? 8 : 0)}
            y={sy((CURVE[i].value.toNumber() + value.toNumber()) / 2) - (i === 0 ? 0 : 8)}
            textAnchor={i === 0 ? "start" : "middle"}
            className="fill-ink text-[9px] font-mono"
          >
            slope {`${slope(CURVE, i)}`}
          </text>
        ))}
      </svg>

      <div className="space-y-1.5 text-xs font-mono">
        <div className="flex justify-between text-ink font-semibold">
          <span>Resource 2 Hours b₂ = {b2}</span>
          <span>This price holds on {range}</span>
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
            {showPoint([x1, x2])}
          </div>
        </div>
        <div className="rounded border border-hairline bg-paper/70 p-2.5">
          <div className="text-[10px] text-muted uppercase">Optimal Profit Z*</div>
          <div className="font-bold text-ink mt-0.5">{z.toFixed(2)} USD</div>
        </div>
        <div className="rounded border border-hairline bg-paper/70 p-2.5">
          <div className="text-[10px] text-muted uppercase">Shadow Price (Expand / Cut)</div>
          <div className="font-bold text-ink mt-0.5">
            {y2Plus} / {y2Minus} USD/hr
          </div>
        </div>
      </div>

      <p className="text-xs text-muted">{regime}</p>
    </div>
  );
}
