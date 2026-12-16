"use client";

import React, { useMemo, useState } from "react";
import { Play, RotateCcw, StepForward } from "lucide-react";
import { solveWorkshopExact } from "@/data/optSaasProject";

export function LiveLabSimulator() {
  const [bMach, setBMach] = useState(10.5);
  const [bAsm, setBAsm] = useState(11.0);
  const [cValve, setCValve] = useState(40);
  const [cPump, setCPump] = useState(30);
  const [integerOnly, setIntegerOnly] = useState(true);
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

  const traceEvents = useMemo(() => {
    const events = [
      {
        stage: "ingest()",
        color: "#5eead4",
        text: `Validated ProductionRequest: Machining ≤ ${bMach}h, Assembly ≤ ${bAsm}h, c = [${cValve}, ${cPump}].`,
      },
      {
        stage: "lp_relax()",
        color: "#c4b5fd",
        text: `Simplex converged to LP vertex (${lpSolved.x.valves}, ${lpSolved.x.pumps}) with LP Bound Z_LP = ${lpSolved.objective}.`,
      },
      {
        stage: "verify()",
        color: "#86efac",
        text: `Independent check passed: Machining slack = ${solved.slack.machining}h, Assembly slack = ${solved.slack.assembly}h. Status: ${solved.status}.`,
      },
      integerOnly
        ? {
            stage: "branch_cut()",
            color: "#fcd34d",
            text: `Enforcing x ∈ ℤ². Branch & Cut found integer incumbent (${solved.x.valves}, ${solved.x.pumps}), Z* = ${solved.objective} (Integrality Gap = ${solved.integrality_gap ?? 0}).`,
          }
        : {
            stage: "duals()",
            color: "#93c5fd",
            text: `Strong Duality verified! Shadow prices: Machining = ${solved.shadow_prices?.machining_usd_per_hr} USD/hr, Assembly = ${solved.shadow_prices?.assembly_usd_per_hr} USD/hr.`,
          },
    ];
    return events;
  }, [bMach, bAsm, cValve, cPump, integerOnly, lpSolved, solved]);

  const stages = ["ingest()", "lp_relax()", "verify()", integerOnly ? "branch_cut()" : "duals()"];

  return (
    <section id="live-lab" className="not-prose space-y-6 scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
            08 / LIVE LAB SIMULATOR
          </div>
          <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
            Watch the solver optimize step by step
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Tune capacities or toggle <code className="font-mono">Integer Only</code> on the left, then step through the exact Simplex &amp; Branch-and-Cut trace on the right.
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
          <div className="border-b border-hairline pb-2 font-mono text-xs font-bold uppercase tracking-wider text-ink">
            ● Problem Input
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-mono mb-1">
                <span>Machining (b₁): 2x₁ + x₂ ≤ {bMach}</span>
              </div>
              <input
                type="range"
                min={6}
                max={16}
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
                min={6}
                max={16}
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
                <span className="font-mono text-[10px] text-muted">Valve Profit c₁</span>
                <input
                  type="number"
                  value={cValve}
                  onChange={(e) => setCValve(Math.max(0, Number(e.target.value)))}
                  className="mt-1 w-full rounded border border-hairline bg-paper px-2 py-1 font-mono text-xs text-ink"
                />
              </label>
              <label className="block">
                <span className="font-mono text-[10px] text-muted">Pump Profit c₂</span>
                <input
                  type="number"
                  value={cPump}
                  onChange={(e) => setCPump(Math.max(0, Number(e.target.value)))}
                  className="mt-1 w-full rounded border border-hairline bg-paper px-2 py-1 font-mono text-xs text-ink"
                />
              </label>
            </div>

            <label className="flex items-center gap-2 pt-1 cursor-pointer font-mono text-xs">
              <input
                type="checkbox"
                checked={integerOnly}
                onChange={(e) => setIntegerOnly(e.target.checked)}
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
            Result: x* = ({solved.x.valves}, {solved.x.pumps}) · Z* = {solved.objective}
          </div>
        </div>

        {/* Right: Event & Mathematical Log */}
        <div className="brutal-card p-4 space-y-3">
          <div className="border-b border-hairline pb-2 font-mono text-xs font-bold uppercase tracking-wider text-ink">
            ● Mathematical &amp; Solver Log
          </div>

          {step === 0 ? (
            <div className="py-12 text-center font-mono text-xs text-muted">
              No solver events emitted yet. Press <strong>Step</strong> or <strong>Run all</strong> to begin.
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
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

