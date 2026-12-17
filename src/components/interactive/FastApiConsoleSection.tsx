"use client";

import React, { useState } from "react";
import { Play } from "lucide-react";
import { solveWorkshopExact } from "@/data/optSaasProject";

interface FastApiConsoleSectionProps {
  embedded?: boolean;
}

const API_CONCEPTS = [
  {
    title: "Pydantic v2 Guard",
    desc: "ConfigDict(extra='forbid') rejects typos, negative hours, and >1M bounds with HTTP 422.",
  },
  {
    title: "Async Job Queue",
    desc: "POST /v1/jobs returns 202 QUEUED immediately while background workers crunch the math.",
  },
  {
    title: "409 Dual Guard",
    desc: "GET /duals returns 409 Conflict if requested while QUEUED or on discrete ILP solves.",
  },
  {
    title: "Idempotent Retries",
    desc: "Re-sending the same Idempotency-Key returns the existing job_id without double billing.",
  },
];

const ENDPOINTS = [
  {
    id: "post-job",
    method: "POST",
    path: "/v1/jobs",
    status: "202 Accepted",
    hasBody: true,
    desc: "Validates ProductionRequest, deduplicates via Idempotency-Key, and enqueues an async job.",
  },
  {
    id: "get-job",
    method: "GET",
    path: "/v1/jobs/{job_id}",
    status: "200 OK",
    hasBody: false,
    desc: "Polls the queued ticket above and returns COMPLETED primal x*, Z*, slacks, and duals.",
  },
  {
    id: "duals",
    method: "GET",
    path: "/v1/jobs/{job_id}/duals",
    status: "200 OK / 409",
    hasBody: false,
    desc: "Extracts economic shadow prices; returns HTTP 409 Conflict if job is integer_only=True or QUEUED.",
  },
  {
    id: "compare",
    method: "POST",
    path: "/v1/scenarios/compare",
    status: "200 OK",
    hasBody: true,
    desc: "Compares LP vs. Integer ILP (integrality gap) plus a +10h Assembly what-if delta.",
  },
];

const DEFAULT_HEALTHY_BODY = {
  machining_hours: 100,
  assembly_hours: 80,
  profit_valve: 40,
  profit_pump: 50,
  integer_only: false,
};

const PAYLOAD_PRESETS: Array<{
  label: string;
  apiKey: string;
  idemKey: string;
  body: Record<string, unknown>;
}> = [
  {
    label: "Healthy LP",
    apiKey: "acme-mfg",
    idemKey: "req-1042",
    body: DEFAULT_HEALTHY_BODY,
  },
  {
    label: "Integer ILP",
    apiKey: "acme-mfg",
    idemKey: "req-1043",
    body: {
      machining_hours: 10.5,
      assembly_hours: 11,
      profit_valve: 40,
      profit_pump: 30,
      integer_only: true,
    },
  },
  {
    label: "Degenerate (8, 16)",
    apiKey: "acme-mfg",
    idemKey: "req-1044",
    body: {
      machining_hours: 8,
      assembly_hours: 16,
      profit_valve: 40,
      profit_pump: 50,
      integer_only: false,
    },
  },
  {
    label: "Typo Key (422)",
    apiKey: "acme-mfg",
    idemKey: "req-1045",
    body: {
      machining_hours: 100,
      asmbly_hours: 80,
      profit_valve: 40,
      profit_pump: 50,
    },
  },
  {
    label: "Blank Key (401)",
    apiKey: "",
    idemKey: "req-1046",
    body: {
      machining_hours: 100,
      assembly_hours: 80,
      profit_valve: 40,
      profit_pump: 50,
      integer_only: false,
    },
  },
];

const ALLOWED_KEYS = new Set([
  "machining_hours",
  "assembly_hours",
  "profit_valve",
  "profit_pump",
  "integer_only",
]);

interface SimulatedJobTicket {
  jobId: string;
  orgId: string;
  idemKey: string;
  status: "QUEUED" | "COMPLETED";
  integerOnly: boolean;
  result: Record<string, unknown>;
}

export function FastApiConsoleSection({ embedded = false }: FastApiConsoleSectionProps) {
  const [selectedEp, setSelectedEp] = useState("post-job");
  const [apiKey, setApiKey] = useState("acme-mfg");
  const [idemKey, setIdemKey] = useState("req-1042");
  const [requestJson, setRequestJson] = useState(
    JSON.stringify(DEFAULT_HEALTHY_BODY, null, 2)
  );
  const [activeJob, setActiveJob] = useState<SimulatedJobTicket>(() => {
    const initialSolved = solveWorkshopExact(DEFAULT_HEALTHY_BODY);
    return {
      jobId: "job-opt-1042",
      orgId: "acme-mfg",
      idemKey: "req-1042",
      status: "COMPLETED",
      integerOnly: false,
      result: {
        status: "Optimal",
        x: initialSolved.x,
        objective: initialSolved.objective,
        slack: initialSolved.slack,
        raw_duals: [
          initialSolved.shadow_prices!.machining_usd_per_hr,
          initialSolved.shadow_prices!.assembly_usd_per_hr,
        ],
        shadow_prices: {
          ...initialSolved.shadow_prices!,
          recommendation: "Expand Assembly first",
        },
      },
    };
  });
  const [httpStatusLabel, setHttpStatusLabel] = useState("202 Accepted → Async Queue");
  const [responseJson, setResponseJson] = useState(() =>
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
      degenerate: res.degenerate || undefined,
      raw_duals: isInt || !duals ? null : [duals.machining_usd_per_hr, duals.assembly_usd_per_hr],
      shadow_prices: isInt || !duals ? null : { ...duals, recommendation: rec },
    };
  };

  const handleSelectEndpoint = (epId: string) => {
    setSelectedEp(epId);
    if (epId === "post-job") {
      setHttpStatusLabel("202 Accepted → Async Queue");
      setResponseJson(
        JSON.stringify(
          { job_id: activeJob.jobId, status: "QUEUED", result: null },
          null,
          2
        )
      );
    } else if (epId === "get-job") {
      setHttpStatusLabel("200 OK (Ready)");
      setResponseJson(
        JSON.stringify(
          {
            job_id: activeJob.jobId,
            status: activeJob.status,
            result: activeJob.status === "COMPLETED" ? activeJob.result : null,
          },
          null,
          2
        )
      );
    } else if (epId === "duals") {
      if (activeJob.status !== "COMPLETED") {
        setHttpStatusLabel("409 Conflict");
        setResponseJson(
          JSON.stringify(
            { detail: `Job status is ${activeJob.status}, wait for COMPLETED` },
            null,
            2
          )
        );
      } else if (activeJob.integerOnly) {
        setHttpStatusLabel("409 Conflict (ILP)");
        setResponseJson(
          JSON.stringify(
            { detail: "Shadow prices are unavailable for integer (ILP) solves" },
            null,
            2
          )
        );
      } else {
        setHttpStatusLabel("200 OK");
        setResponseJson(
          JSON.stringify(
            {
              job_id: activeJob.jobId,
              shadow_prices: activeJob.result.shadow_prices,
              slack: activeJob.result.slack,
            },
            null,
            2
          )
        );
      }
    } else {
      setHttpStatusLabel("200 OK (Scenario Compare)");
      setResponseJson(
        JSON.stringify({ hint: "Click Try it to compare LP vs. ILP and +10h Assembly overtime." }, null, 2)
      );
    }
  };

  const handleTryIt = () => {
    if (!apiKey.trim()) {
      setHttpStatusLabel("401 Unauthorized");
      setResponseJson(
        JSON.stringify({ detail: "Missing X-API-Key header" }, null, 2)
      );
      return;
    }

    if (selectedEp === "get-job") {
      if (activeJob.orgId !== apiKey.trim()) {
        setHttpStatusLabel("404 Not Found (Tenant Isolated)");
        setResponseJson(JSON.stringify({ detail: "Job not found" }, null, 2));
        return;
      }
      const promoted = { ...activeJob, status: "COMPLETED" as const };
      setActiveJob(promoted);
      setHttpStatusLabel("200 OK");
      setResponseJson(
        JSON.stringify(
          {
            job_id: promoted.jobId,
            status: "COMPLETED",
            result: promoted.result,
          },
          null,
          2
        )
      );
      return;
    }

    if (selectedEp === "duals") {
      if (activeJob.orgId !== apiKey.trim()) {
        setHttpStatusLabel("404 Not Found (Tenant Isolated)");
        setResponseJson(JSON.stringify({ detail: "Job not found" }, null, 2));
        return;
      }
      if (activeJob.status !== "COMPLETED") {
        setHttpStatusLabel("409 Conflict");
        setResponseJson(
          JSON.stringify(
            { detail: `Job status is ${activeJob.status}, wait for COMPLETED` },
            null,
            2
          )
        );
        return;
      }
      if (activeJob.integerOnly) {
        setHttpStatusLabel("409 Conflict (ILP)");
        setResponseJson(
          JSON.stringify(
            { detail: "Shadow prices are unavailable for integer (ILP) or infeasible solves" },
            null,
            2
          )
        );
        return;
      }
      setHttpStatusLabel("200 OK");
      setResponseJson(
        JSON.stringify(
          {
            job_id: activeJob.jobId,
            shadow_prices: activeJob.result.shadow_prices,
            slack: activeJob.result.slack,
          },
          null,
          2
        )
      );
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(requestJson);
    } catch {
      setHttpStatusLabel("422 Unprocessable Entity");
      setResponseJson(
        JSON.stringify({ error: "Invalid JSON in Request body" }, null, 2)
      );
      return;
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      setHttpStatusLabel("422 Unprocessable Entity");
      setResponseJson(
        JSON.stringify(
          { detail: [{ type: "model_type", msg: "Input should be a valid JSON object" }] },
          null,
          2
        )
      );
      return;
    }

    const obj = parsed as Record<string, unknown>;
    const extraKeys = Object.keys(obj).filter((k) => !ALLOWED_KEYS.has(k));
    if (extraKeys.length > 0) {
      setHttpStatusLabel("422 Unprocessable Entity");
      setResponseJson(
        JSON.stringify(
          {
            detail: extraKeys.map((k) => ({
              type: "extra_forbidden",
              loc: ["body", k],
              msg: "Extra inputs are not permitted",
            })),
          },
          null,
          2
        )
      );
      return;
    }

    const checkNum = (key: string, def: number) => {
      if (!(key in obj)) return def;
      const v = obj[key];
      if (typeof v !== "number" || !Number.isFinite(v)) return NaN;
      return v;
    };

    const b1 = checkNum("machining_hours", 100);
    const b2 = checkNum("assembly_hours", 80);
    const c1 = checkNum("profit_valve", 40);
    const c2 = checkNum("profit_pump", 50);

    if (obj.integer_only !== undefined && typeof obj.integer_only !== "boolean") {
      setHttpStatusLabel("422 Unprocessable Entity");
      setResponseJson(
        JSON.stringify(
          { detail: [{ type: "bool_parsing", msg: "integer_only must be boolean true/false" }] },
          null,
          2
        )
      );
      return;
    }
    const intOnly = obj.integer_only === true;

    if (
      !Number.isFinite(b1) ||
      !Number.isFinite(b2) ||
      !Number.isFinite(c1) ||
      !Number.isFinite(c2) ||
      b1 <= 0 ||
      b1 > 1_000_000 ||
      b2 <= 0 ||
      b2 > 1_000_000 ||
      c1 < 0 ||
      c1 > 1_000_000 ||
      c2 < 0 ||
      c2 > 1_000_000
    ) {
      setHttpStatusLabel("422 Unprocessable Entity");
      setResponseJson(
        JSON.stringify(
          {
            detail: [
              {
                type: "value_error",
                msg: "machining_hours & assembly_hours must satisfy 0 < b <= 1e6; profits 0 <= c <= 1e6",
              },
            ],
          },
          null,
          2
        )
      );
      return;
    }

    if (selectedEp === "compare") {
      const lp = solveWorkshopExact({ machining_hours: b1, assembly_hours: b2, profit_valve: c1, profit_pump: c2, integer_only: false });
      const ilp = solveWorkshopExact({ machining_hours: b1, assembly_hours: b2, profit_valve: c1, profit_pump: c2, integer_only: true });
      const whatIf = solveWorkshopExact({ machining_hours: b1, assembly_hours: b2 + 10, profit_valve: c1, profit_pump: c2, integer_only: false });
      setHttpStatusLabel("200 OK");
      setResponseJson(
        JSON.stringify(
          {
            lp: toPipelinePayload(lp, false),
            ilp: toPipelinePayload(ilp, true),
            integrality_gap: Number((lp.objective - ilp.objective).toFixed(2)),
            what_if_assembly_plus_10h: {
              objective: whatIf.objective,
              delta_objective: Number((whatIf.objective - lp.objective).toFixed(2)),
            },
          },
          null,
          2
        )
      );
      return;
    }

    // POST /v1/jobs with idempotency check
    const solved = solveWorkshopExact({
      machining_hours: b1,
      assembly_hours: b2,
      profit_valve: c1,
      profit_pump: c2,
      integer_only: intOnly,
    });
    const newId =
      idemKey && idemKey === activeJob.idemKey && apiKey.trim() === activeJob.orgId
        ? activeJob.jobId
        : `job-opt-${Math.floor(1000 + Math.random() * 8999)}`;

    const replayed = newId === activeJob.jobId && idemKey === activeJob.idemKey && idemKey.length > 0;
    const nextJob: SimulatedJobTicket = {
      jobId: newId,
      orgId: apiKey.trim(),
      idemKey,
      status: replayed ? activeJob.status : "QUEUED",
      integerOnly: intOnly,
      result: toPipelinePayload(solved, intOnly),
    };
    setActiveJob(nextJob);
    setHttpStatusLabel(replayed ? "202 Accepted (Idempotent Replay)" : "202 Accepted → Queued");
    setResponseJson(
      JSON.stringify(
        {
          job_id: nextJob.jobId,
          status: nextJob.status,
          result: nextJob.status === "COMPLETED" ? nextJob.result : null,
        },
        null,
        2
      )
    );
  };

  const ep = ENDPOINTS.find((e) => e.id === selectedEp) || ENDPOINTS[0];

  return (
    <section id="fastapi-console" className="not-prose space-y-6 scroll-mt-20">
      <div>
        {!embedded && (
          <div className="font-mono text-[11px] uppercase tracking-widest text-muted">
            05 / FASTAPI IN 10 MINUTES
          </div>
        )}
        <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
          The HTTP trigger, async worker &amp; Try-it console
        </h2>
        <p className="mt-2 max-w-3xl text-sm sm:text-base text-muted">
          Test the full API contract live: submit <code className="font-mono">POST /v1/jobs</code> to create a <code className="font-mono">QUEUED</code> job, poll <code className="font-mono">GET /v1/jobs/&#123;id&#125;</code> to complete it, or load error presets (<code className="font-mono">422</code>, <code className="font-mono">401</code>, <code className="font-mono">409</code>).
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
                onClick={() => handleSelectEndpoint(item.id)}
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
                Ticket: {activeJob.jobId} ({activeJob.status})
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

          {/* Preset Bar + Auth/Idempotency Headers */}
          <div className="flex flex-wrap gap-1.5">
            {PAYLOAD_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setApiKey(p.apiKey);
                  setIdemKey(p.idemKey);
                  setRequestJson(JSON.stringify(p.body, null, 2));
                }}
                className="rounded border border-hairline bg-paper px-2 py-0.5 font-mono text-[10px] font-semibold text-ink hover:border-[var(--border-color)]"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <label className="block">
              <span className="font-mono text-[10px] text-muted">Header: X-API-Key</span>
              <input
                type="text"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="mt-0.5 w-full rounded border border-hairline bg-paper px-2 py-1 font-mono text-[11px] text-ink"
              />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] text-muted">Header: Idempotency-Key</span>
              <input
                type="text"
                value={idemKey}
                onChange={(e) => setIdemKey(e.target.value)}
                className="mt-0.5 w-full rounded border border-hairline bg-paper px-2 py-1 font-mono text-[11px] text-ink"
              />
            </label>
          </div>

          {ep.hasBody && (
            <div className="space-y-1.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                Request JSON (editable, ConfigDict extra=&quot;forbid&quot;)
              </div>
              <textarea
                value={requestJson}
                onChange={(e) => setRequestJson(e.target.value)}
                rows={7}
                spellCheck={false}
                className="w-full rounded-md border border-hairline bg-[var(--bg-subtle)]/70 p-2.5 font-mono text-xs text-ink focus:outline-none focus:border-[var(--border-color)]"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
              Response ({httpStatusLabel})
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
