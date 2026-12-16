"use client";

import React, { useState } from "react";
import { Play } from "lucide-react";
import { solveWorkshopExact } from "@/data/optSaasProject";

const API_CONCEPTS = [
  {
    title: "Pydantic Models",
    desc: "Rejects negative capacities or invalid profits automatically with 422 errors.",
  },
  {
    title: "Async Job Queue",
    desc: "Dispatches CPU-bound solves to isolated worker processes via Redis/BackgroundTasks.",
  },
  {
    title: "Solver Timeouts",
    desc: "Enforces time_limit_sec and mip_gap so large MILPs never stall workers.",
  },
  {
    title: "202 & Dual Export",
    desc: "Returns 202 Accepted on submission and exposes shadow prices & slacks on completion.",
  },
];

const ENDPOINTS = [
  {
    id: "post-job",
    method: "POST",
    path: "/v1/jobs",
    status: "202 Accepted",
    desc: "Validates ProductionRequest (Pydantic), enqueues solve, and returns job_id.",
  },
  {
    id: "get-job",
    method: "GET",
    path: "/v1/jobs/{job_id}",
    status: "200 OK",
    desc: "Returns primal x*, objective Z*, slack, and shadow prices once COMPLETED.",
  },
  {
    id: "compare",
    method: "POST",
    path: "/v1/scenarios/compare",
    status: "200 OK",
    desc: "Compares LP continuous optimum against Integer-Only ILP to measure integrality gap.",
  },
  {
    id: "duals",
    method: "GET",
    path: "/v1/jobs/{job_id}/duals",
    status: "200 OK",
    desc: "Extracts economic shadow prices and recommends which bottleneck to expand first.",
  },
];

export function FastApiConsoleSection() {
  const [selectedEp, setSelectedEp] = useState("post-job");
  const [requestJson, setRequestJson] = useState(
    JSON.stringify(
      {
        machining_hours: 100,
        assembly_hours: 80,
        profit_valve: 40,
        profit_pump: 50,
        integer_only: false,
      },
      null,
      2
    )
  );
  const [responseJson, setResponseJson] = useState(() =>
    JSON.stringify(
      {
        job_id: "job-opt-1042",
        status: "COMPLETED",
        result: solveWorkshopExact({
          machining_hours: 100,
          assembly_hours: 80,
          profit_valve: 40,
          profit_pump: 50,
          integer_only: false,
        }),
      },
      null,
      2
    )
  );

  const handleTryIt = () => {
    try {
      const parsed = JSON.parse(requestJson);
      const b1 = Number(parsed.machining_hours ?? 100);
      const b2 = Number(parsed.assembly_hours ?? 80);
      const c1 = Number(parsed.profit_valve ?? 40);
      const c2 = Number(parsed.profit_pump ?? 50);
      if (parsed.integer_only !== undefined && typeof parsed.integer_only !== "boolean") {
        setResponseJson(
          JSON.stringify(
            { detail: [{ type: "bool_parsing", msg: "integer_only must be boolean true/false (HTTP 422)" }] },
            null,
            2
          )
        );
        return;
      }
      const intOnly = parsed.integer_only === true;

      if (
        !Number.isFinite(b1) ||
        !Number.isFinite(b2) ||
        !Number.isFinite(c1) ||
        !Number.isFinite(c2) ||
        b1 <= 0 ||
        b2 <= 0 ||
        c1 < 0 ||
        c2 < 0
      ) {
        setResponseJson(
          JSON.stringify(
            {
              detail: [
                {
                  type: "value_error",
                  msg: "machining_hours & assembly_hours must be > 0; profits >= 0 (HTTP 422)",
                },
              ],
            },
            null,
            2
          )
        );
        return;
      }

      const toPipelinePayload = (res: ReturnType<typeof solveWorkshopExact>, isInt: boolean) => {
        const duals = res.shadow_prices;
        const rec = !duals
          ? null
          : duals.machining_usd_per_hr <= 1e-6 && duals.assembly_usd_per_hr <= 1e-6
            ? "Neither resource is binding (zero shadow prices)"
            : Math.abs(duals.assembly_usd_per_hr - duals.machining_usd_per_hr) <= 1e-6
              ? "Equal marginal value on both resources"
              : duals.assembly_usd_per_hr > duals.machining_usd_per_hr
                ? "Expand Assembly first"
                : "Expand Machining first";
        return {
          status: "Optimal",
          x: res.x,
          objective: res.objective,
          slack: res.slack,
          raw_duals: isInt || !duals ? null : [duals.machining_usd_per_hr, duals.assembly_usd_per_hr],
          shadow_prices: isInt || !duals ? null : { ...duals, recommendation: rec },
        };
      };

      const solved = solveWorkshopExact({
        machining_hours: b1,
        assembly_hours: b2,
        profit_valve: c1,
        profit_pump: c2,
        integer_only: intOnly,
      });

      if (selectedEp === "compare") {
        const lp = solveWorkshopExact({
          machining_hours: b1,
          assembly_hours: b2,
          profit_valve: c1,
          profit_pump: c2,
          integer_only: false,
        });
        const ilp = solveWorkshopExact({
          machining_hours: b1,
          assembly_hours: b2,
          profit_valve: c1,
          profit_pump: c2,
          integer_only: true,
        });
        setResponseJson(
          JSON.stringify(
            {
              lp: toPipelinePayload(lp, false),
              ilp: toPipelinePayload(ilp, true),
              integrality_gap: Number((lp.objective - ilp.objective).toFixed(2)),
            },
            null,
            2
          )
        );
      } else if (selectedEp === "duals") {
        const payload = toPipelinePayload(solved, intOnly);
        setResponseJson(
          JSON.stringify(
            {
              job_id: "job-opt-1042",
              shadow_prices: payload.shadow_prices,
              slack: payload.slack,
            },
            null,
            2
          )
        );
      } else if (selectedEp === "post-job") {
        setResponseJson(
          JSON.stringify(
            {
              job_id: "job-opt-1042",
              status: "QUEUED",
              result: null,
            },
            null,
            2
          )
        );
      } else {
        setResponseJson(
          JSON.stringify(
            {
              job_id: "job-opt-1042",
              status: "COMPLETED",
              result: toPipelinePayload(solved, intOnly),
            },
            null,
            2
          )
        );
      }
    } catch {
      setResponseJson(
        JSON.stringify({ error: "Invalid JSON in Request body" }, null, 2)
      );
    }
  };

  const ep = ENDPOINTS.find((e) => e.id === selectedEp) || ENDPOINTS[0];

  return (
    <section id="fastapi-console" className="not-prose space-y-6 scroll-mt-20">
      <div>
        <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
          05 / FASTAPI IN 10 MINUTES
        </div>
        <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
          The HTTP trigger, async worker &amp; Try-it console
        </h2>
        <p className="mt-2 max-w-3xl text-sm sm:text-base text-muted">
          FastAPI is the front door of our Optimization SaaS—it validates inputs with Pydantic and dispatches solves to background workers. Edit the JSON payload below and click <strong className="text-ink">Try it</strong> to run the exact OR solver live in your browser!
        </p>
      </div>

      {/* 4 Concept Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {API_CONCEPTS.map((c) => (
          <div key={c.title} className="brutal-card p-3.5">
            <div className="font-mono text-xs font-bold text-ink">{c.title}</div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">{c.desc}</p>
          </div>
        ))}
      </div>

      {/* Endpoints + Try-It Console */}
      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.2fr] items-start">
        <div className="min-w-0 space-y-2.5">
          {ENDPOINTS.map((item) => {
            const active = item.id === selectedEp;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedEp(item.id)}
                className={`brutal-card w-full p-3.5 text-left transition-colors ${
                  active ? "!bg-[#141413] !text-white" : "hover:bg-[var(--bg-subtle)]/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-xs">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#93c5fd] px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                      {item.method}
                    </span>
                    <span className="font-bold">{item.path}</span>
                  </div>
                  <span
                    className={`text-[10px] ${
                      active ? "text-zinc-300" : "text-muted"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <p
                  className={`mt-1.5 text-xs leading-snug ${
                    active ? "text-zinc-300" : "text-muted"
                  }`}
                >
                  {item.desc}
                </p>
              </button>
            );
          })}
        </div>

        <div className="brutal-card min-w-0 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2.5">
            <span className="font-mono text-xs font-bold text-ink">
              {ep.method} {ep.path}
            </span>
            <div className="flex items-center gap-2">
              <span className="rounded border border-hairline bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[10px] text-muted">
                Live Exact OR Engine
              </span>
              <button
                type="button"
                onClick={handleTryIt}
                className="brutal-btn inline-flex items-center gap-1 rounded bg-[#5eead4] px-3 py-1 font-mono text-xs font-bold text-slate-950"
              >
                <Play className="h-3 w-3" />
                <span>Try it</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
              Request JSON (editable)
            </div>
            <textarea
              value={requestJson}
              onChange={(e) => setRequestJson(e.target.value)}
              rows={7}
              spellCheck={false}
              className="w-full rounded-md border border-hairline bg-[var(--bg-subtle)]/70 p-2.5 font-mono text-xs text-ink focus:outline-none focus:border-[var(--border-color)]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
              Response ({ep.id === "post-job" ? "202 Accepted → Async Queue" : ep.status})
            </div>
            <pre className="max-h-56 overflow-auto rounded-md border border-hairline bg-[var(--bg-subtle)]/70 p-2.5 font-mono text-xs text-ink">
              {responseJson}
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}

