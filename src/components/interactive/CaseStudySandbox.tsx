"use client";

import React, { useMemo, useState } from "react";

type SandboxMode =
  | "production"
  | "facility"
  | "inventory"
  | "portfolio"
  | "ad_budget";

interface CaseStudySandboxProps {
  mode: SandboxMode;
}

export function CaseStudySandbox({ mode }: CaseStudySandboxProps) {
  // --- MODE 1: Production MILP ---
  const [cncCap, setCncCap] = useState(120);
  const [manifoldSetup, setManifoldSetup] = useState(450);
  const [valveMargin, setValveMargin] = useState(40);

  const prodResult = useMemo(() => {
    // 3 products: Valves (V), Pumps (P), Manifolds (M)
    // Enumerate exact feasible integer combinations for small synthetic dataset
    // Constraints: CNC <= cncCap, HeatTreat <= 90, Assembly <= 100
    // Usage: CNC=(2,1,3), HT=(1,1.5,2), Asm=(1,2,2.5)
    // Setup hrs: CNC=(4,3,6), HT=(1,1,2), Asm=(1,1,2)
    // Bounds if active: V in [10, 45], P in [10, 40], M in [5, 25]
    let best = { v: 0, p: 0, m: 0, yv: 0, yp: 0, ym: 0, net: 0, cncUsed: 0 };
    for (const yv of [0, 1]) {
      for (const yp of [0, 1]) {
        for (const ym of [0, 1]) {
          const vMin = yv ? 10 : 0;
          const vMax = yv ? 45 : 0;
          const pMin = yp ? 10 : 0;
          const pMax = yp ? 40 : 0;
          const mMin = ym ? 5 : 0;
          const mMax = ym ? 25 : 0;
          for (let v = vMin; v <= vMax; v++) {
            for (let p = pMin; p <= pMax; p++) {
              const remCnc = cncCap - (4 * yv + 3 * yp + 6 * ym + 2 * v + p);
              const remHt = 90 - (1 * yv + 1 * yp + 2 * ym + v + 1.5 * p);
              const remAsm = 100 - (1 * yv + 1 * yp + 2 * ym + v + 2 * p);
              if (remCnc < 0 || remHt < 0 || remAsm < 0) continue;
              const mCap = Math.min(
                mMax,
                Math.floor(remCnc / 3),
                Math.floor(remHt / 2),
                Math.floor(remAsm / 2.5)
              );
              if (mCap < mMin) continue;
              const m = mCap;
              const net =
                valveMargin * v +
                50 * p +
                75 * m -
                (200 * yv + 150 * yp + manifoldSetup * ym);
              if (net > best.net) {
                best = {
                  v,
                  p,
                  m,
                  yv,
                  yp,
                  ym,
                  net,
                  cncUsed: 4 * yv + 3 * yp + 6 * ym + 2 * v + p + 3 * m,
                };
              }
            }
          }
        }
      }
    }
    return best;
  }, [cncCap, manifoldSetup, valveMargin]);

  // --- MODE 2: Facility Location MILP (Exact Bipartite Min-Cost Flow Subproblem) ---
  const [demandScale, setDemandScale] = useState(1.0);
  const [northFixed, setNorthFixed] = useState(50000);

  const facResult = useMemo(() => {
    const warehouses = [
      { id: "North", fixed: northFixed, cap: 1200, costs: [4, 6, 9, 7] },
      { id: "South", fixed: 42000, cap: 1000, costs: [8, 5, 3, 6] },
      { id: "Central", fixed: 48000, cap: 1100, costs: [5, 4, 5, 4] },
    ];
    const demands = [400, 550, 350, 450].map((d) => Math.round(d * demandScale));
    const totalDemand = demands.reduce((a, b) => a + b, 0);

    const solveMinCostTransport = (openIdx: number[]): number => {
      const m = openIdx.length;
      const n = demands.length;
      const source = 0;
      const sink = 1 + m + n;
      const totalNodes = sink + 1;
      interface Edge {
        to: number;
        rev: number;
        cap: number;
        cost: number;
      }
      const graph: Edge[][] = Array.from({ length: totalNodes }, () => []);
      const addEdge = (u: number, v: number, cap: number, cost: number) => {
        graph[u].push({ to: v, rev: graph[v].length, cap, cost });
        graph[v].push({ to: u, rev: graph[u].length - 1, cap: 0, cost: -cost });
      };

      for (let wi = 0; wi < m; wi++) {
        const wNode = 1 + wi;
        const wOrig = warehouses[openIdx[wi]];
        addEdge(source, wNode, wOrig.cap, 0);
        for (let ci = 0; ci < n; ci++) {
          const cNode = 1 + m + ci;
          addEdge(wNode, cNode, demands[ci], wOrig.costs[ci]);
        }
      }
      for (let ci = 0; ci < n; ci++) {
        addEdge(1 + m + ci, sink, demands[ci], 0);
      }

      let flow = 0;
      let totalCost = 0;
      while (flow < totalDemand) {
        const dist = new Array(totalNodes).fill(Infinity);
        const parentNode = new Array(totalNodes).fill(-1);
        const parentEdge = new Array(totalNodes).fill(-1);
        const inQueue = new Array(totalNodes).fill(false);
        dist[source] = 0;
        const queue: number[] = [source];
        inQueue[source] = true;

        for (let head = 0; head < queue.length; head++) {
          const u = queue[head];
          inQueue[u] = false;
          for (let ei = 0; ei < graph[u].length; ei++) {
            const e = graph[u][ei];
            if (e.cap > 0 && dist[u] + e.cost < dist[e.to] - 1e-9) {
              dist[e.to] = dist[u] + e.cost;
              parentNode[e.to] = u;
              parentEdge[e.to] = ei;
              if (!inQueue[e.to]) {
                queue.push(e.to);
                inQueue[e.to] = true;
              }
            }
          }
        }
        if (dist[sink] === Infinity) return Infinity;

        let push = totalDemand - flow;
        for (let v = sink; v !== source; v = parentNode[v]) {
          const u = parentNode[v];
          push = Math.min(push, graph[u][parentEdge[v]].cap);
        }
        for (let v = sink; v !== source; v = parentNode[v]) {
          const u = parentNode[v];
          const e = graph[u][parentEdge[v]];
          e.cap -= push;
          graph[v][e.rev].cap += push;
          totalCost += push * e.cost;
        }
        flow += push;
      }
      return totalCost;
    };

    let best = {
      open: [] as string[],
      fixedCost: 0,
      shipCost: 0,
      total: Infinity,
      feasible: false,
    };

    for (let mask = 1; mask < 8; mask++) {
      const openIdx = [0, 1, 2].filter((i) => (mask & (1 << i)) !== 0);
      const totalCap = openIdx.reduce((s, i) => s + warehouses[i].cap, 0);
      if (totalCap < totalDemand) continue;

      const fixedCost = openIdx.reduce((s, i) => s + warehouses[i].fixed, 0);
      const shipCost = solveMinCostTransport(openIdx);
      const total = fixedCost + shipCost;
      if (total < best.total) {
        best = {
          open: openIdx.map((i) => warehouses[i].id),
          fixedCost,
          shipCost,
          total,
          feasible: true,
        };
      }
    }
    return { ...best, totalDemand };
  }, [demandScale, northFixed]);

  // --- MODE 3: Multi-Period Inventory (Exact Lot-Sizing MILP) ---
  const [initInv, setInitInv] = useState(160);
  const [safetyStock, setSafetyStock] = useState(30);
  const [orderFee, setOrderFee] = useState(250);

  const invResult = useMemo(() => {
    // 4 weeks, demand [120, 180, 150, 200], lead_time = 1, MOQ = 80, maxOrder = 400
    const d = [120, 180, 150, 200];
    const i1 = initInv - d[0];
    if (i1 < safetyStock) {
      return {
        feasible: false,
        reason: `Week 1 ending inventory (${i1}) drops below safety stock (${safetyStock}) because lead_time = 1 prevents Week 1 arrivals!`,
        weeks: [] as { w: number; q: number; inv: number }[],
        totalCost: 0,
      };
    }

    let best = { totalCost: Infinity, weeks: [] as { w: number; q: number; inv: number }[] };

    // Because marginal cost decreases strictly with period (16.5 > 15.0 > 13.5),
    // for any fixed order pattern (z1, z2, z3) in {0,1}^3 the optimal q_t is the
    // tightest lower bound forced by downstream safety stock & 400-unit order caps.
    for (const z1 of [0, 1]) {
      for (const z2 of [0, 1]) {
        for (const z3 of [0, 1]) {
          const q1 =
            z1 === 0
              ? 0
              : Math.max(
                  80,
                  d[1] + safetyStock - i1,
                  d[1] + d[2] + safetyStock - i1 - 400 * z2,
                  d[1] + d[2] + d[3] + safetyStock - i1 - 400 * z2 - 400 * z3
                );
          if (q1 > 400) continue;
          const i2 = i1 + q1 - d[1];
          if (i2 < safetyStock) continue;

          const q2 =
            z2 === 0
              ? 0
              : Math.max(
                  80,
                  d[2] + safetyStock - i2,
                  d[2] + d[3] + safetyStock - i2 - 400 * z3
                );
          if (q2 > 400) continue;
          const i3 = i2 + q2 - d[2];
          if (i3 < safetyStock) continue;

          const q3 = z3 === 0 ? 0 : Math.max(80, d[3] + safetyStock - i3);
          if (q3 > 400) continue;
          const i4 = i3 + q3 - d[3];
          if (i4 < safetyStock) continue;

          const fixedCost = orderFee * (z1 + z2 + z3);
          const purchCost = 12 * (q1 + q2 + q3);
          const holdCost = 1.5 * (i1 + i2 + i3 + i4);
          const totalCost = fixedCost + purchCost + holdCost;
          if (totalCost < best.totalCost) {
            best = {
              totalCost,
              weeks: [
                { w: 1, q: q1, inv: i1 },
                { w: 2, q: q2, inv: i2 },
                { w: 3, q: q3, inv: i3 },
                { w: 4, q: 0, inv: i4 },
              ],
            };
          }
        }
      }
    }

    return {
      feasible: best.totalCost < Infinity,
      reason: "",
      weeks: best.weeks,
      totalCost: best.totalCost,
    };
  }, [initInv, safetyStock, orderFee]);

  // --- MODE 4: Markowitz Portfolio QP (Exact Continuous Active-Set KKT Solver) ---
  const [targetRet, setTargetRet] = useState(0.11);
  const [maxWeight, setMaxWeight] = useState(0.6);

  const portResult = useMemo(() => {
    const mu = [0.07, 0.11, 0.14, 0.18];
    const Sigma = [
      [0.015, 0.003, 0.002, 0.001],
      [0.003, 0.035, 0.01, 0.008],
      [0.002, 0.01, 0.06, 0.02],
      [0.001, 0.008, 0.02, 0.095],
    ];

    const solveLinear = (A: number[][], b: number[]): number[] | null => {
      const n = b.length;
      const M = A.map((row, idx) => [...row, b[idx]]);
      for (let col = 0; col < n; col++) {
        let piv = col;
        for (let r = col + 1; r < n; r++) {
          if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
        }
        if (Math.abs(M[piv][col]) < 1e-12) return null;
        [M[col], M[piv]] = [M[piv], M[col]];
        const div = M[col][col];
        for (let j = col; j <= n; j++) M[col][j] /= div;
        for (let r = 0; r < n; r++) {
          if (r === col) continue;
          const factor = M[r][col];
          for (let j = col; j <= n; j++) M[r][j] -= factor * M[col][j];
        }
      }
      return M.map((row) => row[n]);
    };

    let bestVar = Infinity;
    let bestW = [0.25, 0.25, 0.25, 0.25];

    // Enumerate active sets: state[i] in {0 (w=0), 1 (w=maxWeight), 2 (free)}
    for (let code = 0; code < 81; code++) {
      let tmp = code;
      const states: number[] = [];
      const freeIdx: number[] = [];
      const fixedW = [0, 0, 0, 0];
      for (let i = 0; i < 4; i++) {
        const s = tmp % 3;
        tmp = Math.floor(tmp / 3);
        states.push(s);
        if (s === 0) fixedW[i] = 0;
        else if (s === 1) fixedW[i] = maxWeight;
        else freeIdx.push(i);
      }

      for (const bindRet of [false, true]) {
        const nf = freeIdx.length;
        const eqCount = bindRet ? 2 : 1;
        if (nf === 0 && bindRet) continue;

        let wCand: number[] | null = null;
        if (nf === 0) {
          wCand = [...fixedW];
        } else {
          // KKT system over free variables w_F and Lagrange multipliers (nu, lambda?)
          const dim = nf + eqCount;
          const A = Array.from({ length: dim }, () => new Array(dim).fill(0));
          const b = new Array(dim).fill(0);

          let fixedSum = 0;
          let fixedRet = 0;
          for (let i = 0; i < 4; i++) {
            if (states[i] !== 2) {
              fixedSum += fixedW[i];
              fixedRet += mu[i] * fixedW[i];
            }
          }

          for (let r = 0; r < nf; r++) {
            const ir = freeIdx[r];
            for (let c = 0; c < nf; c++) {
              A[r][c] = Sigma[ir][freeIdx[c]];
            }
            let rhs = 0;
            for (let i = 0; i < 4; i++) {
              if (states[i] !== 2) rhs -= Sigma[ir][i] * fixedW[i];
            }
            b[r] = rhs;

            // Equality 1: sum(w) = 1
            A[r][nf] = 1;
            A[nf][r] = 1;
            // Equality 2: mu^T w = targetRet
            if (bindRet) {
              A[r][nf + 1] = mu[ir];
              A[nf + 1][r] = mu[ir];
            }
          }
          b[nf] = 1 - fixedSum;
          if (bindRet) b[nf + 1] = targetRet - fixedRet;

          const sol = solveLinear(A, b);
          if (!sol) continue;
          wCand = [...fixedW];
          for (let r = 0; r < nf; r++) wCand[freeIdx[r]] = sol[r];
        }

        const sumW = wCand.reduce((s, v) => s + v, 0);
        const retW = wCand.reduce((s, v, i) => s + v * mu[i], 0);
        if (Math.abs(sumW - 1) > 1e-7) continue;
        if (retW < targetRet - 1e-7) continue;
        if (wCand.some((wi) => wi < -1e-7 || wi > maxWeight + 1e-7)) continue;

        const cleanW = wCand.map((wi) => (Math.abs(wi) < 1e-8 ? 0 : wi));
        let variance = 0;
        for (let i = 0; i < 4; i++) {
          for (let j = 0; j < 4; j++) {
            variance += cleanW[i] * Sigma[i][j] * cleanW[j];
          }
        }
        if (variance < bestVar) {
          bestVar = variance;
          bestW = cleanW;
        }
      }
    }

    const retActual = bestW.reduce((s, wi, i) => s + wi * mu[i], 0);
    return {
      feasible: bestVar < Infinity,
      weights: bestW,
      std: bestVar < Infinity ? Math.sqrt(Math.max(0, bestVar)) : 0,
      ret: retActual,
    };
  }, [targetRet, maxWeight]);

  // --- MODE 5: KKT Water-Filling Ad Budget ---
  const [adBudget, setAdBudget] = useState(200);

  const adResult = useMemo(() => {
    const alpha = [120, 90, 150];
    const beta = [0.02, 0.05, 0.01];
    // x_k(mu) = max(0, alpha_k / mu - 1 / beta_k)
    // Bisection on mu in (1e-4, 10) so sum x_k(mu) == adBudget
    let lo = 1e-4;
    let hi = 10.0;
    for (let iter = 0; iter < 60; iter++) {
      const mid = (lo + hi) / 2;
      const sumX = alpha.reduce(
        (s, a, k) => s + Math.max(0, a / mid - 1 / beta[k]),
        0
      );
      if (sumX > adBudget) lo = mid;
      else hi = mid;
    }
    const muStar = (lo + hi) / 2;
    const x = alpha.map((a, k) => Math.max(0, a / muStar - 1 / beta[k]));
    const conv = alpha.reduce(
      (s, a, k) => s + a * Math.log(1 + beta[k] * x[k]),
      0
    );
    return { x, muStar, conv };
  }, [adBudget]);

  return (
    <div className="not-prose brutal-card my-7 p-5 space-y-4">
      {mode === "production" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
            <div>
              <h4 className="font-serif text-base font-bold text-ink">
                Interactive Case Study 1 Simulator: Manufacturing MILP
              </h4>
              <p className="text-xs text-muted">
                Adjust CNC capacity, Manifold setup fee, and Valve profit to watch discrete setups y ∈ &#123;0,1&#125;³ and batch quantities update live.
              </p>
            </div>
            <span className="rounded border border-[var(--border-color)] bg-[#5eead4] px-2.5 py-1 font-mono text-xs font-bold text-slate-950">
              Net Profit: ${prodResult.net}
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-3 text-xs font-mono">
            <label>
              <div>CNC Capacity: {cncCap} hr</div>
              <input type="range" min={60} max={180} step={5} value={cncCap} onChange={(e) => setCncCap(Number(e.target.value))} className="w-full accent-accent mt-1" />
            </label>
            <label>
              <div>Manifold Setup Fee: ${manifoldSetup}</div>
              <input type="range" min={100} max={1200} step={50} value={manifoldSetup} onChange={(e) => setManifoldSetup(Number(e.target.value))} className="w-full accent-accent mt-1" />
            </label>
            <label>
              <div>Valve Margin: ${valveMargin}/u</div>
              <input type="range" min={20} max={70} step={5} value={valveMargin} onChange={(e) => setValveMargin(Number(e.target.value))} className="w-full accent-accent mt-1" />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-4 font-mono text-xs">
            <div className="rounded border border-hairline bg-paper/70 p-2.5">Valves: <strong>{prodResult.v}</strong> (active={prodResult.yv})</div>
            <div className="rounded border border-hairline bg-paper/70 p-2.5">Pumps: <strong>{prodResult.p}</strong> (active={prodResult.yp})</div>
            <div className="rounded border border-hairline bg-paper/70 p-2.5">Manifolds: <strong>{prodResult.m}</strong> (active={prodResult.ym})</div>
            <div className="rounded border border-hairline bg-paper/70 p-2.5">CNC Used: <strong>{prodResult.cncUsed}/{cncCap}h</strong></div>
          </div>
        </>
      )}

      {mode === "facility" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
            <div>
              <h4 className="font-serif text-base font-bold text-ink">
                Interactive Case Study 2 Simulator: Facility Location MILP
              </h4>
              <p className="text-xs text-muted">
                Scale customer demand or North warehouse lease cost to watch optimal depot selection flip.
              </p>
            </div>
            <span className="rounded border border-[var(--border-color)] bg-[#86efac] px-2.5 py-1 font-mono text-xs font-bold text-slate-950">
              {facResult.feasible ? `Min Cost: $${facResult.total.toLocaleString()}` : "Infeasible"}
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-2 text-xs font-mono">
            <label>
              <div>Demand Scale: {(demandScale * 100).toFixed(0)}% (Total: {facResult.totalDemand} units)</div>
              <input type="range" min={0.5} max={1.7} step={0.1} value={demandScale} onChange={(e) => setDemandScale(Number(e.target.value))} className="w-full accent-accent mt-1" />
            </label>
            <label>
              <div>North Fixed Lease: ${northFixed.toLocaleString()}</div>
              <input type="range" min={25000} max={85000} step={5000} value={northFixed} onChange={(e) => setNorthFixed(Number(e.target.value))} className="w-full accent-accent mt-1" />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 font-mono text-xs">
            <div className="rounded border border-hairline bg-paper/70 p-2.5">Open Depots: <strong>{facResult.open.join(", ") || "None"}</strong></div>
            <div className="rounded border border-hairline bg-paper/70 p-2.5">Fixed Lease: <strong>${facResult.fixedCost.toLocaleString()}</strong></div>
            <div className="rounded border border-hairline bg-paper/70 p-2.5">Freight Cost: <strong>${facResult.shipCost.toLocaleString()}</strong></div>
          </div>
        </>
      )}

      {mode === "inventory" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
            <div>
              <h4 className="font-serif text-base font-bold text-ink">
                Interactive Project C Simulator: Multi-Period Inventory MILP
              </h4>
              <p className="text-xs text-muted">
                Tune initial inventory I₀, safety stock, and fixed order fee (with lead_time = 1 week, MOQ = 80).
              </p>
            </div>
            <span className={`rounded border border-[var(--border-color)] px-2.5 py-1 font-mono text-xs font-bold text-slate-950 ${invResult.feasible ? "bg-[#5eead4]" : "bg-[#fca5a5]"}`}>
              {invResult.feasible ? `Total Cost: $${invResult.totalCost.toFixed(0)}` : "Infeasible"}
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-3 text-xs font-mono">
            <label>
              <div>Initial Inventory I₀: {initInv}</div>
              <input type="range" min={120} max={300} step={10} value={initInv} onChange={(e) => setInitInv(Number(e.target.value))} className="w-full accent-accent mt-1" />
            </label>
            <label>
              <div>Safety Stock: {safetyStock}</div>
              <input type="range" min={0} max={80} step={5} value={safetyStock} onChange={(e) => setSafetyStock(Number(e.target.value))} className="w-full accent-accent mt-1" />
            </label>
            <label>
              <div>Fixed Order Fee: ${orderFee}</div>
              <input type="range" min={50} max={800} step={50} value={orderFee} onChange={(e) => setOrderFee(Number(e.target.value))} className="w-full accent-accent mt-1" />
            </label>
          </div>
          {!invResult.feasible ? (
            <div className="rounded border border-rose-700 bg-rose-200/50 dark:bg-rose-950/40 p-3 font-mono text-xs text-ink">
              {invResult.reason}
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-4 font-mono text-xs">
              {invResult.weeks.map((wk) => (
                <div key={wk.w} className="rounded border border-hairline bg-paper/70 p-2.5">
                  <div className="font-bold text-ink">Week {wk.w}</div>
                  <div>Order q={wk.q}</div>
                  <div className="text-muted">End Inv I={wk.inv}</div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {mode === "portfolio" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
            <div>
              <h4 className="font-serif text-base font-bold text-ink">
                Interactive Case Study 7 Simulator: Markowitz Efficient Frontier (QP)
              </h4>
              <p className="text-xs text-muted">
                Adjust minimum target return and single-asset concentration cap across 4 assets (7%, 11%, 14%, 18% mean returns).
              </p>
            </div>
            <span className="rounded border border-[var(--border-color)] bg-[#93c5fd] px-2.5 py-1 font-mono text-xs font-bold text-slate-950">
              {portResult.feasible ? `Min Risk (Std): ${(portResult.std * 100).toFixed(2)}%` : "Infeasible"}
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-2 text-xs font-mono">
            <label>
              <div>Target Return R_min: {(targetRet * 100).toFixed(1)}%</div>
              <input type="range" min={0.07} max={0.17} step={0.005} value={targetRet} onChange={(e) => setTargetRet(Number(e.target.value))} className="w-full accent-accent mt-1" />
            </label>
            <label>
              <div>Max Single-Asset Weight: {(maxWeight * 100).toFixed(0)}%</div>
              <input type="range" min={0.3} max={1.0} step={0.05} value={maxWeight} onChange={(e) => setMaxWeight(Number(e.target.value))} className="w-full accent-accent mt-1" />
            </label>
          </div>
          {portResult.feasible ? (
            <div className="grid gap-2.5 sm:grid-cols-4 font-mono text-xs">
              {(() => {
                const raw = portResult.weights.map((w) => w * 100);
                const floors = raw.map((v) => Math.floor(v));
                let rem = 100 - floors.reduce((a, b) => a + b, 0);
                const order = raw
                  .map((v, i) => ({ frac: v - floors[i], i }))
                  .sort((a, b) => b.frac - a.frac);
                for (let k = 0; k < rem && k < order.length; k++) {
                  floors[order[k].i] += 1;
                }
                return ["Bonds (7%)", "Value (11%)", "Growth (14%)", "Tech (18%)"].map((name, i) => (
                  <div key={name} className="rounded border border-hairline bg-paper/70 p-2.5">
                    <div className="text-[10px] text-muted">{name}</div>
                    <div className="font-bold text-ink mt-0.5">{floors[i]}%</div>
                  </div>
                ));
              })()}
            </div>
          ) : (
            <div className="rounded border border-rose-700 bg-rose-200/50 p-3 font-mono text-xs text-ink">
              Target return exceeds maximum achievable return under {Math.round(maxWeight * 100)}% asset cap!
            </div>
          )}
        </>
      )}

      {mode === "ad_budget" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
            <div>
              <h4 className="font-serif text-base font-bold text-ink">
                Interactive Case Study 9 Simulator: KKT Ad-Spend Water-Filling (NLP)
              </h4>
              <p className="text-xs text-muted">
                Drag total marketing budget B ($k) to watch KKT water-filling equalize marginal conversions per dollar across 3 channels!
              </p>
            </div>
            <span className="rounded border border-[var(--border-color)] bg-[#f9a8d4] px-2.5 py-1 font-mono text-xs font-bold text-slate-950">
              Conversions: {adResult.conv.toFixed(1)}
            </span>
          </div>
          <div className="space-y-1.5 text-xs font-mono">
            <div className="flex justify-between text-ink font-semibold">
              <span>Marketing Budget B = ${adBudget}k</span>
              <span>KKT Shadow Price μ* = {adResult.muStar.toFixed(3)} conv / $1k</span>
            </div>
            <input type="range" min={20} max={400} step={10} value={adBudget} onChange={(e) => setAdBudget(Number(e.target.value))} className="w-full accent-accent" />
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3 font-mono text-xs">
            {["Channel 1 (α=120, β=0.02)", "Channel 2 (α=90, β=0.05)", "Channel 3 (α=150, β=0.01)"].map((lbl, i) => (
              <div key={lbl} className="rounded border border-hairline bg-paper/70 p-2.5">
                <div className="text-[10px] text-muted">{lbl}</div>
                <div className="font-bold text-ink mt-0.5">${adResult.x[i].toFixed(1)}k</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

