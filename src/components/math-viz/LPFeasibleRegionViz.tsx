"use client";

import React, { useMemo, useState } from "react";

interface Point {
  x: number;
  y: number;
}

export function LPFeasibleRegionViz() {
  // Model: max c1*x1 + c2*x2
  // s.t. 2*x1 + x2 <= b1  (Labor)
  //      x1 + 2*x2 <= b2  (Machine)
  //      x1, x2 >= 0
  const [b1, setB1] = useState(10);
  const [b2, setB2] = useState(11);
  const [c1, setC1] = useState(40);
  const [c2, setC2] = useState(30);

  const { vertices, optimal, maxZ } = useMemo(() => {
    const candidates: Point[] = [
      { x: 0, y: 0 },
      { x: b1 / 2, y: 0 },
      { x: 0, y: b1 },
      { x: b2, y: 0 },
      { x: 0, y: b2 / 2 },
      // Intersection of 2x + y = b1 and x + 2y = b2:
      // x = (2*b1 - b2)/3, y = (2*b2 - b1)/3
      { x: (2 * b1 - b2) / 3, y: (2 * b2 - b1) / 3 },
    ];

    const eps = 1e-9;
    const feasible = candidates.filter(
      (p) =>
        p.x >= -eps &&
        p.y >= -eps &&
        2 * p.x + p.y <= b1 + eps &&
        p.x + 2 * p.y <= b2 + eps
    );

    // Deduplicate and sort counter-clockwise around centroid
    const unique: Point[] = [];
    for (const p of feasible) {
      if (!unique.some((u) => Math.hypot(u.x - p.x, u.y - p.y) < 1e-5)) {
        unique.push({ x: Math.max(0, p.x), y: Math.max(0, p.y) });
      }
    }

    const cx = unique.reduce((s, p) => s + p.x, 0) / Math.max(1, unique.length);
    const cy = unique.reduce((s, p) => s + p.y, 0) / Math.max(1, unique.length);
    unique.sort(
      (a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx)
    );

    let best = unique[0] || { x: 0, y: 0 };
    let bestZ = -Infinity;
    for (const p of unique) {
      const z = c1 * p.x + c2 * p.y;
      if (z > bestZ) {
        bestZ = z;
        best = p;
      }
    }

    return { vertices: unique, optimal: best, maxZ: bestZ };
  }, [b1, b2, c1, c2]);

  const maxCoord = 14;
  const width = 420;
  const height = 320;
  const pad = 42;
  const sx = (x: number) => pad + (x / maxCoord) * (width - 2 * pad);
  const sy = (y: number) => height - pad - (y / maxCoord) * (height - 2 * pad);

  const polygonPoints = vertices.map((p) => `${sx(p.x)},${sy(p.y)}`).join(" ");

  // Iso-profit line c1*x + c2*y = maxZ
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
  }, [c1, c2, maxZ]);

  return (
    <div className="my-7 rounded-xl border border-hairline bg-surface p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
        <div>
          <h4 className="text-sm font-semibold text-ink">
            Interactive LP Feasible Region &amp; Iso-Profit Explorer
          </h4>
          <p className="text-xs text-muted">
            Adjust resource limits and profit weights to see how the feasible polytope and optimal vertex shift.
          </p>
        </div>
        <div className="rounded-md bg-[var(--bg-subtle)] px-3 py-1.5 font-mono text-xs text-ink">
          x* = ({optimal.x.toFixed(2)}, {optimal.y.toFixed(2)}) · Z* ={" "}
          {maxZ.toFixed(1)}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_220px] items-center">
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
            {/* Grid lines */}
            {[0, 2, 4, 6, 8, 10, 12, 14].map((v) => (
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
                  x={sx(0) - 10}
                  y={sy(v) + 3}
                  textAnchor="end"
                  className="fill-muted text-[10px] font-mono"
                >
                  {v}
                </text>
              </g>
            ))}

            {/* Axes */}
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
              x={sx(maxCoord) - 4}
              y={sy(0) - 6}
              textAnchor="end"
              className="fill-ink text-[11px] font-semibold"
            >
              x₁
            </text>
            <text
              x={sx(0) + 8}
              y={sy(maxCoord) + 10}
              className="fill-ink text-[11px] font-semibold"
            >
              x₂
            </text>

            <g clipPath="url(#lp-plot-clip)">
              {/* Feasible polygon */}
              {vertices.length >= 3 && (
                <polygon
                  points={polygonPoints}
                  className="fill-sky-500/20 stroke-sky-600 dark:stroke-sky-400"
                  strokeWidth={2}
                />
              )}

              {/* Constraint lines */}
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

              {/* Iso-profit line */}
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
            </g>

            {/* Vertices */}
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

            {/* Optimal Vertex */}
            <circle
              cx={sx(optimal.x)}
              cy={sy(optimal.y)}
              r={6}
              fill="#15803d"
              stroke="#ffffff"
              strokeWidth={2}
            />
          </svg>
        </div>

        <div className="space-y-3.5 text-xs">
          <div>
            <div className="flex justify-between font-medium text-ink mb-1">
              <span>Resource 1 RHS (b₁): 2x₁ + x₂ ≤ {b1}</span>
            </div>
            <input
              type="range"
              min={4}
              max={14}
              step={1}
              value={b1}
              onChange={(e) => setB1(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div>
            <div className="flex justify-between font-medium text-ink mb-1">
              <span>Resource 2 RHS (b₂): x₁ + 2x₂ ≤ {b2}</span>
            </div>
            <input
              type="range"
              min={4}
              max={14}
              step={1}
              value={b2}
              onChange={(e) => setB2(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div>
            <div className="flex justify-between font-medium text-ink mb-1">
              <span>Profit c₁: ${c1}</span>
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
              <span>Profit c₂: ${c2}</span>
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
          <div className="rounded border border-hairline bg-[var(--bg-subtle)]/60 p-2.5 text-[11px] text-muted space-y-1">
            <div><span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-700 mr-1.5 align-middle" />Optimal vertex &amp; iso-profit line</div>
            <div><span className="inline-block w-2.5 h-0.5 bg-[#1e3a5f] mr-1.5 align-middle" />Resource 1 (2x₁ + x₂ ≤ b₁)</div>
            <div><span className="inline-block w-2.5 h-0.5 bg-[#b45309] mr-1.5 align-middle" />Resource 2 (x₁ + 2x₂ ≤ b₂)</div>
          </div>
        </div>
      </div>
    </div>
  );
}

