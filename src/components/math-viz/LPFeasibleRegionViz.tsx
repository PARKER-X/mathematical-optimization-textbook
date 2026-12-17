"use client";

import React, { useMemo, useState } from "react";
import { solveWorkshopExact } from "@/data/optSaasProject";

interface Point {
  x: number;
  y: number;
}

const LP_PRESETS = [
  { label: "Workshop Baseline (100h, 80h)", b1: 100, b2: 80, c1: 40, c2: 50 },
  { label: "Small Scale (10.5h, 11h)", b1: 10.5, b2: 11, c1: 40, c2: 30 },
  { label: "Tied Edge (Alternative Optima)", b1: 100, b2: 80, c1: 40, c2: 20 },
  { label: "Degenerate Corner (8h, 16h)", b1: 8, b2: 16, c1: 40, c2: 50 },
];

export function LPFeasibleRegionViz() {
  const [b1, setB1] = useState(100);
  const [b2, setB2] = useState(80);
  const [c1, setC1] = useState(40);
  const [c2, setC2] = useState(50);

  const solved = useMemo(
    () =>
      solveWorkshopExact({
        machining_hours: b1,
        assembly_hours: b2,
        profit_valve: c1,
        profit_pump: c2,
        integer_only: false,
      }),
    [b1, b2, c1, c2]
  );

  const { vertices, optimalPoints, maxZ } = useMemo(() => {
    const candidates: Point[] = [
      { x: 0, y: 0 },
      { x: b1 / 2, y: 0 },
      { x: 0, y: b1 },
      { x: b2, y: 0 },
      { x: 0, y: b2 / 2 },
      { x: (2 * b1 - b2) / 3, y: (2 * b2 - b1) / 3 },
    ];

    const scale = Math.max(1, b1, b2);
    const eps = 1e-9 * scale;
    const feasible = candidates.filter(
      (p) =>
        p.x >= -eps &&
        p.y >= -eps &&
        2 * p.x + p.y <= b1 + eps &&
        p.x + 2 * p.y <= b2 + eps
    );

    const unique: Point[] = [];
    for (const p of feasible) {
      if (!unique.some((u) => Math.hypot(u.x - p.x, u.y - p.y) < 1e-5 * scale)) {
        unique.push({ x: Math.max(0, p.x), y: Math.max(0, p.y) });
      }
    }

    const cx = unique.reduce((s, p) => s + p.x, 0) / Math.max(1, unique.length);
    const cy = unique.reduce((s, p) => s + p.y, 0) / Math.max(1, unique.length);
    unique.sort(
      (a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx)
    );

    let bestZ = -Infinity;
    for (const p of unique) {
      const z = c1 * p.x + c2 * p.y;
      if (z > bestZ) bestZ = z;
    }
    const tied = unique.filter(
      (p) => Math.abs(c1 * p.x + c2 * p.y - bestZ) <= 1e-5 * Math.max(1, bestZ)
    );

    return { vertices: unique, optimalPoints: tied, maxZ: bestZ };
  }, [b1, b2, c1, c2]);

  const optimal = optimalPoints[0] || { x: 0, y: 0 };
  const hasAltEdge = optimalPoints.length >= 2;
  const maxCoord = Math.max(14, Math.ceil((Math.max(b1, b2) * 1.15) / 10) * 10);
  const gridStep = maxCoord <= 20 ? 2 : 20;

  const width = 420;
  const height = 320;
  const pad = 42;
  const sx = (x: number) => pad + (x / maxCoord) * (width - 2 * pad);
  const sy = (y: number) => height - pad - (y / maxCoord) * (height - 2 * pad);

  const polygonPoints = vertices.map((p) => `${sx(p.x)},${sy(p.y)}`).join(" ");

  const isoLine = useMemo(() => {
    if (c1 === 0 && c2 === 0) return null;
    const pts: Point[] = [];
    if (c2 !== 0) {
      pts.push({ x: 0, y: maxZ / c2 });
      pts.push({ x: maxCoord, y: (maxZ - c1 * maxCoord) / c2 });
    } else {
      pts.push({ x: maxZ / c1, y: 0 });
      pts.push({ x: maxZ / c1, y: maxCoord });
    }
    return pts;
  }, [c1, c2, maxZ, maxCoord]);

  const ticks: number[] = [];
  for (let v = 0; v <= maxCoord; v += gridStep) ticks.push(v);

  const maxBound = maxCoord <= 20 ? 16 : 140;
  const stepBound = maxCoord <= 20 ? 0.5 : 5;

  return (
    <div className="my-7 rounded-xl border border-hairline bg-surface p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="text-sm font-semibold text-ink">
            Workshop LP Geometry &amp; Shadow Price Explorer
          </h4>
          <p className="text-xs text-muted">
            Choose a preset or drag Machining (<code className="font-mono">b₁</code>), Assembly (<code className="font-mono">b₂</code>), and unit profits to see feasible corners, iso-profit slope, and overtime ROI shift.
          </p>
        </div>
        <div className="rounded-md bg-[var(--bg-subtle)] px-3 py-1.5 font-mono text-xs text-ink">
          x* = ({optimal.x.toFixed(1)}, {optimal.y.toFixed(1)}) · Z* = ${maxZ.toFixed(1)}
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-1.5">
        {LP_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setB1(p.b1);
              setB2(p.b2);
              setC1(p.c1);
              setC2(p.c2);
            }}
            className="rounded border border-hairline bg-paper px-2.5 py-1 font-mono text-[11px] font-semibold text-ink hover:border-[var(--border-color)] transition-colors"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_240px] items-center">
        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full max-w-[440px] mx-auto select-none"
          >
            <defs>
              <clipPath id="lp-plot-clip">
                <rect
                  x={pad}
                  y={pad}
                  width={width - 2 * pad}
                  height={height - 2 * pad}
                />
              </clipPath>
            </defs>
            {ticks.map((v) => (
              <g key={v}>
                <line
                  x1={sx(v)}
                  y1={sy(0)}
                  x2={sx(v)}
                  y2={sy(maxCoord)}
                  stroke="currentColor"
                  strokeOpacity={0.08}
                />
                <line
                  x1={sx(0)}
                  y1={sy(v)}
                  x2={sx(maxCoord)}
                  y2={sy(v)}
                  stroke="currentColor"
                  strokeOpacity={0.08}
                />
                <text
                  x={sx(v)}
                  y={sy(0) + 15}
                  textAnchor="middle"
                  className="fill-muted text-[10px] font-mono"
                >
                  {v}
                </text>
                <text
                  x={sx(0) - 8}
                  y={sy(v) + 3}
                  textAnchor="end"
                  className="fill-muted text-[10px] font-mono"
                >
                  {v}
                </text>
              </g>
            ))}

            <line
              x1={sx(0)}
              y1={sy(0)}
              x2={sx(maxCoord)}
              y2={sy(0)}
              stroke="currentColor"
              strokeOpacity={0.4}
              strokeWidth={1.5}
            />
            <line
              x1={sx(0)}
              y1={sy(0)}
              x2={sx(0)}
              y2={sy(maxCoord)}
              stroke="currentColor"
              strokeOpacity={0.4}
              strokeWidth={1.5}
            />
            <text
              x={sx(maxCoord) - 2}
              y={sy(0) - 6}
              textAnchor="end"
              className="fill-ink text-[10px] font-semibold"
            >
              Valves (x₁)
            </text>
            <text
              x={sx(0) + 6}
              y={sy(maxCoord) + 10}
              className="fill-ink text-[10px] font-semibold"
            >
              Pumps (x₂)
            </text>

            <g clipPath="url(#lp-plot-clip)">
              {vertices.length >= 3 && (
                <polygon
                  points={polygonPoints}
                  className="fill-sky-500/20 stroke-sky-600 dark:stroke-sky-400"
                  strokeWidth={2}
                />
              )}

              <line
                x1={sx(0)}
                y1={sy(b1)}
                x2={sx(b1 / 2)}
                y2={sy(0)}
                stroke="#1e3a5f"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              <line
                x1={sx(0)}
                y1={sy(b2 / 2)}
                x2={sx(b2)}
                y2={sy(0)}
                stroke="#b45309"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />

              {isoLine && (
                <line
                  x1={sx(isoLine[0].x)}
                  y1={sy(isoLine[0].y)}
                  x2={sx(isoLine[1].x)}
                  y2={sy(isoLine[1].y)}
                  stroke="#15803d"
                  strokeWidth={2}
                />
              )}

              {hasAltEdge && (
                <line
                  x1={sx(optimalPoints[0].x)}
                  y1={sy(optimalPoints[0].y)}
                  x2={sx(optimalPoints[optimalPoints.length - 1].x)}
                  y2={sy(optimalPoints[optimalPoints.length - 1].y)}
                  stroke="#d97706"
                  strokeWidth={4}
                />
              )}
            </g>

            {vertices.map((p, i) => (
              <circle
                key={i}
                cx={sx(p.x)}
                cy={sy(p.y)}
                r={3.5}
                className="fill-paper stroke-sky-700 dark:stroke-sky-300"
                strokeWidth={1.5}
              />
            ))}

            {optimalPoints.map((pt, idx) => (
              <circle
                key={idx}
                cx={sx(pt.x)}
                cy={sy(pt.y)}
                r={6}
                fill={hasAltEdge ? "#d97706" : "#15803d"}
                stroke="#ffffff"
                strokeWidth={2}
              />
            ))}
          </svg>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <div className="flex justify-between font-medium text-ink mb-1">
              <span>CNC Machining (b₁): 2x₁ + x₂ ≤ {b1}h</span>
            </div>
            <input
              type="range"
              min={maxCoord <= 20 ? 4 : 20}
              max={maxBound}
              step={stepBound}
              value={b1}
              onChange={(e) => setB1(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div>
            <div className="flex justify-between font-medium text-ink mb-1">
              <span>Assembly Labor (b₂): x₁ + 2x₂ ≤ {b2}h</span>
            </div>
            <input
              type="range"
              min={maxCoord <= 20 ? 4 : 20}
              max={maxBound}
              step={stepBound}
              value={b2}
              onChange={(e) => setB2(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div>
            <div className="flex justify-between font-medium text-ink mb-1">
              <span>Valve Profit c₁: ${c1}/unit</span>
            </div>
            <input
              type="range"
              min={5}
              max={80}
              step={5}
              value={c1}
              onChange={(e) => setC1(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div>
            <div className="flex justify-between font-medium text-ink mb-1">
              <span>Pump Profit c₂: ${c2}/unit</span>
            </div>
            <input
              type="range"
              min={5}
              max={80}
              step={5}
              value={c2}
              onChange={(e) => setC2(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>

          <div className="rounded border border-hairline bg-[var(--bg-subtle)]/75 p-2.5 text-[11px] font-mono space-y-1">
            <div className="text-ink font-semibold">
              Shadow Prices (Marginal ROI):
            </div>
            <div className="text-muted">
              Machining y₁⁺: <strong className="text-ink">${solved.shadow_prices?.machining_usd_per_hr.toFixed(1)}/hr</strong> · Slack {solved.slack.machining.toFixed(1)}h
            </div>
            <div className="text-muted">
              Assembly y₂⁺: <strong className="text-ink">${solved.shadow_prices?.assembly_usd_per_hr.toFixed(1)}/hr</strong> · Slack {solved.slack.assembly.toFixed(1)}h
            </div>
            {hasAltEdge && (
              <div className="text-amber-700 dark:text-amber-400 font-semibold pt-0.5">
                Alternative Optima: whole highlighted edge yields ${maxZ.toFixed(1)}!
              </div>
            )}
            {solved.degenerate && (
              <div className="text-amber-700 dark:text-amber-400 font-semibold pt-0.5">
                Degenerate Corner: expansion slope y₁⁺=${solved.directional_duals?.machining_plus} vs cut y₁⁻=${solved.directional_duals?.machining_minus}.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
