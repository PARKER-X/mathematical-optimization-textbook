"use client";

import React, { useMemo, useState } from "react";

export function ConvexVsNonconvexViz() {
  const [mode, setMode] = useState<"convex" | "nonconvex">("convex");
  const [lambda, setLambda] = useState(0.5);

  const fn = (x: number) =>
    mode === "convex"
      ? 0.25 * x * x + 0.5
      : 0.12 * x * x + 1.1 * Math.cos(1.6 * x) + 1.5;

  const x1 = -2.4;
  const x2 = 2.6;
  const xMix = lambda * x1 + (1 - lambda) * x2;
  const y1 = fn(x1);
  const y2 = fn(x2);
  const yChord = lambda * y1 + (1 - lambda) * y2;
  const yActual = fn(xMix);
  const satisfiesJensen = yActual <= yChord + 1e-9;

  const width = 420;
  const height = 240;
  const pad = 34;
  const xMin = -3.5;
  const xMax = 3.5;
  const yMin = 0;
  const yMax = 4.2;

  const sx = (x: number) => pad + ((x - xMin) / (xMax - xMin)) * (width - 2 * pad);
  const sy = (y: number) =>
    height - pad - ((y - yMin) / (yMax - yMin)) * (height - 2 * pad);

  const path = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 120; i++) {
      const x = xMin + (i / 120) * (xMax - xMin);
      pts.push(`${i === 0 ? "M" : "L"} ${sx(x).toFixed(1)} ${sy(fn(x)).toFixed(1)}`);
    }
    return pts.join(" ");
  }, [mode]);

  return (
    <div className="my-7 rounded-xl border border-hairline bg-surface p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="text-sm font-semibold text-ink">
            Convexity &amp; Jensen&rsquo;s Inequality Visualizer
          </h4>
          <p className="text-xs text-muted">
            A function is convex if every chord lies on or above its graph: f(λx₁ + (1−λ)x₂) ≤ λf(x₁) + (1−λ)f(x₂).
          </p>
        </div>
        <div className="flex rounded-md border border-hairline overflow-hidden text-xs">
          <button
            type="button"
            onClick={() => setMode("convex")}
            className={`px-3 py-1 font-semibold ${
              mode === "convex"
                ? "bg-[#5eead4] text-slate-950"
                : "bg-surface text-muted hover:text-ink"
            }`}
          >
            Convex
          </button>
          <button
            type="button"
            onClick={() => setMode("nonconvex")}
            className={`px-3 py-1 font-semibold ${
              mode === "nonconvex"
                ? "bg-[#5eead4] text-slate-950"
                : "bg-surface text-muted hover:text-ink"
            }`}
          >
            Nonconvex
          </button>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_210px] items-center">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[440px] mx-auto">
          <line
            x1={sx(xMin)}
            y1={sy(0)}
            x2={sx(xMax)}
            y2={sy(0)}
            stroke="currentColor"
            strokeOpacity={0.3}
          />
          <path
            d={path}
            fill="none"
            stroke="#1e3a5f"
            className="dark:stroke-sky-400"
            strokeWidth={2.2}
          />
          {/* Chord */}
          <line
            x1={sx(x1)}
            y1={sy(y1)}
            x2={sx(x2)}
            y2={sy(y2)}
            stroke="#b45309"
            strokeWidth={2}
            strokeDasharray="5 3"
          />
          <line
            x1={sx(xMix)}
            y1={sy(yActual)}
            x2={sx(xMix)}
            y2={sy(yChord)}
            stroke={satisfiesJensen ? "#15803d" : "#b91c1c"}
            strokeWidth={2}
          />
          <circle cx={sx(x1)} cy={sy(y1)} r={4} fill="#b45309" />
          <text x={sx(x1)} y={sy(y1) - 7} textAnchor="middle" className="fill-ink text-[9px] font-mono">
            x₁
          </text>
          <circle cx={sx(x2)} cy={sy(y2)} r={4} fill="#b45309" />
          <text x={sx(x2)} y={sy(y2) - 7} textAnchor="middle" className="fill-ink text-[9px] font-mono">
            x₂
          </text>
          <circle cx={sx(xMix)} cy={sy(yChord)} r={4.5} fill="#b45309" />
          <circle
            cx={sx(xMix)}
            cy={sy(yActual)}
            r={4.5}
            fill={satisfiesJensen ? "#15803d" : "#b91c1c"}
          />
          <text x={sx(xMix)} y={sy(0) + 12} textAnchor="middle" className="fill-muted text-[9px] font-mono">
            x_λ
          </text>
        </svg>

        <div className="space-y-3 text-xs">
          <div>
            <div className="font-medium text-ink mb-1">
              Convex combination λ = {lambda.toFixed(2)}
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={lambda}
              onChange={(e) => setLambda(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div className="rounded border border-hairline bg-[var(--bg-subtle)]/60 p-2.5 font-mono text-[11px] space-y-1">
            <div>f(x_λ) = {yActual.toFixed(2)}</div>
            <div>Chord = {yChord.toFixed(2)}</div>
            <div
              className={
                satisfiesJensen
                  ? mode === "convex"
                    ? "text-emerald-700 dark:text-emerald-400 font-semibold"
                    : "text-amber-800 dark:text-amber-300 font-semibold"
                  : "text-rose-700 dark:text-rose-400 font-semibold"
              }
            >
              {satisfiesJensen
                ? mode === "convex"
                  ? "✓ Chord lies above curve (holds for all λ)"
                  : "Chord sits above at this λ, but fails around λ ≈ 0.50 — still nonconvex!"
                : "✗ Chord dips below curve (nonconvex)!"}
            </div>
          </div>
          <div className="text-[11px] text-muted space-y-0.5">
            <div><span className="inline-block w-3 h-0.5 bg-[#b45309] mr-1.5 align-middle" />Secant chord</div>
            <div><span className="inline-block w-3 h-0.5 bg-[#1e3a5f] dark:bg-sky-400 mr-1.5 align-middle" />Objective curve f(x)</div>
          </div>
        </div>
      </div>
    </div>
  );
}

