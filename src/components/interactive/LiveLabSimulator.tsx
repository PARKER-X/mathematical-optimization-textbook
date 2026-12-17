"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Play, RotateCcw, StepForward } from "lucide-react";
import { solveWorkshopExact } from "@/data/optSaasProject";

interface LiveLabSimulatorProps {
  embedded?: boolean;
}

const PRESETS = [
  { label: "Workshop (100h, 80h)", b1: 100, b2: 80, c1: 40, c2: 50, intOnly: false },
  { label: "Integer Gap (10.5h, 11h)", b1: 10.5, b2: 11, c1: 40, c2: 30, intOnly: true },
  { label: "Degenerate (8h, 16h)", b1: 8, b2: 16, c1: 40, c2: 50, intOnly: false },
];

export function LiveLabSimulator({ embedded = false }: LiveLabSimulatorProps) {
  const [bMach, setBMach] = useState(100);
  const [bAsm, setBAsm] = useState(80);
  const [cValve, setCValve] = useState(40);
  const [cPump, setCPump] = useState(50);
  const [integerOnly, setIntegerOnly] = useState(false);
  const [step, setStep] = useState(0);

  const solved = useMemo(
    () =>
      solveWorkshopExact({
        machining_hours: bMach,
        assembly_hours: bAsm,
        profit_valve: cValve,
        profit_pump: cPump,
        integer_only: integerOnly,
      }),
    [bMach, bAsm, cValve, cPump, integerOnly]
  );

  const lpSolved = useMemo(
    () =>
      solveWorkshopExact({
        machining_hours: bMach,
        assembly_hours: bAsm,
        profit_valve: cValve,
        profit_pump: cPump,
        integer_only: false,
      }),
    [bMach, bAsm, cValve, cPump]
  );

  // Correct execution pipeline: branch_cut happens BEFORE final verify() on integer solves
  const stages = integerOnly
    ? ["ingest()", "lp_relax()", "branch_cut()", "verify()"]
    : ["ingest()", "lp_relax()", "verify()", "duals()"];

  const traceEvents = useMemo(() => {
    const base = [
      {
        stage: "ingest()",
        color: "#5eead4",
        text: `Validated ProductionRequest: Machining ≤ ${bMach}h, Assembly ≤ ${bAsm}h, profit = [${cValve}, ${cPump}] USD.`,
      },
      {
        stage: "lp_relax()",
        color: "#c4b5fd",
        text: `Simplex converged to LP vertex (${lpSolved.x.valves}, ${lpSolved.x.pumps}) with continuous bound Z_LP = ${lpSolved.objective} USD.`,
      },
    ];

    if (integerOnly) {
      return [
        ...base,
        {
          stage: "branch_cut()",
          color: "#fcd34d",
          text: `Enforcing x ∈ ℤ². Branch & Cut certifies integer plan (${solved.x.valves}, ${solved.x.pumps}) for Z* = ${solved.objective} USD (Integrality Gap = ${solved.integrality_gap ?? 0} USD).`,
        },
        {
          stage: "verify()",
          color: "#86efac",
          text: `Independent check passed within 1e-6: Machining slack = ${solved.slack.machining}h, Assembly slack = ${solved.slack.assembly}h. Status: ${solved.status}.`,
        },
      ];
    }

    return [
      ...base,
      {
        stage: "verify()",
        color: "#86efac",
        text: `Independent check passed within 1e-6: Machining slack = ${solved.slack.machining}h, Assembly slack = ${solved.slack.assembly}h. Status: ${solved.status}.`,
      },
      {
        stage: "duals()",
        color: "#93c5fd",
        text: lpSolved.degenerate
          ? `Primal degeneracy detected! Right-hand shadow prices (expanding capacity): Machining y₁⁺ = ${lpSolved.directional_duals?.machining_plus} USD/hr, Assembly y₂⁺ = ${lpSolved.directional_duals?.assembly_plus} USD/hr (left-hand reduction costs differ: [${lpSolved.directional_duals?.machining_minus}, ${lpSolved.directional_duals?.assembly_minus}]).`
          : `Strong Duality verified! Marginal values: Machining = ${lpSolved.shadow_prices?.machining_usd_per_hr} USD/hr, Assembly = ${lpSolved.shadow_prices?.assembly_usd_per_hr} USD/hr.`,
      },
    ];
  }, [bMach, bAsm, cValve, cPump, integerOnly, lpSolved, solved]);

  const sliderMax = Math.max(20, bMach > 20 || bAsm > 20 ? 140 : 20);

  return (
    <section id="live-lab" className="not-prose space-y-6 scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {!embedded && (
            <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
              08 / LIVE LAB SIMULATOR
            </div>
          )}
          <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
            Watch the solver optimize step by step
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Adjust machine capacities, load a classic edge case (fractional gap or degeneracy), or toggle <code className="font-mono">Integer Only</code> to trace the exact pipeline execution order.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(s + 1, traceEvents.length))}
            disabled={step >= traceEvents.length}
            className="brutal-btn inline-flex items-center gap-1.5 rounded-lg bg-[#5eead4] px-3.5 py-2 font-mono text-xs font-bold text-slate-950 disabled:opacity-45"
          >
            <StepForward className="h-3.5 w-3.5" />
            <span>Step ({step}/{traceEvents.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setStep(traceEvents.length)}
            className="brutal-btn inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-2 font-mono text-xs font-bold text-ink"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Run all</span>
          </button>
          <button
            type="button"
            onClick={() => setStep(0)}
            aria-label="Reset trace"
            className="brutal-btn inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-2 font-mono text-xs font-bold text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 3-Column Lab */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Left: Problem Input */}
        <div className="brutal-card min-w-0 p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-hairline pb-2">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink">
              ● Problem Input
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setBMach(p.b1);
                  setBAsm(p.b2);
                  setCValve(p.c1);
                  setCPump(p.c2);
                  setIntegerOnly(p.intOnly);
                  setStep(traceEvents.length);
                }}
                className="rounded border border-hairline bg-paper px-2 py-1 font-mono text-[10px] font-semibold text-ink hover:border-[var(--border-color)]"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-mono mb-1">
                <span>Machining (b₁): 2x₁ + x₂ ≤ {bMach}</span>
              </div>
              <input
                type="range"
                min={4}
                max={sliderMax}
                step={0.5}
                value={bMach}
                onChange={(e) => {
                  setBMach(Number(e.target.value));
                  setStep(traceEvents.length);
                }}
                className="w-full accent-accent"
              />
            </div>

            <div>
              <div className="flex justify-between font-mono mb-1">
                <span>Assembly (b₂): x₁ + 2x₂ ≤ {bAsm}</span>
              </div>
              <input
                type="range"
                min={4}
                max={sliderMax}
                step={0.5}
                value={bAsm}
                onChange={(e) => {
                  setBAsm(Number(e.target.value));
                  setStep(traceEvents.length);
                }}
                className="w-full accent-accent"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="font-mono text-[10px] text-muted">Valve Profit c₁ ($)</span>
                <input
                  type="number"
                  min={0}
                  value={cValve}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (Number.isFinite(n)) {
                      setCValve(Math.max(0, n));
                      setStep(traceEvents.length);
                    }
                  }}
                  className="mt-1 w-full rounded border border-hairline bg-paper px-2 py-1 font-mono text-xs text-ink"
                />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] text-muted">Pump Profit c₂ ($)</span>
                <input
                  type="number"
                  min={0}
                  value={cPump}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (Number.isFinite(n)) {
                      setCPump(Math.max(0, n));
                      setStep(traceEvents.length);
                    }
                  }}
                  className="mt-1 w-full rounded border border-hairline bg-paper px-2 py-1 font-mono text-xs text-ink"
                />
              </label>
            </div>

            <label className="flex items-center gap-2 pt-1 cursor-pointer font-mono text-xs">
              <input
                type="checkbox"
                checked={integerOnly}
                onChange={(e) => {
                  setIntegerOnly(e.target.checked);
                  setStep(0);
                }}
                className="h-4 w-4 accent-accent"
              />
              <span>Enforce Integer Variables (ILP)</span>
            </label>
          </div>
        </div>

        {/* Center: Workflow Graph */}
        <div className="brutal-card p-4 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-hairline pb-2 font-mono text-xs font-bold uppercase tracking-wider text-ink">
            <span>● Solver Workflow</span>
            <span className="text-[10px] text-muted">
              {step === 0 ? "READY" : step === traceEvents.length ? "OPTIMAL" : "RUNNING"}
            </span>
          </div>

          <div className="space-y-2.5 my-auto">
            {stages.map((st, idx) => {
              const active = step > idx;
              const current = step === idx + 1;
              return (
                <div
                  key={st}
                  className={`rounded-lg border-[1.5px] px-3 py-2 font-mono text-xs flex items-center justify-between transition-all ${
                    current
                      ? "border-[var(--border-color)] bg-[#141413] text-white font-bold scale-[1.02]"
                      : active
                        ? "border-[var(--border-color)] bg-[#5eead4]/35 text-ink font-semibold"
                        : "border-hairline bg-paper/60 text-muted"
                  }`}
                >
                  <span>
                    {idx + 1}. {st}
                  </span>
                  <span>{active ? "✓" : "·"}</span>
                </div>
              );
            })}
          </div>

          <div className="rounded border border-hairline bg-[var(--bg-subtle)]/70 p-2.5 font-mono text-[11px] text-ink">
            {step >= 2 ? (
              <span>
                Result: x* = ({solved.x.valves}, {solved.x.pumps}) · Z* = {solved.objective} USD
              </span>
            ) : (
              <span className="text-muted">Press Step or Run all to reveal optimal x* &amp; Z*</span>
            )}
          </div>
        </div>

        {/* Right: Event & Mathematical Log */}
        <div className="brutal-card p-4 space-y-3">
          <div className="border-b border-hairline pb-2 font-mono text-xs font-bold uppercase tracking-wider text-ink">
            ● Mathematical &amp; Solver Log
          </div>

          {step === 0 ? (
            <div className="py-12 text-center font-mono text-xs text-muted">
              No solver events emitted yet. Press <strong>Step</strong> or <strong>Run all</strong> to inspect each stage.
            </div>
          ) : (
            <div className="space-y-2.5">
              {traceEvents.slice(0, step).map((ev, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-hairline bg-paper/70 p-2.5 text-xs space-y-1"
                >
                  <span
                    style={{ backgroundColor: ev.color }}
                    className="inline-block rounded border border-slate-950 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950"
                  >
                    {ev.stage}
                  </span>
                  <p className="text-ink/90 leading-snug">{ev.text}</p>
                </div>
              ))}
              {step === traceEvents.length && !integerOnly && lpSolved.degenerate && (
                <div className="flex items-start gap-2 rounded border border-amber-500/50 bg-[#fcd34d]/15 p-2 text-[11px] text-ink">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 mt-0.5" />
                  <span>
                    Degenerate basis kink: expanding vs. shrinking capacity gives asymmetric marginal values.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
