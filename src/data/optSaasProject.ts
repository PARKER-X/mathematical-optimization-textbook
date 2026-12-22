import { refText } from "@/lib/numbering.mjs";

const ch = (to: string) => refText(to, "short");

export interface CodeAnnotation {
  lines: string;
  startLine: number;
  endLine: number;
  title: string;
  desc: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface ProjectFile {
  path: string;
  folder: "CORE" | "MODELS" | "SOLVERS" | "TESTS" | "INFRA";
  dotColor: string;
  badge: string;
  badgeColor: string;
  whyExists: string;
  calledBy: string[];
  calls: string[];
  readsWrites: string;
  code: string;
  annotations: CodeAnnotation[];
  quiz: QuizQuestion[];
}

export interface LessonLineGuide {
  lines: string;
  startLine: number;
  endLine: number;
  title: string;
  explanation: string;
}

export interface WalkthroughStep {
  step: string;
  detail: string;
}

export interface LessonStep {
  id: number;
  title: string;
  badge: string;
  badgeColor: string;
  goal: string;
  problemStatement: string;
  plainEnglish: string;
  mathBridge: string;
  handWorkedTrace: string;
  stepByStepWalkthrough: WalkthroughStep[];
  productionEngineering: string;
  saasPlaybook: string;
  file: string;
  command: string;
  checkpoint: string;
  simulatedOutput: string;
  lineGuides: LessonLineGuide[];
  quiz: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  code: string;
}

export const OPT_SAAS_FILES: ProjectFile[] = [
  {
    path: "main.py",
    folder: "CORE",
    dotColor: "#fdba74",
    badge: "08 FastAPI",
    badgeColor: "#fdba74",
    whyExists: "HTTP front door: validates payloads with Pydantic, enqueues optimization jobs, and serves 202/200 responses.",
    calledBy: ["uvicorn / client"],
    calls: ["schemas.py", "queue_worker.py", "engine.py"],
    readsWrites: "Reads job status & duals from job store; writes idempotent tenant-scoped queued jobs.",
    code: `import os
from fastapi import FastAPI, BackgroundTasks, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError
from typing import Optional
import uuid
from schemas import ProductionRequest, ScenarioCompareRequest, JobResponse
from engine import execute_pipeline
from queue_worker import JOBS, IDEMPOTENCY, JOBS_LOCK, run_optimization_job

app = FastAPI(title="OptSaaS Production Engine", version="1.0.0")
origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

def _require_org(x_api_key: Optional[str]) -> str:
    if not x_api_key or not x_api_key.strip():
        raise HTTPException(status_code=401, detail="Missing X-API-Key header")
    return x_api_key.strip()

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/v1/jobs", response_model=JobResponse, status_code=202)
def submit_job(
    req: ProductionRequest,
    bg: BackgroundTasks,
    x_api_key: Optional[str] = Header(default=None),
    idempotency_key: Optional[str] = Header(default=None),
):
    org_id = _require_org(x_api_key)
    with JOBS_LOCK:
        if idempotency_key and (org_id, idempotency_key) in IDEMPOTENCY:
            existing = JOBS[IDEMPOTENCY[(org_id, idempotency_key)]]
            return {k: v for k, v in existing.items() if k != "org_id"}
        job_id = str(uuid.uuid4())
        JOBS[job_id] = {"job_id": job_id, "org_id": org_id, "status": "QUEUED", "result": None}
        if idempotency_key:
            IDEMPOTENCY[(org_id, idempotency_key)] = job_id
        snapshot = {k: v for k, v in JOBS[job_id].items() if k != "org_id"}
    bg.add_task(run_optimization_job, job_id, req)
    return snapshot

@app.get("/v1/jobs/{job_id}", response_model=JobResponse)
def get_job(job_id: str, x_api_key: Optional[str] = Header(default=None)):
    org_id = _require_org(x_api_key)
    with JOBS_LOCK:
        job = JOBS.get(job_id)
        if not job or job["org_id"] != org_id:
            raise HTTPException(status_code=404, detail="Job not found")
        return {k: v for k, v in job.items() if k != "org_id"}

@app.get("/v1/jobs/{job_id}/duals")
def get_job_duals(job_id: str, x_api_key: Optional[str] = Header(default=None)):
    job = get_job(job_id, x_api_key)
    if job["status"] != "COMPLETED":
        raise HTTPException(status_code=409, detail=f"Job status is {job['status']}, wait for COMPLETED")
    res = job.get("result") or {}
    if res.get("shadow_prices") is None:
        raise HTTPException(status_code=409, detail="Shadow prices are unavailable for integer (ILP) or infeasible solves")
    return {"job_id": job_id, "shadow_prices": res["shadow_prices"], "slack": res.get("slack")}

@app.post("/v1/scenarios/compare")
def compare_scenarios(req: ScenarioCompareRequest, x_api_key: Optional[str] = Header(default=None)):
    _require_org(x_api_key)
    base_data = req.base.model_dump()
    lp_req = ProductionRequest.model_validate({**base_data, "integer_only": False})
    ilp_req = ProductionRequest.model_validate({**base_data, "integer_only": True})
    try:
        alt_req = ProductionRequest.model_validate({
            **base_data,
            "machining_hours": base_data["machining_hours"] + req.machining_delta,
            "assembly_hours": base_data["assembly_hours"] + req.assembly_delta,
        })
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=exc.errors())
    lp = execute_pipeline(lp_req)
    ilp = execute_pipeline(ilp_req)
    what_if = execute_pipeline(alt_req)
    gap = round(lp["objective"] - ilp["objective"], 2) if lp["x"] and ilp["x"] else None
    base_ref = ilp if req.base.integer_only else lp
    delta_obj = round(what_if["objective"] - base_ref["objective"], 2) if what_if["x"] and base_ref["x"] else None
    return {"lp": lp, "ilp": ilp, "integrality_gap": gap, "what_if": what_if, "delta_objective": delta_obj}`,
    annotations: [
      {
        lines: "L1-L22",
        startLine: 1,
        endLine: 22,
        title: "CORS & API-Key Auth Guard",
        desc: "Configures env-driven CORS origins and enforces X-API-Key presence (HTTP 401 when blank/missing).",
      },
      {
        lines: "L28-L45",
        startLine: 28,
        endLine: 45,
        title: "202 Accepted Tenant-Scoped & Idempotent Submit",
        desc: "Deduplicates retries via (org_id, Idempotency-Key), stores QUEUED state under lock, and returns snapshot before background dispatch.",
      },
      {
        lines: "L47-L88",
        startLine: 47,
        endLine: 88,
        title: "Polling, 409 Duals Guard & Re-Validated Compare",
        desc: "Enforces tenant isolation on GET /v1/jobs/{id}, raises 409 on premature or ILP /duals calls, and re-validates scenario deltas via ProductionRequest.model_validate().",
      },
    ],
    quiz: [
      {
        question: "Why does POST /v1/jobs return HTTP 202 instead of 200?",
        options: [
          "To enable CORS",
          "Because the optimization job is queued for async background execution",
          "To compress JSON",
        ],
        correctIndex: 1,
        explanation: "Solves can take seconds or minutes, so HTTP 202 lets browsers poll cleanly without hitting gateway timeouts.",
      },
      {
        question: "Why does GET /v1/jobs/{id}/duals return 409 Conflict when integer_only=True?",
        options: [
          "Discrete integer lattices do not have continuous LP shadow prices",
          "PostgreSQL locks the table",
          "UUIDs expire after 10 seconds",
        ],
        correctIndex: 0,
        explanation: "Marginal shadow prices measure smooth derivative changes on LP boundaries, which are undefined at discrete integer points.",
      },
      {
        question: "What happens if get_job receives an unknown job_id or a different tenant X-API-Key?",
        options: ["Returns 404 Not Found", "Starts a new solve", "Returns empty dict"],
        correctIndex: 0,
        explanation: "Returning 404 for both missing IDs and cross-tenant IDs prevents leaking whether another company's job UUID exists.",
      },
    ],
  },
  {
    path: "schemas.py",
    folder: "CORE",
    dotColor: "#5eead4",
    badge: "01 Validation",
    badgeColor: "#5eead4",
    whyExists: "Enforces strict domain invariants (positive capacities, non-negative profits) before building any matrix.",
    calledBy: ["main.py", "engine.py", "queue_worker.py", "solvers/validator.py", "solvers/diagnostics.py", "tests/test_optimization.py"],
    calls: ["pydantic"],
    readsWrites: "Pure immutable data contracts.",
    code: `from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Dict, Any

class ProductionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    machining_hours: float = Field(default=100.0, gt=0, le=1_000_000)
    assembly_hours: float = Field(default=80.0, gt=0, le=1_000_000)
    profit_valve: float = Field(default=40.0, ge=0, le=1_000_000)
    profit_pump: float = Field(default=50.0, ge=0, le=1_000_000)
    integer_only: bool = Field(default=False)
    overtime_cost_machining: float = Field(default=0.0, ge=0)
    overtime_cost_assembly: float = Field(default=0.0, ge=0)

class ScenarioCompareRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    base: ProductionRequest = Field(default_factory=ProductionRequest)
    machining_delta: float = Field(default=0.0, ge=-90.0, le=100_000)
    assembly_delta: float = Field(default=10.0, ge=-70.0, le=100_000)

class JobResponse(BaseModel):
    job_id: str
    status: str
    result: Optional[Dict[str, Any]] = None`,
    annotations: [
      {
        lines: "L4-L12",
        startLine: 4,
        endLine: 12,
        title: "Strict Domain Bounds, Overtime Hurdle & Finite Numbers",
        desc: "ConfigDict(extra='forbid', allow_inf_nan=False) rejects unknown JSON keys, NaN, Inf, negative hours, and runaway capacities > 1e6.",
      },
      {
        lines: "L14-L23",
        startLine: 14,
        endLine: 23,
        title: "Scenario Override & Unified Job Contracts",
        desc: "Validates what-if capacity shifts alongside standard QUEUED/RUNNING/COMPLETED/FAILED JobResponse snapshots.",
      },
    ],
    quiz: [
      {
        question: "What does Field(gt=0, le=1_000_000) guarantee on machining_hours?",
        options: ["It is an integer", "It must be strictly positive and bounded below 1M hours", "It defaults to 0"],
        correctIndex: 1,
        explanation: "Bounding both lower (> 0) and upper (<= 1e6) values blocks physically impossible inputs and prevents runaway resource requests.",
      },
      {
        question: "What does integer_only=True switch the model from?",
        options: ["LP to ILP", "NLP to LP", "QP to SOCP"],
        correctIndex: 0,
        explanation: "Continuous LP lets fractions like 3.33 valves appear; ILP restricts variables to whole integers.",
      },
      {
        question: "Why validate inputs in schemas.py instead of inside the solver?",
        options: [
          "Solvers cannot parse JSON",
          "Fail fast with clear 422 errors before allocating solver memory",
          "To skip Simplex",
        ],
        correctIndex: 1,
        explanation: "HTTP 422 ingress rejection protects worker CPU/RAM pools from malformed client requests.",
      },
    ],
  },
  {
    path: "engine.py",
    folder: "CORE",
    dotColor: "#86efac",
    badge: "03 Engine",
    badgeColor: "#86efac",
    whyExists: "Orchestrates the 5-stage pipeline: validate -> build model -> solve -> verify feasibility -> extract duals.",
    calledBy: ["main.py", "queue_worker.py", "tests/test_optimization.py"],
    calls: ["models/production_lp.py", "models/facility_milp.py", "models/portfolio_qp.py", "solvers/validator.py", "solvers/sensitivity.py", "solvers/diagnostics.py"],
    readsWrites: "Produces verified primal solution, objective, slack, diagnostics, and shadow prices.",
    code: `from schemas import ProductionRequest
from models.production_lp import solve_production_model
from models.facility_milp import solve_facility_location
from models.portfolio_qp import solve_portfolio
from solvers.validator import verify_solution
from solvers.sensitivity import compute_shadow_prices
from solvers.diagnostics import diagnose_production_conflict

def execute_pipeline(req: ProductionRequest) -> dict:
    # 1. Build & solve LP or ILP via HiGHS
    raw = solve_production_model(
        b_mach=req.machining_hours,
        b_asm=req.assembly_hours,
        c_valve=req.profit_valve,
        c_pump=req.profit_pump,
        integer_only=req.integer_only,
    )
    if raw["x"] is None:
        return {**raw, "shadow_prices": None, "diagnosis": diagnose_production_conflict(req)}
    # 2. Independently verify every constraint
    verify_solution(raw["x"], req)
    # 3. Extract economic shadow prices & allowable RHS intervals (for LP)
    duals = (
        compute_shadow_prices(
            raw,
            req.overtime_cost_machining,
            req.overtime_cost_assembly,
            req.machining_hours,
            req.assembly_hours,
            req.profit_valve,
            req.profit_pump,
        )
        if not req.integer_only
        else None
    )
    return {**raw, "shadow_prices": duals}

def dispatch_model(kind: str, payload: dict) -> dict:
    if kind == "facility":
        return solve_facility_location(**payload)
    if kind == "portfolio":
        return solve_portfolio(**payload)
    return execute_pipeline(ProductionRequest(**payload))`,
    annotations: [
      {
        lines: "L9-L19",
        startLine: 9,
        endLine: 19,
        title: "Model Solve & Plain-English Infeasibility Fallback",
        desc: "Delegates HiGHS solving to production_lp.py and routes failed solves to solvers/diagnostics.py.",
      },
      {
        lines: "L20-L43",
        startLine: 20,
        endLine: 43,
        title: "Verification, Overtime-Adjusted Duals & Dispatch",
        desc: "Verifies constraints within 1e-6, scores overtime net ROI + allowable RHS intervals via sensitivity.py, and routes facility/portfolio models.",
      },
    ],
    quiz: [
      {
        question: "Why are shadow prices omitted when integer_only=True?",
        options: [
          "ILPs do not have continuous dual variables in the standard LP sense",
          "Python cannot compute them",
          "They are always negative",
        ],
        correctIndex: 0,
        explanation: "Because integer constraints create step boundaries, infinitesimal +1h slopes are either zero or discontinuous.",
      },
      {
        question: "Why run verify_solution() after the solver finishes?",
        options: [
          "To catch floating-point tolerance violations or unit bugs",
          "To make the solver faster",
          "To generate HTML",
        ],
        correctIndex: 0,
        explanation: "Independent arithmetic checking acts as an airbag against sign typos or unit conversion errors in matrix assembly.",
      },
      {
        question: "Which module builds the LP/ILP matrices?",
        options: ["main.py", "models/production_lp.py", "schemas.py"],
        correctIndex: 1,
        explanation: "Separation of concerns isolates mathematical matrix assembly cleanly inside models/.",
      },
    ],
  },
  {
    path: "queue_worker.py",
    folder: "CORE",
    dotColor: "#fcd34d",
    badge: "08 Worker",
    badgeColor: "#fcd34d",
    whyExists: "Isolates CPU-bound optimization execution and tracks job lifecycle (QUEUED -> RUNNING -> COMPLETED/FAILED).",
    calledBy: ["main.py"],
    calls: ["schemas.py", "engine.py"],
    readsWrites: "Updates JOBS and IDEMPOTENCY stores safely under lock.",
    code: `import threading
from typing import Dict, Any, Tuple
from schemas import ProductionRequest
from engine import execute_pipeline

JOBS: Dict[str, Dict[str, Any]] = {}
IDEMPOTENCY: Dict[Tuple[str, str], str] = {}
JOBS_LOCK = threading.Lock()

def run_optimization_job(job_id: str, req: ProductionRequest) -> None:
    with JOBS_LOCK:
        if job_id not in JOBS:
            return
        JOBS[job_id]["status"] = "RUNNING"
    try:
        result = execute_pipeline(req)
        with JOBS_LOCK:
            JOBS[job_id]["status"] = "COMPLETED"
            JOBS[job_id]["result"] = result
    except Exception as exc:
        with JOBS_LOCK:
            JOBS[job_id]["status"] = "FAILED"
            JOBS[job_id]["result"] = {"error": str(exc)}`,
    annotations: [
      {
        lines: "L10-L23",
        startLine: 10,
        endLine: 23,
        title: "Safe Lifecycle Wrapper",
        desc: "Guards missing IDs, transitions status under lock, and captures exceptions cleanly so worker crashes never leave jobs stuck in RUNNING.",
      },
    ],
    quiz: [
      {
        question: "What status is set if execute_pipeline raises an exception?",
        options: ["QUEUED", "FAILED", "OPTIMAL"],
        correctIndex: 1,
        explanation: "Marking FAILED inside the except block guarantees crashed solves never leave polling clients stuck in RUNNING.",
      },
      {
        question: "In production, what replaces the in-memory JOBS dict + BackgroundTasks?",
        options: ["PostgreSQL + Redis/Celery worker containers", "CSS", "LocalStorage"],
        correctIndex: 0,
        explanation: "Dedicated Redis + Celery/ARQ worker pods survive container restarts and isolate heavy C++ solver RAM.",
      },
      {
        question: "Why transition to RUNNING before calling execute_pipeline?",
        options: [
          "So polling clients know a worker picked up the job",
          "To reset the UUID",
          "To skip validation",
        ],
        correctIndex: 0,
        explanation: "Separating RUNNING updates outside CPU solve time keeps GET polls non-blocking and accurate.",
      },
    ],
  },
  {
    path: "models/production_lp.py",
    folder: "MODELS",
    dotColor: "#c4b5fd",
    badge: "02 LP / ILP",
    badgeColor: "#c4b5fd",
    whyExists: "Formulates the workshop resource-allocation model (2x1 + x2 <= b1, x1 + 2x2 <= b2) and solves with HiGHS.",
    calledBy: ["engine.py"],
    calls: ["scipy.optimize.milp / linprog"],
    readsWrites: "Returns optimal x*, objective Z*, and constraint slacks.",
    code: `import numpy as np
from scipy.optimize import linprog, milp, LinearConstraint, Bounds

def solve_production_model(
    b_mach: float, b_asm: float, c_valve: float, c_pump: float, integer_only: bool = False
) -> dict:
    c = np.array([-c_valve, -c_pump], dtype=float)
    A = np.array([[2.0, 1.0], [1.0, 2.0]])
    b = np.array([b_mach, b_asm], dtype=float)

    if not integer_only:
        res = linprog(c, A_ub=A, b_ub=b, bounds=[(0, None), (0, None)], method="highs", options={"time_limit": 30.0})
        if not res.success or res.x is None:
            return {"status": res.message, "x": None, "objective": None, "slack": None, "raw_duals": None, "mip_gap": 0.0}
        duals = [float(-v) + 0.0 for v in res.ineqlin.marginals]
        slack = res.slack.tolist()
        x_val = {"valves": float(res.x[0]) + 0.0, "pumps": float(res.x[1]) + 0.0}
    else:
        constraints = LinearConstraint(A, -np.inf, b)
        res = milp(c=c, integrality=[1, 1], bounds=Bounds(0, np.inf), constraints=constraints, options={"time_limit": 30.0, "mip_rel_gap": 0.0})
        if res.x is None:
            return {"status": res.message, "x": None, "objective": None, "slack": None, "raw_duals": None, "mip_gap": None}
        duals = None
        x_snap = np.round(res.x)
        slack = (b - A @ x_snap).tolist()
        x_val = {"valves": int(x_snap[0]), "pumps": int(x_snap[1])}

    return {
        "status": "Optimal" if res.success else res.message,
        "x": x_val,
        "objective": float(-res.fun) + 0.0,
        "slack": {"machining": float(slack[0]) + 0.0, "assembly": float(slack[1]) + 0.0},
        "raw_duals": duals,
        "mip_gap": float(getattr(res, "mip_gap", 0.0)) if integer_only else 0.0,
    }`,
    annotations: [
      {
        lines: "L7-L9",
        startLine: 7,
        endLine: 9,
        title: "Negated Cost Vector for Maximization",
        desc: "SciPy minimizes c^T x by default, so maximizing profit c_valve*x1 + c_pump*x2 minimizes -c^T x.",
      },
      {
        lines: "L11-L17",
        startLine: 11,
        endLine: 17,
        title: "Continuous LP via HiGHS (With Time Limit)",
        desc: "Solves LP with explicit 30s time limit, guards against failure, flips dual marginals, and strips -0.0.",
      },
      {
        lines: "L18-L26",
        startLine: 18,
        endLine: 26,
        title: "Pure Integer ILP via Branch & Cut",
        desc: "Passes integrality=[1, 1], 30s timeout, and 0.0% MIP gap to scipy.optimize.milp and snaps integer solutions cleanly.",
      },
    ],
    quiz: [
      {
        question: "Why is c defined as [-c_valve, -c_pump]?",
        options: [
          "Profit is negative",
          "SciPy linprog/milp minimizes by default, so max(c^T x) = -min(-c^T x)",
          "HiGHS requires negative inputs",
        ],
        correctIndex: 1,
        explanation: "Every standard LP solver minimizes c^T x; negating coefficients lets the exact same simplex engine maximize profit.",
      },
      {
        question: "What does integrality=[1, 1] enforce?",
        options: ["Binary variables only", "Both x1 and x2 must be integers", "Non-negativity"],
        correctIndex: 1,
        explanation: "Passing 1 tells HiGHS Branch-and-Cut to restrict both production quantities to whole integers.",
      },
      {
        question: "How is slack computed for Ax <= b?",
        options: ["A @ x - b", "b - A @ x", "c^T x"],
        correctIndex: 1,
        explanation: "Unused resource slack s = b - A @ x >= 0 equals available capacity minus capacity consumed.",
      },
    ],
  },
  {
    path: "models/facility_milp.py",
    folder: "MODELS",
    dotColor: "#86efac",
    badge: "03 MILP",
    badgeColor: "#86efac",
    whyExists: "Capacitated Facility Location MILP: binary warehouse openings y_i coupled with continuous shipping flows x_ij.",
    calledBy: ["engine.py"],
    calls: ["pulp"],
    readsWrites: "Returns open facilities, customer allocations, and total cost.",
    code: `import pulp

def solve_facility_location(warehouses, customers, fixed_cost, cap, demand, ship_cost):
    m = pulp.LpProblem("Facility_Location", pulp.LpMinimize)
    y = pulp.LpVariable.dicts("open", warehouses, cat="Binary")
    x = pulp.LpVariable.dicts("ship", [(i, j) for i in warehouses for j in customers], lowBound=0)

    def get_cost(i, j):
        if (i, j) in ship_cost:
            return ship_cost[(i, j)]
        if f"{i}->{j}" in ship_cost:
            return ship_cost[f"{i}->{j}"]
        if isinstance(ship_cost.get(i), dict) and j in ship_cost[i]:
            return ship_cost[i][j]
        raise KeyError(f"Missing freight cost for route {i}->{j}")

    m += (
        pulp.lpSum(fixed_cost[i] * y[i] for i in warehouses)
        + pulp.lpSum(get_cost(i, j) * x[i, j] for i in warehouses for j in customers)
    )
    for j in customers:
        m += pulp.lpSum(x[i, j] for i in warehouses) == demand[j]
    for i in warehouses:
        m += pulp.lpSum(x[i, j] for j in customers) <= cap[i] * y[i]
        for j in customers:
            m += x[i, j] <= min(cap[i], demand[j]) * y[i]

    m.solve(pulp.PULP_CBC_CMD(msg=False, timeLimit=30, gapRel=0.01, threads=1))
    if m.status != pulp.LpStatusOptimal:
        return {"status": pulp.LpStatus[m.status], "cost": None, "open": [], "shipments": {}}
    return {
        "status": "Optimal",
        "cost": pulp.value(m.objective),
        "open": [i for i in warehouses if (pulp.value(y[i]) or 0) > 0.5],
        "shipments": {f"{i}->{j}": pulp.value(x[i, j]) for i in warehouses for j in customers if (pulp.value(x[i, j]) or 0) > 1e-6},
    }`,
    annotations: [
      {
        lines: "L5-L15",
        startLine: 5,
        endLine: 15,
        title: "Mixed Variables & Fail-Loud Route Cost Lookup",
        desc: "y[i] is Binary {0,1} (open/close); x[i,j] >= 0 is continuous freight, raising KeyError on missing lanes rather than silently assuming $0 shipping.",
      },
      {
        lines: "L21-L26",
        startLine: 21,
        endLine: 26,
        title: "Demand Conservation & Disaggregate Linking Cuts",
        desc: "Demand equalities plus cap[i]*y[i] and x[i,j] <= min(cap[i], demand[j])*y[i] tighten the LP relaxation.",
      },
    ],
    quiz: [
      {
        question: "If y[i] = 0, what does sum(x[i, j]) <= cap[i] * y[i] force?",
        options: ["All shipments from i must be 0", "Customer demand becomes 0", "Cost doubles"],
        correctIndex: 0,
        explanation: "Multiplying capacity by y[i]=0 sets the upper bound to zero, shutting down every outbound lane cleanly.",
      },
      {
        question: "Why must get_cost() raise KeyError on a missing lane instead of defaulting to 0.0?",
        options: [
          "Silent 0.0 freight fools the solver into shipping everything down unpriced lanes",
          "PuLP crashes on floats",
          "To slow down Python",
        ],
        correctIndex: 0,
        explanation: "Missing data must fail loudly; defaulting unknown shipping costs to $0/unit makes unpriced routes look free.",
      },
      {
        question: "What tightens the LP relaxation of Facility Location?",
        options: ["Setting M=10^9", "Adding disaggregate cuts x_ij <= demand[j] * y_i", "Removing demand"],
        correctIndex: 1,
        explanation: "Disaggregate bounds block weak fractional warehouse openings without excluding any valid integer plan.",
      },
    ],
  },
  {
    path: "models/portfolio_qp.py",
    folder: "MODELS",
    dotColor: "#93c5fd",
    badge: "04 Convex QP",
    badgeColor: "#93c5fd",
    whyExists: "Markowitz minimum-variance portfolio optimization using CVXPY Disciplined Convex Programming.",
    calledBy: ["engine.py"],
    calls: ["cvxpy", "numpy"],
    readsWrites: "Returns globally optimal asset weights w* and minimum volatility.",
    code: `import cvxpy as cp
import numpy as np

def solve_portfolio(mu, Sigma, target_return: float, max_weight: float = 1.0) -> dict:
    mu_arr = np.asarray(mu, dtype=float)
    Sigma_arr = np.asarray(Sigma, dtype=float)
    n = len(mu_arr)
    if Sigma_arr.shape != (n, n):
        raise ValueError(f"Expected {n}x{n} covariance matrix, got {Sigma_arr.shape}")
    if target_return > float(np.max(mu_arr)) or max_weight * n < 1.0 - 1e-9:
        return {"status": "infeasible", "weights": None, "std_dev": None}
    Sigma_sym = 0.5 * (Sigma_arr + Sigma_arr.T)
    eigvals, eigvecs = np.linalg.eigh(Sigma_sym)
    Sigma_psd = eigvecs @ np.diag(np.maximum(eigvals, 0.0)) @ eigvecs.T
    w = cp.Variable(n)
    risk = cp.quad_form(w, cp.psd_wrap(Sigma_psd))
    prob = cp.Problem(
        cp.Minimize(risk),
        [mu_arr @ w >= target_return, cp.sum(w) == 1, w >= 0, w <= max_weight],
    )
    try:
        prob.solve()
    except cp.SolverError as exc:
        return {"status": f"SolverError: {exc}", "weights": None, "std_dev": None}
    if prob.status not in (cp.OPTIMAL, cp.OPTIMAL_INACCURATE) or w.value is None:
        return {"status": prob.status, "weights": None, "std_dev": None}
    return {
        "status": prob.status,
        "weights": np.round(w.value, 4).tolist(),
        "std_dev": round(float(np.sqrt(max(0.0, float(prob.value)))), 4),
    }`,
    annotations: [
      {
        lines: "L4-L16",
        startLine: 4,
        endLine: 16,
        title: "Shape Check, Feasibility Pre-Screen & Eigenvalue PSD Clip",
        desc: "Validates matrix dimensions, rejects impossible target_return/max_weight upfront, and projects slight negative eigenvalues cleanly to PSD.",
      },
      {
        lines: "L17-L31",
        startLine: 17,
        endLine: 31,
        title: "Solve Global QP & Guard SolverError",
        desc: "Minimizes quadratic risk under simplex & diversification caps, guards SolverError/infeasibility, and clamps variance before sqrt.",
      },
    ],
    quiz: [
      {
        question: "Why is any KKT solution to Markowitz QP guaranteed to be global?",
        options: ["Covariance matrix Sigma is positive semidefinite (convex)", "It uses random restarts", "It is linear"],
        correctIndex: 0,
        explanation: "A PSD quadratic form creates a bowl-shaped convex objective with no spurious local traps.",
      },
      {
        question: "What does cp.sum(w) == 1 enforce?",
        options: ["100% of capital is invested", "No asset exceeds 1%", "Zero risk"],
        correctIndex: 0,
        explanation: "Portfolio weights represent fractions of total capital totaling 100%.",
      },
      {
        question: "What does w >= 0 forbid?",
        options: ["Diversification", "Short-selling", "Positive returns"],
        correctIndex: 1,
        explanation: "Non-negative weights prevent borrowing/shorting assets below 0% allocation.",
      },
    ],
  },
  {
    path: "solvers/validator.py",
    folder: "SOLVERS",
    dotColor: "#f9a8d4",
    badge: "06 Verify",
    badgeColor: "#f9a8d4",
    whyExists: "Independent mathematical sanity check: verifies primal feasibility and integrality within 1e-6 tolerance.",
    calledBy: ["engine.py", "tests/test_optimization.py"],
    calls: ["schemas.py"],
    readsWrites: "Raises ValueError if any constraint or finiteness check is violated.",
    code: `import math
from schemas import ProductionRequest

def verify_solution(x: dict, req: ProductionRequest, tol: float = 1e-6) -> None:
    v, p = x["valves"], x["pumps"]
    if not (math.isfinite(v) and math.isfinite(p)):
        raise ValueError("Non-finite solution value")
    if req.integer_only:
        if abs(v - round(v)) > tol or abs(p - round(p)) > tol:
            raise ValueError("Integrality violated")
        v, p = int(round(v)), int(round(p))
    if v < -tol or p < -tol:
        raise ValueError("Negative production quantity detected")
    if 2 * v + p > req.machining_hours + tol:
        raise ValueError("Machining capacity violated")
    if v + 2 * p > req.assembly_hours + tol:
        raise ValueError("Assembly capacity violated")`,
    annotations: [
      {
        lines: "L4-L17",
        startLine: 4,
        endLine: 17,
        title: "Finiteness, Integer Snap & Tolerance Check",
        desc: "Guards NaN/Inf, snaps discrete variables to exact integers before verifying Ax <= b, and enforces 1e-6 tolerance.",
      },
    ],
    quiz: [
      {
        question: "Why allow a small tolerance tol=1e-6?",
        options: [
          "Floating-point arithmetic produces values like 39.999999999",
          "To ignore constraints",
          "To speed up Python",
        ],
        correctIndex: 0,
        explanation: "IEEE-754 floating-point math introduces tiny ~1e-14 noise; tol=1e-6 catches genuine violations without false alarms.",
      },
      {
        question: "What does verify_solution do if assembly capacity is exceeded?",
        options: ["Logs a warning", "Raises ValueError so invalid plans never ship", "Rounds down"],
        correctIndex: 1,
        explanation: "Failing loudly converts the job to FAILED rather than trusting an infeasible production schedule.",
      },
      {
        question: "When is integrality checked?",
        options: ["Always", "Only when req.integer_only is True", "Never"],
        correctIndex: 1,
        explanation: "Continuous LP runs permit fractional optimal mixes like 3.33 valves.",
      },
    ],
  },
  {
    path: "solvers/sensitivity.py",
    folder: "SOLVERS",
    dotColor: "#c4b5fd",
    badge: "02 Duality",
    badgeColor: "#c4b5fd",
    whyExists: "Translates raw LP dual marginals into plain-English economic shadow prices, allowable RHS intervals, and net overtime ROI.",
    calledBy: ["engine.py"],
    calls: [],
    readsWrites: "Reads raw_duals and RHS capacities from LP output.",
    code: `from typing import Optional

def _allowable_interval(
    b_val: float,
    b_other: float,
    c_self: float = 40.0,
    c_other: float = 50.0,
) -> list:
    if c_self <= 0.0 and c_other <= 0.0:
        return [0.0, None]
    eps_c = 1e-9 * max(1.0, c_self, c_other)
    eps_b = 1e-7 * max(1.0, b_val, b_other)
    if c_self >= 2.0 * c_other - eps_c:
        bp = 2.0 * b_other
        low, high = (0.0, bp) if b_val < bp - eps_b else (bp, None)
    elif c_other >= 2.0 * c_self - eps_c:
        bp = b_other / 2.0
        low, high = (0.0, bp) if b_val < bp - eps_b else (bp, None)
    else:
        lo_bp, hi_bp = b_other / 2.0, 2.0 * b_other
        if b_val < lo_bp - eps_b:
            low, high = 0.0, lo_bp
        elif b_val < hi_bp - eps_b:
            low, high = lo_bp, hi_bp
        else:
            low, high = hi_bp, None
    return [round(low, 2) + 0.0, round(high, 2) + 0.0 if high is not None else None]

def compute_shadow_prices(
    raw: dict,
    ot_mach: float = 0.0,
    ot_asm: float = 0.0,
    b_mach: Optional[float] = None,
    b_asm: Optional[float] = None,
    c_valve: float = 40.0,
    c_pump: float = 50.0,
) -> dict:
    duals = raw.get("raw_duals") or [0.0, 0.0]
    y_mach, y_asm = float(duals[0]), float(duals[1])
    net_mach, net_asm = round(y_mach - ot_mach, 2) + 0.0, round(y_asm - ot_asm, 2) + 0.0
    if y_mach <= 1e-6 and y_asm <= 1e-6:
        rec = "Neither resource is binding (zero shadow prices)"
    elif max(net_mach, net_asm) <= 1e-6:
        rec = "Overtime cost exceeds marginal shadow value — do not add overtime"
    elif abs(net_asm - net_mach) <= 1e-6:
        rec = "Equal net marginal value on both resources"
    elif net_asm > net_mach:
        rec = f"Expand Assembly first (net +{net_asm} USD/hr after overtime)"
    else:
        rec = f"Expand Machining first (net +{net_mach} USD/hr after overtime)"
    allowable_rhs = None
    if b_mach is not None and b_asm is not None:
        allowable_rhs = {
            "machining": _allowable_interval(float(b_mach), float(b_asm), float(c_valve), float(c_pump)),
            "assembly": _allowable_interval(float(b_asm), float(b_mach), float(c_pump), float(c_valve)),
        }
    return {
        "machining_usd_per_hr": round(y_mach, 4) + 0.0,
        "assembly_usd_per_hr": round(y_asm, 4) + 0.0,
        "net_overtime_roi": {"machining": net_mach, "assembly": net_asm},
        "allowable_rhs": allowable_rhs,
        "recommendation": rec,
    }`,
    annotations: [
      {
        lines: "L3-L27",
        startLine: 3,
        endLine: 27,
        title: "Exact Basis-Stability Allowable RHS Intervals",
        desc: "Computes exact LP basis-stability breakpoints from active constraints and the (c1, c2) profit ratio, matching solveWorkshopExact() even when c1/c2 is outside [0.5, 2.0].",
      },
      {
        lines: "L29-L50",
        startLine: 29,
        endLine: 50,
        title: "Economic Interpretation & Overtime Cost Hurdle",
        desc: "Compares marginal profit y_i against weekend overtime cost ot_i so managers never lose money buying expensive overtime.",
      },
      {
        lines: "L51-L63",
        startLine: 51,
        endLine: 63,
        title: "Allowable RHS & Rounded ROI Output",
        desc: "Strips -0.0 and returns gross shadow prices, net overtime ROI, and allowable RHS basis intervals.",
      },
    ],
    quiz: [
      {
        question: "If Machining has positive slack > 0, what must its shadow price equal?",
        options: ["0.0 (by Complementary Slackness)", "40.0", "100.0"],
        correctIndex: 0,
        explanation: "Unused capacity is already sitting idle on the floor, so 1 extra hour adds $0 profit.",
      },
      {
        question: "If Assembly's shadow price is $20/hr and weekend overtime costs $25/hr, should management authorize Assembly overtime?",
        options: ["No — each overtime hour destroys $5/hr net profit", "Yes — shadow price is always net profit", "Only if x=0"],
        correctIndex: 0,
        explanation: "You only expand a bottleneck when shadow price y_i strictly exceeds overtime hurdle cost.",
      },
      {
        question: "Which resource should management expand first when net_asm > net_mach > 0?",
        options: ["Machining", "Assembly", "Neither"],
        correctIndex: 1,
        explanation: "Each extra hour on the resource with higher net ROI produces the largest profit gain.",
      },
    ],
  },
  {
    path: "tests/test_optimization.py",
    folder: "TESTS",
    dotColor: "#86efac",
    badge: "06 Pytest",
    badgeColor: "#86efac",
    whyExists: "Automated mathematical regression tests verifying optimal primal, dual, and integer solutions.",
    calledBy: ["pytest / CI"],
    calls: ["engine.py", "schemas.py", "solvers/validator.py", "main.py", "models/facility_milp.py"],
    readsWrites: "Asserts exact Strong Duality, ILP lattice, FastAPI 202/409/422 guards, and validator rejection.",
    code: `import pytest
from fastapi.testclient import TestClient
from main import app
from schemas import ProductionRequest
from engine import execute_pipeline
from models.facility_milp import solve_facility_location
from solvers.validator import verify_solution

client = TestClient(app)

def test_workshop_lp_strong_duality():
    req = ProductionRequest(machining_hours=100, assembly_hours=80, profit_valve=40, profit_pump=50)
    res = execute_pipeline(req)
    assert abs(res["x"]["valves"] - 40.0) < 1e-6
    assert abs(res["x"]["pumps"] - 20.0) < 1e-6
    assert abs(res["objective"] - 2600.0) < 1e-6
    assert abs(res["shadow_prices"]["machining_usd_per_hr"] - 10.0) < 1e-6
    assert abs(res["shadow_prices"]["assembly_usd_per_hr"] - 20.0) < 1e-6

def test_workshop_ilp_lattice():
    req = ProductionRequest(machining_hours=10.5, assembly_hours=11.0, profit_valve=40, profit_pump=30, integer_only=True)
    res = execute_pipeline(req)
    assert res["x"] == {"valves": 3, "pumps": 4}
    assert res["shadow_prices"] is None

def test_validator_rejects_over_capacity():
    req = ProductionRequest(machining_hours=100, assembly_hours=80)
    with pytest.raises(ValueError):
        verify_solution({"valves": 60, "pumps": 0}, req)

def test_api_ilp_duals_returns_409_and_422_forbids_typos():
    assert client.post("/v1/jobs", json={}).status_code == 401
    headers = {"X-API-Key": "demo-org"}
    bad = client.post("/v1/jobs", json={"asmbly_hours": 80}, headers=headers)
    assert bad.status_code == 422
    job = client.post(
        "/v1/jobs",
        json={"machining_hours": 10.5, "assembly_hours": 11, "profit_valve": 40, "profit_pump": 30, "integer_only": True},
        headers=headers,
    ).json()
    assert client.get(f"/v1/jobs/{job['job_id']}/duals", headers=headers).status_code == 409

def test_facility_missing_lane_raises_keyerror():
    with pytest.raises(KeyError):
        solve_facility_location(["N"], ["C1"], {"N": 40}, {"N": 100}, {"C1": 40}, {})`,
    annotations: [
      {
        lines: "L11-L24",
        startLine: 11,
        endLine: 24,
        title: "LP Strong Duality & ILP Lattice Tests",
        desc: "Locks in x*=(40,20), Strong Duality (100*10 + 80*20 = 2600), and discrete Branch-and-Cut.",
      },
      {
        lines: "L26-L45",
        startLine: 26,
        endLine: 45,
        title: "Validator, FastAPI 401/422/409 & Missing-Lane Tests",
        desc: "Exercises HTTP 401 missing-key guard, 422 extra='forbid', 409 ILP /duals guard, validator ValueError, and fail-loud freight keys.",
      },
    ],
    quiz: [
      {
        question: "What does 100 * 10 + 80 * 20 = 2600 verify?",
        options: ["Strong Duality (Primal = Dual)", "Infeasibility", "Degeneracy"],
        correctIndex: 0,
        explanation: "Primal objective matching dual objective certifies global optimality across the entire feasible region.",
      },
      {
        question: "Why use abs(val - expected) < 1e-6 instead of ==?",
        options: ["Floating-point solver precision", "Pytest requires it", "Integer rounding"],
        correctIndex: 0,
        explanation: "Continuous Simplex pivots can return 39.99999999999999 instead of exact 40.0.",
      },
      {
        question: "Why test POST /v1/jobs with an intentional typo key like asmbly_hours?",
        options: ["To prove extra='forbid' returns 422 rather than silently solving default hours", "To warm cache", "To skip validation"],
        correctIndex: 0,
        explanation: "Silent typo ignoring is one of the costliest bugs in client-facing optimization APIs.",
      },
    ],
  },
  {
    path: "solvers/diagnostics.py",
    folder: "SOLVERS",
    dotColor: "#f9a8d4",
    badge: "06 IIS Debug",
    badgeColor: "#f9a8d4",
    whyExists: "Runs a Phase-I Elastic-Slack Relaxation LP with HiGHS to pinpoint exact constraint shortfalls and plain-English remediations.",
    calledBy: ["engine.py"],
    calls: ["schemas.py", "numpy", "scipy.optimize.linprog"],
    readsWrites: "Solves Phase-I min sum(u_i) relaxation and emits structured conflict action cards.",
    code: `import numpy as np
from scipy.optimize import linprog
from schemas import ProductionRequest

def diagnose_production_conflict(
    req: ProductionRequest, min_valves: float = 0.0, min_pumps: float = 0.0
) -> dict:
    # Phase-I Elastic-Slack LP (${ch("SOL-08")} & ${ch("PROD-05")}): minimize u_mach + u_asm
    # subject to 2*x1 + x2 - u_mach <= b_mach, x1 + 2*x2 - u_asm <= b_asm, u >= 0.
    c = np.array([0.0, 0.0, 1.0, 1.0], dtype=float)
    A_ub = np.array([[2.0, 1.0, -1.0, 0.0], [1.0, 2.0, 0.0, -1.0]], dtype=float)
    b_ub = np.array([req.machining_hours, req.assembly_hours], dtype=float)
    bounds = [(min_valves, None), (min_pumps, None), (0.0, None), (0.0, None)]
    res = linprog(c, A_ub=A_ub, b_ub=b_ub, bounds=bounds, method="highs")

    conflicts = []
    total_shortfall = 0.0
    if res.success and res.x is not None:
        u_mach = float(max(0.0, res.x[2]))
        u_asm = float(max(0.0, res.x[3]))
        total_shortfall = round(u_mach + u_asm, 4) + 0.0
        if u_mach > 1e-6:
            conflicts.append({
                "constraint": "machining_hours",
                "shortfall": round(u_mach, 4) + 0.0,
                "unit": "hours",
                "remediation": f"Add at least {u_mach:.2f} hr of Machining capacity (or lower minimum valve/pump commitments).",
            })
        if u_asm > 1e-6:
            conflicts.append({
                "constraint": "assembly_hours",
                "shortfall": round(u_asm, 4) + 0.0,
                "unit": "hours",
                "remediation": f"Add at least {u_asm:.2f} hr of Assembly capacity (or lower minimum valve/pump commitments).",
            })

    if not conflicts:
        conflicts.append({
            "constraint": "integrality_lattice",
            "shortfall": 0.0,
            "unit": "units",
            "remediation": "LP relaxation is feasible, but discrete integer bounds leave no valid integer mix. Relax integer_only or expand capacity.",
        })

    return {
        "infeasible": True,
        "method": "phase_1_elastic_slack",
        "total_elastic_shortfall": total_shortfall,
        "conflicts": conflicts,
        "recommended_action": conflicts[0]["remediation"],
    }`,
    annotations: [
      {
        lines: "L5-L14",
        startLine: 5,
        endLine: 14,
        title: "Phase-I Elastic-Slack LP Formulation",
        desc: "Augments Ax <= b with non-negative elastic slacks u_mach, u_asm >= 0 and minimizes u_mach + u_asm via HiGHS linprog.",
      },
      {
        lines: "L16-L49",
        startLine: 16,
        endLine: 49,
        title: "Exact Constraint Shortfalls & Plain-English IIS Cards",
        desc: "Translates non-zero elastic slacks into exact hour shortfalls and actionable remediation messages (falling back to integrality diagnostics if LP is feasible).",
      },
    ],
    quiz: [
      {
        question: "What does elastic slack minimization find when a customer dataset is infeasible?",
        options: [
          "The smallest constraint relaxation needed to restore feasibility",
          "Random weights",
          "Max profit",
        ],
        correctIndex: 0,
        explanation: "Elastic variables pinpoints exactly which warehouse or shift rule clashes and by how many units.",
      },
    ],
  },
  {
    path: "requirements.txt",
    folder: "INFRA",
    dotColor: "#fdba74",
    badge: "08 Deploy",
    badgeColor: "#fdba74",
    whyExists: "Pins exact Python web, math solver, and testing dependencies for deterministic local and CI runs.",
    calledBy: ["Dockerfile", "Developer venv"],
    calls: ["PyPI"],
    readsWrites: "Locks versions of FastAPI, Pydantic, SciPy/HiGHS, PuLP, CVXPY, pytest, and httpx.",
    code: `fastapi==0.115.0
uvicorn==0.32.0
pydantic==2.9.2
pydantic-settings==2.6.1
numpy==2.1.2
scipy==1.14.1
pulp==2.9.0
cvxpy==1.5.3
pytest==8.3.3
httpx==0.27.2
# Production worker + database drivers:
# psycopg[binary]==3.2.3
# redis==5.2.0
# arq==0.26.1
# python-multipart==0.0.17`,
    annotations: [
      {
        lines: "L1-L10",
        startLine: 1,
        endLine: 10,
        title: "Core Local Web & Open-Source Solver Stack",
        desc: "Zero commercial solver royalties: bundles MIT HiGHS, EPL CBC, Apache CLARABEL/OSQP, plus FastAPI + httpx TestClient.",
      },
      {
        lines: "L11-L15",
        startLine: 11,
        endLine: 15,
        title: "Multi-Container Production Extras",
        desc: "Postgres driver, Redis client, ARQ async workers, and multipart CSV upload support for cloud deployment.",
      },
    ],
    quiz: [
      {
        question: "Why pin solver library versions in requirements.txt?",
        options: [
          "So tie-breaking and tolerances stay reproducible across dev laptops and cloud workers",
          "Python requires version pins to import numpy",
          "To disable simplex",
        ],
        correctIndex: 0,
        explanation: "Reproducibility lets engineers replay last month's customer schedule exactly.",
      },
    ],
  },
  {
    path: "pyproject.toml",
    folder: "INFRA",
    dotColor: "#fdba74",
    badge: "08 Deploy",
    badgeColor: "#fdba74",
    whyExists: "Configures pytest import discovery so local module imports work without manual PYTHONPATH hacks.",
    calledBy: ["pytest"],
    calls: ["tests/test_optimization.py"],
    readsWrites: "Sets pythonpath = [\".\"] cleanly from repo root.",
    code: `[project]
name = "opt-saas"
version = "1.0.0"
requires-python = ">=3.11"

[tool.pytest.ini_options]
pythonpath = ["."]
testpaths = ["tests"]`,
    annotations: [
      {
        lines: "L6-L8",
        startLine: 6,
        endLine: 8,
        title: "Root Pythonpath Config for Pytest",
        desc: "Prevents ModuleNotFoundError when running python -m pytest inside opt_saas/.",
      },
    ],
    quiz: [
      {
        question: "What common error does pythonpath = [\".\"] in pyproject.toml prevent?",
        options: ["ModuleNotFoundError: No module named 'schemas'", "HTTP 404", "Division by zero"],
        correctIndex: 0,
        explanation: "Setting pythonpath ensures tests resolve root modules identically on Windows, macOS, and CI.",
      },
    ],
  },
  {
    path: "docker-compose.yml",
    folder: "INFRA",
    dotColor: "#fdba74",
    badge: "08 Deploy",
    badgeColor: "#fdba74",
    whyExists: "Full production multi-container stack: FastAPI API, Postgres database, Redis queue, and isolated MILP worker.",
    calledBy: ["docker compose up"],
    calls: ["Dockerfile", ".env.example", "schema.sql"],
    readsWrites: "Connects persistent Postgres storage + Redis broker with isolated cgroup worker RAM caps.",
    code: `services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: optsaas
      POSTGRES_USER: optsaas
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:-changeme}
    volumes:
      - ./schema.sql:/docker-entrypoint-initdb.d/01_schema.sql:ro
  redis:
    image: redis:7-alpine
  api:
    build: .
    command: uvicorn main:app --host 0.0.0.0 --port 8000
    ports:
      - "8000:8000"
    depends_on: [db, redis]
  worker:
    build: .
    command: python -c "import time; print('ARQ/Celery solver worker ready')"
    mem_limit: 2g
    depends_on: [db, redis]`,
    annotations: [
      {
        lines: "L2-L11",
        startLine: 2,
        endLine: 11,
        title: "Immutable Postgres + Redis Queue Services",
        desc: "Bootstraps schema.sql automatically on first run alongside Redis job brokering.",
      },
      {
        lines: "L12-L22",
        startLine: 12,
        endLine: 22,
        title: "Separated API vs. Memory-Capped Worker Containers",
        desc: "Runs FastAPI web handlers separately from 2GB-capped solver workers so heavy MILPs never freeze HTTP.",
      },
    ],
    quiz: [
      {
        question: "Why set mem_limit on the worker container separately from api?",
        options: [
          "So a runaway Branch-and-Bound tree triggers OOM on that worker without crashing the web API",
          "Docker requires identical limits",
          "Redis uses 2GB for JSON",
        ],
        correctIndex: 0,
        explanation: "Container cgroup limits isolate solver memory spikes cleanly from web ingress.",
      },
    ],
  },
  {
    path: "schema.sql",
    folder: "INFRA",
    dotColor: "#fdba74",
    badge: "08 Postgres",
    badgeColor: "#fdba74",
    whyExists: "Immutable PostgreSQL audit tables preserving dataset SHA-256 checksums, tenant isolation, and job reproducibility.",
    calledBy: ["docker-compose.yml"],
    calls: [],
    readsWrites: "Enforces tenant scoping, state CHECK constraints, and UNIQUE idempotency keys in Postgres.",
    code: `CREATE TABLE organizations (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  api_key_hash TEXT NOT NULL UNIQUE,
  plan_tier TEXT NOT NULL DEFAULT 'pro',
  max_concurrent_jobs INTEGER NOT NULL DEFAULT 3 CHECK (max_concurrent_jobs > 0)
);

CREATE TABLE dataset_versions (
  id UUID PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES organizations(id),
  checksum TEXT NOT NULL,
  s3_uri TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, id)
);

CREATE TABLE optimization_jobs (
  id UUID PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES organizations(id),
  dataset_version_id UUID NOT NULL,
  idempotency_key TEXT NOT NULL,
  model_version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED')),
  solver_config JSONB NOT NULL,
  result_summary JSONB,
  solve_seconds NUMERIC,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (org_id, dataset_version_id) REFERENCES dataset_versions(org_id, id),
  UNIQUE (org_id, idempotency_key)
);

CREATE INDEX idx_jobs_org_status ON optimization_jobs (org_id, status, created_at DESC);`,
    annotations: [
      {
        lines: "L1-L16",
        startLine: 1,
        endLine: 16,
        title: "Tenant Quotas & Immutable Dataset Checksums",
        desc: "Stores hashed API keys and SHA-256 dataset URIs so historical runs can be replayed years later.",
      },
      {
        lines: "L18-L33",
        startLine: 18,
        endLine: 33,
        title: "Idempotent Jobs Table & Tenant Foreign Key",
        desc: "Enforces status state machine, UNIQUE(org_id, idempotency_key), and fast quota-check index.",
      },
    ],
    quiz: [
      {
        question: "Why store a dataset_version_id and checksum instead of mutating rows in place?",
        options: [
          "So anyone auditing last month's schedule can re-run the exact input snapshot",
          "Postgres forbids UPDATE statements",
          "UUIDs sort faster",
        ],
        correctIndex: 0,
        explanation: "Immutable input snapshots guarantee mathematical auditability and reproducibility.",
      },
    ],
  },
  {
    path: "Dockerfile",
    folder: "INFRA",
    dotColor: "#fdba74",
    badge: "08 Container",
    badgeColor: "#fdba74",
    whyExists: "Builds a slim, reproducible Python 3.12 container image shared by the FastAPI web service and isolated solver workers.",
    calledBy: ["docker-compose.yml"],
    calls: ["requirements.txt", "main.py"],
    readsWrites: "Installs pinned solvers into python:3.12-slim and exposes Uvicorn on port 8000.",
    code: `FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]`,
    annotations: [
      {
        lines: "L1-L5",
        startLine: 1,
        endLine: 5,
        title: "Cached Dependency Layer",
        desc: "Copies requirements.txt before source files so Docker caches SciPy/HiGHS wheel installs across code edits.",
      },
      {
        lines: "L6-L8",
        startLine: 6,
        endLine: 8,
        title: "App Copy & ASGI Entrypoint",
        desc: "Copies project modules and launches Uvicorn on 0.0.0.0:8000 (overridden by worker command in docker-compose.yml).",
      },
    ],
    quiz: [
      {
        question: "Why copy requirements.txt and run pip install BEFORE COPY . . in Dockerfile?",
        options: [
          "To reuse Docker's layer cache for heavy solver wheels whenever only Python app code changes",
          "Docker forbids copying Python files first",
          "To disable PYTHONUNBUFFERED",
        ],
        correctIndex: 0,
        explanation: "Separating dependency installation from app source code saves minutes on every CI/CD rebuild.",
      },
    ],
  },
  {
    path: ".env.example",
    folder: "INFRA",
    dotColor: "#fdba74",
    badge: "08 Config",
    badgeColor: "#fdba74",
    whyExists: "Documents required database, Redis, CORS, API key pepper, Stripe billing, and solver timeout environment variables.",
    calledBy: ["docker-compose.yml", "main.py"],
    calls: [],
    readsWrites: "Template copied to .env in local/cloud deployments (never committed with live secrets).",
    code: `POSTGRES_PASSWORD=changeme_dev_only
DATABASE_URL=postgresql://optsaas:changeme_dev_only@db:5432/optsaas
REDIS_URL=redis://redis:6379/0
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
API_KEY_PEPPER=replace_with_32_byte_random_hex
STRIPE_SECRET_KEY=sk_test_replace_me
SOLVER_TIME_LIMIT_SEC=30`,
    annotations: [
      {
        lines: "L1-L4",
        startLine: 1,
        endLine: 4,
        title: "Database, Redis & CORS Origins",
        desc: "Configures Postgres/Redis connection strings and allowed browser origins without hardcoding secrets in code.",
      },
      {
        lines: "L5-L7",
        startLine: 5,
        endLine: 7,
        title: "Auth Pepper, Billing & Solver Guardrails",
        desc: "Sets HMAC pepper for SHA-256 API key hashing, Stripe secret key placeholder, and default solver timeout.",
      },
    ],
    quiz: [
      {
        question: "Why commit .env.example instead of .env to Git?",
        options: [
          "To document required config keys safely without leaking real database passwords or Stripe keys",
          "FastAPI cannot read .env files",
          "Docker ignores .env.example",
        ],
        correctIndex: 0,
        explanation: "Secret keys belong in runtime secret managers or untracked .env files, never in version control.",
      },
    ],
  },
];

export const TWELVE_LESSONS: LessonStep[] = [
  {
    id: 1,
    title: "Project setup & requirements.txt",
    badge: "01 Setup",
    badgeColor: "#86efac",
    goal: "Create an isolated Python environment with the exact mathematical solvers and API packages your SaaS needs.",
    problemStatement: "Apex Precision's analysts run optimization models in ad-hoc laptops where SciPy or Pydantic updates silently change solver tolerances or break JSON parsing. Before writing any optimization math or FastAPI code, both first-time OR learners and production SaaS teams need one reproducible sandbox with clear separation between web frameworks, modeling APIs, and C/C++ solver kernels.",
    plainEnglish: "Think of optimization software as two separate toolkits: (1) fast C/C++ mathematical engines (HiGHS inside SciPy, CBC inside PuLP, CLARABEL/OSQP inside CVXPY) that actually crunch numbers, and (2) web plumbing (FastAPI + Uvicorn + Pydantic) that turns user clicks into JSON requests. Pinning exact versions in requirements.txt ensures the solver never changes tolerances unexpectedly between your laptop and production.",
    mathBridge: "NumPy stores decision vectors c, b and constraint matrix A in contiguous IEEE-754 float64 arrays. SciPy bundles the open-source MIT HiGHS Simplex + Branch-and-Cut engine; PuLP writes LP/MILP algebra cleanly; CVXPY verifies convexity via Disciplined Convex Programming.",
    handWorkedTrace: `Architecture Stack Check (3 Layers):
1. HTTP Ingress Layer : FastAPI 0.115.0 + Uvicorn 0.32.0 + Pydantic 2.9.2  (latency < 5 ms)
2. Modeling & Solvers : NumPy 2.1.2 -> SciPy/HiGHS 1.14.1 (LP/ILP), PuLP/CBC 2.9.0 (MILP), CVXPY 1.5.3 (QP)
3. Verification Layer : pytest 8.3.3 + httpx 0.27.2 (drives FastAPI TestClient in CI)
License Audit Result  : 100% permissive (MIT / BSD / Apache 2.0) -> 0 USD commercial royalty per tenant seat`,
    stepByStepWalkthrough: [
      { step: "1. Isolate Environment", detail: "Run `python -m venv .venv` and activate it so system Python stays clean across projects." },
      { step: "2. Install Pinned Solvers & Web API", detail: "Install pinned versions via `pip install -r requirements.txt` (including `httpx` required by FastAPI TestClient)." },
      { step: "3. Create Package Markers & Pytest Config", detail: "Add empty `__init__.py` inside `models/`, `solvers/`, `tests/` plus `pyproject.toml` with `[tool.pytest.ini_options] pythonpath = [\".\"]`." },
      { step: "4. Verify C/C++ Solver Bindings", detail: "Import scipy, pulp, cvxpy, fastapi, httpx in one shell test before building models." },
    ],
    productionEngineering: "In Docker production, use multi-stage builds (`python:3.12-slim`), hash-pinned `requirements.lock` / `uv.lock`, and separate the lightweight API image (no heavy solvers if only queuing!) from CPU/RAM-tuned solver worker containers (" + ch("SOL-01") + " & " + ch("PROD-03") + ").",
    saasPlaybook: "Start every commercial optimization SaaS with permissive-license engines (SciPy/HiGHS = MIT, OR-Tools = Apache 2.0, CVXPY = Apache 2.0) so you owe 0 USD per customer seat. Add Gurobi or CPLEX only when enterprise scale demands OEM licensing. Add `pyproject.toml` with `[tool.pytest.ini_options]\\npythonpath = [\".\"]` so `pytest` resolves local imports cleanly.",
    file: "requirements.txt",
    command: "python -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt  # Windows PowerShell: .\\.venv\\Scripts\\Activate.ps1; pip install -r requirements.txt",
    checkpoint: "Create models/__init__.py, solvers/__init__.py, tests/__init__.py, add pyproject.toml (pythonpath = ['.']), and run: python -c \"import scipy, pulp, cvxpy, fastapi, httpx; print('OK')\"",
    simulatedOutput: `$ python -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt
Successfully installed cvxpy-1.5.3 fastapi-0.115.0 httpx-0.27.2 numpy-2.1.2 pulp-2.9.0 pydantic-2.9.2 pydantic-settings-2.6.1 pytest-8.3.3 scipy-1.14.1 uvicorn-0.32.0
$ python -c "import scipy, pulp, cvxpy, fastapi, httpx; print('OK')"
OK`,
    lineGuides: [
      {
        lines: "L1-L4",
        startLine: 1,
        endLine: 4,
        title: "Web Server & Schema Validation",
        explanation: "FastAPI exposes typed REST endpoints, Uvicorn runs the ASGI web server, Pydantic v2 validates inputs with HTTP 422, and pydantic-settings loads .env variables.",
      },
      {
        lines: "L5-L8",
        startLine: 5,
        endLine: 8,
        title: "Mathematical & Solver Stack",
        explanation: "NumPy + SciPy 1.14 gives you HiGHS for LP/MILP, PuLP provides clean algebraic modeling, and CVXPY handles convex quadratic/conic optimization.",
      },
      {
        lines: "L9-L10",
        startLine: 9,
        endLine: 10,
        title: "Automated Mathematical Verification & API Testing",
        explanation: "pytest + httpx (needed by FastAPI's TestClient) run regression tests asserting primal feasibility, optimality, and Strong Duality (c^T x* == b^T y*) on every commit.",
      },
    ],
    quiz: {
      question: "Why do we pin exact package versions in requirements.txt for an Optimization SaaS?",
      options: [
        "Because Python crashes without version numbers",
        "So solver tolerances, presolve behavior, and API schemas remain 100% reproducible between local testing and cloud workers",
        "To disable floating-point math",
      ],
      correctIndex: 1,
      explanation: "Solver updates can change tie-breaking or default tolerances; pinned dependencies keep customer optimization audits reproducible months later.",
    },
    code: OPT_SAAS_FILES.find((f) => f.path === "requirements.txt")!.code,
  },
  {
    id: 2,
    title: "schemas.py — Input Contracts & Bounds",
    badge: "01 Foundations",
    badgeColor: "#5eead4",
    goal: "Protect your optimization solver from garbage inputs (negative factory hours or NaN values) using strict Pydantic data contracts.",
    problemStatement: "Without strict validation, a user typing `-50` machine hours, `NaN`, or a misspelled JSON key (`assmbly_hours`) wastes expensive MILP worker RAM, triggers cryptic SciPy C++ warnings, or silently optimizes the wrong default capacity.",
    plainEnglish: "Imagine a user types -50 machine hours or leaves profit blank in your dashboard. Without strict validation at the front door, the solver wastes CPU trying to solve nonsense or crashes with cryptic linear algebra tracebacks. Pydantic schemas check every business input the millisecond JSON arrives and translate violations into friendly HTTP 422 messages.",
    mathBridge: "In our workshop LP max c^T x s.t. Ax <= b, the right-hand side resource vector b = [b_mach, b_asm] must satisfy b > 0 (Field(gt=0)), while profit coefficients c = [c_valve, c_pump] must satisfy c >= 0 (Field(ge=0)). integer_only switches the variable domain between continuous R^2 and discrete Z^2.",
    handWorkedTrace: `Contract Boundary Checks on ProductionRequest:
- Case 1 (Valid Default) : {machining_hours: 100, assembly_hours: 80, profit_valve: 40, profit_pump: 50, integer_only: False} -> PASS
- Case 2 (b1 <= 0)       : machining_hours = -5   -> REJECTED at ingress (violates Field(gt=0)) -> HTTP 422
- Case 3 (NaN / Inf)     : profit_valve = float('nan') -> REJECTED by allow_inf_nan=False -> avoids C++ matrix corruption
- Case 4 (Typo Key)      : {"asmbly_hours": 90} -> REJECTED by extra="forbid" (never silently ignored!)`,
    stepByStepWalkthrough: [
      { step: "1. Lock Model Configuration", detail: "Set `ConfigDict(extra='forbid', allow_inf_nan=False)` so misspelled keys and NaN/Infinity never slip through." },
      { step: "2. Encode Physical Bounds", detail: "Attach `Field(gt=0)` on machine hours (non-empty factory floor) and `Field(ge=0)` on unit profits." },
      { step: "3. Expose Integrality Toggle", detail: "Add `integer_only: bool = False` so callers compare LP relaxation vs discrete integer schedules cleanly." },
      { step: "4. Standardize JobResponse", detail: "Unify API polling shape (`job_id`, `status`, `result`) across QUEUED, RUNNING, COMPLETED, and FAILED states." },
    ],
    productionEngineering: "In multi-table enterprise SaaS (routing, scheduling, replenishment), add `@model_validator(mode='after')` cross-field checks (e.g. `sum(depot_caps) >= sum(demands)`, `max_horizon >= lead_time`) to surface actionable business errors in <1 ms instead of queuing doomed MILPs (" + ch("START-02") + " & " + ch("SOL-08") + ").",
    saasPlaybook: "In your own SaaS (delivery routing, staff scheduling, inventory), put cross-field sanity validators here too—e.g. verifying sum(warehouse_capacities) >= sum(customer_demands) so you give users an instant actionable message before even spinning up a MILP container.",
    file: "schemas.py",
    command: "python -c \"from schemas import ProductionRequest; print(ProductionRequest())\"",
    checkpoint: "Verify ProductionRequest(machining_hours=-5) raises ValidationError.",
    simulatedOutput: `$ python -c "from schemas import ProductionRequest; print(ProductionRequest())"
machining_hours=100.0 assembly_hours=80.0 profit_valve=40.0 profit_pump=50.0 integer_only=False overtime_cost_machining=0.0 overtime_cost_assembly=0.0
$ python -c "from schemas import ProductionRequest; ProductionRequest(machining_hours=-5)"
pydantic_core._pydantic_core.ValidationError: 1 validation error for ProductionRequest
machining_hours: Input should be greater than 0`,
    lineGuides: [
      {
        lines: "L1-L2",
        startLine: 1,
        endLine: 2,
        title: "Typed Validation Primitives",
        explanation: "Pydantic's BaseModel parses incoming JSON into typed Python attributes; Field attaches numeric inequalities.",
      },
      {
        lines: "L4-L12",
        startLine: 4,
        endLine: 12,
        title: "Domain Bounds (gt=0, le=1e6), Strict Fields & Overtime Hurdle",
        explanation: "ConfigDict(extra='forbid', allow_inf_nan=False) blocks unknown JSON keys and NaN/Inf, while gt=0 / le=1e6 guard capacities and optional overtime hurdle rates.",
      },
      {
        lines: "L14-L23",
        startLine: 14,
        endLine: 23,
        title: "Scenario Override & Unified Asynchronous Job Contract",
        explanation: "ScenarioCompareRequest validates capacity shifts, while JobResponse gives one predictable shape across QUEUED, RUNNING, COMPLETED, and FAILED states.",
      },
    ],
    quiz: {
      question: "Suppose a planner sends machining_hours = -10 in JSON. Where should that error be caught?",
      options: [
        "Inside schemas.py at HTTP ingress (HTTP 422) before queuing any solver worker",
        "Inside the Simplex pivot loop after 100 iterations",
        "In PostgreSQL after saving the job",
      ],
      correctIndex: 0,
      explanation: "Failing fast in Pydantic avoids allocating worker queue slots or solver RAM for physically impossible inputs.",
    },
    code: OPT_SAAS_FILES[1].code,
  },
  {
    id: 3,
    title: "models/production_lp.py — LP & HiGHS",
    badge: "02 Linear Prog",
    badgeColor: "#c4b5fd",
    goal: "Translate the real-world factory story into matrices (c, A, b), solve with HiGHS Simplex, and read profit + dual marginals.",
    problemStatement: "Apex Precision earns 40 USD/Valve and 50 USD/Pump, sharing 100 CNC Machining hours (2 hr/Valve, 1 hr/Pump) and 80 Assembly hours (1 hr/Valve, 2 hr/Pump). Greedily building only 50-USD Pumps yields just 40 Pumps = 2000 USD while wasting 60 Machining hours! How do we formulate, solve, and prove the exact profit-maximizing mix mathematically and in Python?",
    plainEnglish: "Each Valve needs 2 hours on the CNC Lathe and 1 hour in Assembly for 40 USD profit. Each Pump needs 1 CNC hour and 2 Assembly hours for 50 USD profit. With 100 CNC hours and 80 Assembly hours available, we cannot just build only Pumps—doing so leaves 60 CNC hours completely idle! Linear Programming checks all corner mixes simultaneously to find the exact profit-maximizing plan.",
    mathBridge: "Because scipy.optimize.linprog ALWAYS minimizes c^T x, maximizing 40x_1 + 50x_2 requires minimizing -40x_1 - 50x_2 (hence c = [-c_valve, -c_pump]). Matrix A = [[2, 1], [1, 2]] encodes resource usage A x <= b. Negating res.ineqlin.marginals converts minimization duals back into positive profit shadow prices y* = [10, 20].",
    handWorkedTrace: `Hand-Solved Workshop LP (c1 = 40, c2 = 50, b = [100, 80]):
1. Candidate Corners of A = [[2, 1], [1, 2]] <= [100, 80], x >= 0:
   - (0, 0)  : Z = 0 USD
   - (50, 0) : 2(50) <= 100 (ok), 50 <= 80 (ok) -> Z = 40(50) = 2000 USD
   - (0, 40) : 40 <= 100 (ok), 2(40) <= 80 (ok)   -> Z = 50(40) = 2000 USD (greedy Pump trap!)
   - Intersection (2x1 + x2 = 100, x1 + 2x2 = 80):
     Multiply Row 2 by 2 -> 2x1 + 4x2 = 160; subtract Row 1 -> 3x2 = 60 -> x2* = 20, x1* = 40
     Profit Z* = 40(40) + 50(20) = 1600 + 1000 = 2600 USD! (Beats greedy by +600 USD/week)
2. Dual Sanity Check (-res.ineqlin.marginals):
   - Solve B^T y = c -> 2y1 + y2 = 40, y1 + 2y2 = 50 -> y* = [10, 20] USD/hr
   - Strong Duality: 100(10) + 80(20) = 2600 == c^T x* (100% globally optimal!).`,
    stepByStepWalkthrough: [
      { step: "1. Negate Profit Objective", detail: "Set `c = np.array([-c_valve, -c_pump])` because HiGHS `linprog` minimizes by default." },
      { step: "2. Pack Resource Matrix A & Limits b", detail: "Encode Machining row `[2, 1]` and Assembly row `[1, 2]` against `b = [b_mach, b_asm]` with non-negativity bounds `(0, None)`." },
      { step: "3. Solve & Gate on Success", detail: "Pass `options={'time_limit': 30.0}` and immediately return diagnostics if `not res.success or res.x is None`." },
      { step: "4. Flip Sign of Objective & Duals", detail: "Return `-res.fun` as positive USD profit and `-res.ineqlin.marginals` as positive USD/hr bottleneck shadow prices." },
    ],
    productionEngineering: "Keep optimization kernels 100% pure functions (`inputs -> dict`) with zero FastAPI/SQL imports. Always set `time_limit`, construct sparse CSC matrices (`scipy.sparse`) when variables exceed ~5,000, and map `res.status` cleanly so timeouts or scaling issues surface clear user diagnostics (" + ch("FND-02") + ", " + ch("LP-01..LP-04") + ", " + ch("SOL-02") + ").",
    saasPlaybook: "Notice how this function takes plain floats (no global state, no HTTP, no DB!). Keep EVERY optimization model in your SaaS as a pure function (inputs -> math -> solution dict) so you can unit-test, benchmark, and reuse it in CLI scripts or batch workers.",
    file: "models/production_lp.py",
    command: "python -c \"from models.production_lp import solve_production_model; print(solve_production_model(100,80,40,50))\"",
    checkpoint: "Confirm x* = (40, 20), objective = 2600.0, and raw_duals = [10.0, 20.0].",
    simulatedOutput: `$ python -c "from models.production_lp import solve_production_model; print(solve_production_model(100,80,40,50))"
{'status': 'Optimal', 'x': {'valves': 40.0, 'pumps': 20.0}, 'objective': 2600.0, 'slack': {'machining': 0.0, 'assembly': 0.0}, 'raw_duals': [10.0, 20.0], 'mip_gap': 0.0}`,
    lineGuides: [
      {
        lines: "L7-L9",
        startLine: 7,
        endLine: 9,
        title: "Matrices c, A, b from First Principles",
        explanation: "Negates profit into c = [-c_valve, -c_pump] because SciPy minimizes, and packs the two machine rows into A and b.",
      },
      {
        lines: "L11-L17",
        startLine: 11,
        endLine: 17,
        title: "Solve Continuous LP & Guard Failures",
        explanation: "Calls HiGHS dual Simplex, checks res.success before reading arrays (preventing NoneType crashes on infeasibility), and flips dual marginals back to +profit.",
      },
      {
        lines: "L27-L34",
        startLine: 27,
        endLine: 34,
        title: "Business-Readable JSON Output",
        explanation: "Negates -res.fun back into +2600.0 USD profit (with +0.0 normalization) and labels slacks and duals cleanly.",
      },
    ],
    quiz: {
      question: "Why do we write c = np.array([-c_valve, -c_pump]) when our factory goal is to MAXIMIZE profit?",
      options: [
        "Because valves lose money",
        "Because SciPy linprog minimizes c^T x by default, and max(f) = -min(-f)",
        "Because HiGHS rejects positive numbers",
      ],
      correctIndex: 1,
      explanation: "Maximizing 40x1 + 50x2 is mathematically identical to minimizing -(40x1 + 50x2), then negating -res.fun back to +2600 USD.",
    },
    code: OPT_SAAS_FILES[4].code,
  },
  {
    id: 4,
    title: "solvers/sensitivity.py — Shadow Prices",
    badge: "02 Duality",
    badgeColor: "#c4b5fd",
    goal: "Convert abstract dual variables y* into actionable executive recommendations ('Buy Assembly overtime first!').",
    problemStatement: "Printing only `x* = (40, 20)` leaves plant managers asking: 'Should I authorize weekend overtime on CNC Machining or Assembly? How much extra profit does 1 overtime hour buy?' Translating raw dual multipliers into clean ROI guidance transforms a math output into an executive decision tool.",
    plainEnglish: "Business owners rarely want a vector of numbers like x* = (40, 20) alone—they immediately ask: 'Where is our bottleneck, and how much extra profit do we make if I approve 10 hours of overtime?' Shadow prices answer that exact dollar question automatically without solving the whole LP again.",
    mathBridge: "From Gilbert Strang's Duality Theorem, solving 2y_1 + y_2 = 40 and y_1 + 2y_2 = 50 yields y_1* = 10 USD/hr (Machining) and y_2* = 20 USD/hr (Assembly). Strong Duality guarantees 100(10) + 80(20) = 2600 == c^T x*. By Complementary Slackness, any machine with positive leftover slack MUST have shadow price 0.",
    handWorkedTrace: `Deriving Shadow Prices by Hand (B^T y = c_B):
- Marginal profit balance for Valve (2 hr Mach, 1 hr Asm -> 40 USD):  2*y_mach + 1*y_asm = 40
- Marginal profit balance for Pump  (1 hr Mach, 2 hr Asm -> 50 USD):  1*y_mach + 2*y_asm = 50
- Subtract 2x Row 2 from Row 1: -3*y_asm = -60 -> y_asm* = 20 USD/hr; y_mach* = 40 - 20 = 20/2 = 10 USD/hr!
- Test +10 Assembly hr (b2: 80 -> 90, keeping same basis):
  2x1 + x2 = 100, x1 + 2x2 = 90 -> x* = (110/3, 80/3) -> Z* = 8400/3 = 2800 USD (+200 USD = 10 * 20!).
- Tie/Idle Case: If s_mach > 0, Complementary Slackness y_mach * s_mach = 0 guarantees y_mach* = 0.0 USD/hr.`,
    stepByStepWalkthrough: [
      { step: "1. Guard Missing Duals (ILP Case)", detail: "Safely fall back via `raw.get('raw_duals') or [0.0, 0.0]` when integer mode returns `raw_duals=None`." },
      { step: "2. Classify Economic Regime", detail: "Distinguish zero binding bottlenecks (`<= 1e-6`), exact ties (`abs(y_asm - y_mach) <= 1e-6`), and strict bottleneck dominance." },
      { step: "3. Clean Floating-Point Display", detail: "Round dollar-per-hour duals and add `+ 0.0` so IEEE-754 `-0.0` never leaks into customer dashboards." },
    ],
    productionEngineering: "Remember shadow prices only hold inside a bounded RHS allowable range (before a basis change alters which constraints bind — " + ch("LP-09") + "). In enterprise dashboards, pair shadow prices with an explicit `/v1/scenarios/compare` sensitivity check for large (+20%) shifts (" + ch("LP-08") + " & " + ch("LP-09") + ").",
    saasPlaybook: "Shadow prices and bottleneck rankings are the #1 reason B2B customers pay monthly SaaS subscriptions: a 2600 USD schedule is nice, but knowing '1 hour of Assembly adds +20 USD profit' turns your SaaS into a strategic CFO tool.",
    file: "solvers/sensitivity.py",
    command: "python -c \"from solvers.sensitivity import compute_shadow_prices; print(compute_shadow_prices({'raw_duals':[10,20]}, b_mach=100, b_asm=80))\"",
    checkpoint: "Verify machining = 10.0 USD/hr, assembly = 20.0 USD/hr, net_overtime_roi, and allowable_rhs.",
    simulatedOutput: `$ python -c "from solvers.sensitivity import compute_shadow_prices; print(compute_shadow_prices({'raw_duals':[10,20]}, b_mach=100, b_asm=80))"
{'machining_usd_per_hr': 10.0, 'assembly_usd_per_hr': 20.0, 'net_overtime_roi': {'machining': 10.0, 'assembly': 20.0}, 'allowable_rhs': {'machining': [40.0, 160.0], 'assembly': [50.0, 200.0]}, 'recommendation': 'Expand Assembly first (net +20.0 USD/hr after overtime)'}`,
    lineGuides: [
      {
        lines: "L3-L27",
        startLine: 3,
        endLine: 27,
        title: "Allowable RHS Basis Range Helper",
        explanation: "Computes exact basis-stability breakpoints from active constraints and the (c1, c2) profit ratio, matching solveWorkshopExact().",
      },
      {
        lines: "L29-L50",
        startLine: 29,
        endLine: 50,
        title: "Safe Dual Unpacking & Overtime Net Margin",
        explanation: "Falls back to [0.0, 0.0] if raw_duals is None, subtracts optional weekend overtime cost per hour, and detects ties or zero-slack regimes.",
      },
      {
        lines: "L51-L63",
        startLine: 51,
        endLine: 63,
        title: "Executive ROI & Allowable RHS Payload",
        explanation: "Formats rounded dollar-per-hour shadow prices alongside net overtime ROI, allowable RHS ranges, and plain-English guidance.",
      },
    ],
    quiz: {
      question: "Suppose Machining has 14 hours of unused idle slack (s_1 = 14 > 0). By Complementary Slackness, what MUST Machining's shadow price y_1* equal?",
      options: ["0.0 USD/hr (buying more of an already-idle machine adds zero profit)", "40.0 USD/hr", "14.0 USD/hr"],
      correctIndex: 0,
      explanation: "If you already have 14 unused hours sitting idle on the floor, one more hour is worthless on the margin: y_1 * s_1 = 0 forces y_1* = 0.",
    },
    code: OPT_SAAS_FILES[8].code,
  },
  {
    id: 5,
    title: "models/production_lp.py — ILP Mode",
    badge: "03 Integer",
    badgeColor: "#fcd34d",
    goal: "Enforce whole-unit integer decisions (integrality=[1, 1]) via Branch-and-Cut when fractional builds are impossible.",
    problemStatement: "When resource limits shift to `10.5` Machining hours and `11` Assembly hours with profits `(40, 30)`, continuous LP suggests `(3.333, 3.833)` units for `248.33 USD`. Rounding up `(4, 4)` breaks constraints (`2*4 + 4 = 12 > 10.5`), while rounding down `(3, 3)` loses profit (`210 USD < 240 USD`). We need exact Branch-and-Cut integer optimization.",
    plainEnglish: "With b_mach = 10.5 and b_asm = 11, continuous LP calmly tells a factory manager to ship 3.333 valves and 3.833 pumps—useless if units cannot be cut in pieces! Rounding up violates factory hours, while rounding down leaves money on the table. Pure Integer Linear Programming searches the whole-number grid systematically to find (3, 4).",
    mathBridge: "scipy.optimize.milp solves the LP relaxation at the root node (giving an upper bound on profit), then branches on fractional variables (x_1 <= 3 vs x_1 >= 4) and adds Gomory/cover cutting planes until the best integer lattice point in Z_>=0^2 is proven globally optimal.",
    handWorkedTrace: `Fractional LP vs Rounding vs Exact Branch-and-Cut (b = [10.5, 11], c = [40, 30]):
1. Continuous LP Optimum : 2x1 + x2 = 10.5, x1 + 2x2 = 11 -> x_LP* = (10/3, 23/6) = (3.333, 3.833) -> Z_LP = 248.33 USD!
   (Wait check: 2(3.333) + 3.833 = 10.5, 3.333 + 2(3.833) = 11.0; Z = 40*(10/3) + 30*(23/6) = 133.33 + 115 = 248.33 USD)
2. Naive Round Nearest (3, 4) : 2(3)+4 = 10 <= 10.5, 3+2(4) = 11 <= 11 -> Z = 40(3)+30(4) = 240.0 USD (slack 0.5 hr).
3. Test Neighbor (4, 2)        : 2(4)+2 = 10 <= 10.5, 4+2(2) = 8 <= 11  -> Z = 40(4)+30(2) = 220.0 USD < 240.
4. Branch x1 >= 4 fails vs x2 <= 3 (x1 <= 4 -> (4,2)=220): Exact Branch-and-Cut certifies (3, 4), Z_ILP* = 240.0 USD!
5. Exact Integrality Gap = 248.33 - 240.0 = 8.33 USD (and raw_duals = None because step boundaries lack derivatives).`,
    stepByStepWalkthrough: [
      { step: "1. Preserve Single Function Interface", detail: "Branch on `integer_only: bool` inside `solve_production_model` rather than duplicating model code." },
      { step: "2. Invoke SciPy Branch-and-Cut", detail: "Pass `integrality=[1, 1]`, `Bounds(0, np.inf)`, `LinearConstraint(A, -np.inf, b)`, `time_limit=30`, and `mip_rel_gap=0.0`." },
      { step: "3. Preserve Incumbent Check", detail: "Check `if res.x is None` so even a time-limited valid integer incumbent (`not res.success`) can be inspected cleanly." },
      { step: "4. Clear Dual Field", detail: "Explicitly return `raw_duals = None` for discrete solves so downstream ROI calculators never misinterpret discrete boundaries." },
    ],
    productionEngineering: "In large production MILPs (thousands of variables), `mip_rel_gap=0.01` (1% tolerance) + `time_limit=60` prevents Branch-and-Bound from burning 20 minutes proving the last 0.2% optimality tail, while returning the true relative gap `abs(ub - best)/abs(best)` to users (" + ch("IP-01") + ", " + ch("IP-05..IP-06") + ").",
    saasPlaybook: "Always expose an integer_only (or discrete_batches) flag cleanly and compute the Integrality Gap (Z_LP* - Z_ILP*): customers love seeing exact whole-unit plans plus the exact dollar cost of batch-size rules.",
    file: "models/production_lp.py",
    command: "python -c \"from models.production_lp import solve_production_model; print(solve_production_model(10.5,11,40,30,True))\"",
    checkpoint: "Confirm discrete integer optimum without fractional units.",
    simulatedOutput: `$ python -c "from models.production_lp import solve_production_model; print(solve_production_model(10.5,11,40,30,True))"
{'status': 'Optimal', 'x': {'valves': 3, 'pumps': 4}, 'objective': 240.0, 'slack': {'machining': 0.5, 'assembly': 0.0}, 'raw_duals': None, 'mip_gap': 0.0}`,
    lineGuides: [
      {
        lines: "L1-L6",
        startLine: 1,
        endLine: 6,
        title: "Keep Same Module Signature (LP + ILP Toggle)",
        explanation: "Never overwrite your LP file! Adding an `else:` branch inside solve_production_model lets the API toggle LP vs ILP with one boolean flag.",
      },
      {
        lines: "L18-L26",
        startLine: 18,
        endLine: 26,
        title: "Enforce Z_>=0 Lattice via integrality=[1, 1]",
        explanation: "Passing integrality=[1, 1], 30s time_limit, and 0.0% mip_rel_gap invokes HiGHS Branch-and-Cut and snaps discrete outputs cleanly.",
      },
      {
        lines: "L27-L34",
        startLine: 27,
        endLine: 34,
        title: "Verify Integer Output & Slack",
        explanation: "At b=[10.5, 11], the LP optimum (3.333, 3.833) yields 248.33 USD, while exact integer Branch-and-Cut finds (3, 4) for 240.0 USD (0.5 hr Machining slack).",
      },
    ],
    quiz: {
      question: "Why does raw_duals return None when integer_only=True?",
      options: [
        "HiGHS forgot to allocate memory",
        "Discrete integer points sit inside non-smooth lattice steps rather than smooth LP boundaries, so standard LP shadow prices do not exist",
        "Slack is always zero in MILP",
      ],
      correctIndex: 1,
      explanation: "Adding 0.1 hours to an integer constraint might change profit by 0 USD (still same integer lattice) or jump abruptly—hence shadow prices only apply to continuous LPs.",
    },
    code: OPT_SAAS_FILES[4].code,
  },
  {
    id: 6,
    title: "models/facility_milp.py — Warehouse MILP",
    badge: "03 MILP",
    badgeColor: "#86efac",
    goal: "Combine discrete Yes/No binary opening decisions y_i with continuous truckload flows x_ij in one unified MILP.",
    problemStatement: "Apex Logistics must choose which regional warehouses (`N`, `S`) to lease (fixed fee 40 USD / 30 USD, capacities `100` each) and how much freight (`x_ij`) to ship to customers (`C1`: 40u, `C2`: 30u). Mixing yes/no fixed charges with continuous freight flows creates an MILP whose solve speed hinges entirely on formulation tightness.",
    plainEnglish: "Opening a warehouse costs fixed annual lease money (y_i in {0, 1}) even before you ship a single box. Once open, shipments x_ij >= 0 flow continuously to customers at unit freight cost. The linking rule x_ij <= min(cap_i, demand_j) * y_i acts like an electrical switch: if warehouse i stays closed (y_i = 0), every outbound truck route drops to zero!",
    mathBridge: "Objective minimizes sum(F_i y_i) + sum(c_ij x_ij). Adding BOTH the aggregate capacity link sum_j x_ij <= K_i y_i AND disaggregate variable upper bounds x_ij <= min(K_i, d_j) y_i shrinks the fractional LP relaxation gap dramatically—turning hour-long MILP searches into milliseconds.",
    handWorkedTrace: `2-Hub Fixed-Charge Facility Location Verify (f={N:40, S:30}, K={N:100, S:100}, d={C1:40, C2:30}):
- Option A (Open ONLY N): Fixed 40 + Ship N->C1 (40*2=80) + N->C2 (30*4=120) = 240 USD.
- Option B (Open ONLY S): Fixed 30 + Ship S->C1 (40*5=200) + S->C2 (30*1=30) = 260 USD.
- Option C (Open BOTH N & S): Fixed (40+30=70) + Freight (N->C1 40*2=80 + S->C2 30*1=30) = 180 USD OPTIMAL!
- Tight Cut Effect: Without disaggregate cuts, LP can open y_N = 40/100 = 0.40 instead of 1.00; adding x[N,C1] <= min(100,40)*y_N forces y_N >= 40/40 = 1.00 at the root node!`,
    stepByStepWalkthrough: [
      { step: "1. Declare Binary & Continuous Dictionaries", detail: "Use `cat='Binary'` for warehouse openings `y[i]` and `lowBound=0` for continuous shipments `x[i, j]`." },
      { step: "2. Encode Demand Conservation Equalities", detail: "Guarantee every customer receives `sum(x[i, j] for i) == demand[j]`." },
      { step: "3. Attach Capacity + Disaggregate Tight Cuts", detail: "Pair `sum_j x[i, j] <= cap[i] * y[i]` with `x[i, j] <= min(cap[i], demand[j]) * y[i]`." },
      { step: "4. Gate Status & Serialize String Keys", detail: "Verify `m.status == pulp.LpStatusOptimal` and return `'N->C1'` string keys (since JSON rejects tuple dict keys)." },
    ],
    productionEngineering: "In production Python services, tuple keys like `('N', 'C1')` crash `FastAPI`'s JSON serializer (`TypeError: keys must be str, int...`). Converting arc keys to `f'{i}->{j}'` and configuring `gapRel=0.01, timeLimit=60` keeps REST APIs fast and JSON-safe (" + ch("IP-02..IP-03") + ", " + ch("SOL-03") + ", " + ch("APP-06") + ").",
    saasPlaybook: "This exact Fixed-Charge MILP pattern powers 70% of real supply-chain & SaaS products: warehouse site selection, cloud server provisioning, supplier onboarding, and factory shift activation.",
    file: "models/facility_milp.py",
    command: "python -c \"from models.facility_milp import solve_facility_location; print(solve_facility_location(['N','S'], ['C1','C2'], {'N':40,'S':30}, {'N':100,'S':100}, {'C1':40,'C2':30}, {('N','C1'):2,('N','C2'):4,('S','C1'):5,('S','C2'):1}))\"",
    checkpoint: "Confirm closed warehouses carry zero outbound flow and total cost is minimal.",
    simulatedOutput: `$ python -c "from models.facility_milp import solve_facility_location; ..."
{'status': 'Optimal', 'cost': 180.0, 'open': ['N', 'S'], 'shipments': {'N->C1': 40.0, 'S->C2': 30.0}}`,
    lineGuides: [
      {
        lines: "L4-L15",
        startLine: 4,
        endLine: 15,
        title: "Mixed Variables & Explicit Route Cost Lookup",
        explanation: "Defines Binary y[i] alongside continuous x[i, j], raising KeyError on missing lanes rather than assuming $0 free freight.",
      },
      {
        lines: "L17-L22",
        startLine: 17,
        endLine: 22,
        title: "Fixed + Freight Objective & Customer Demand",
        explanation: "Supports tuple or 'i->j' freight cost keys, minimizes lease + freight cost, and guarantees every customer receives 100% of demand[j].",
      },
      {
        lines: "L23-L35",
        startLine: 23,
        endLine: 35,
        title: "Tight Capacity Cuts, Deterministic CBC & JSON Output",
        explanation: "Enforces cap[i]*y[i] plus disaggregate cuts, solves with single-thread deterministic CBC, verifies LpStatusOptimal, and serializes string shipment keys.",
      },
    ],
    quiz: {
      question: "Why add disaggregate cuts x[i, j] <= min(cap[i], demand[j]) * y[i] alongside sum_j x[i, j] <= cap[i] * y[i]?",
      options: [
        "They tighten the LP relaxation so fractional y_i cannot cheat by shipping 100% of demand with a tiny y_i",
        "They change the integer optimal answer",
        "PuLP requires two copies of every constraint",
      ],
      correctIndex: 0,
      explanation: "Disaggregate cuts preserve every integer solution while chopping off weak fractional relaxations, cutting Branch-and-Bound nodes dramatically.",
    },
    code: OPT_SAAS_FILES[5].code,
  },
  {
    id: 7,
    title: "models/portfolio_qp.py — Convex QP",
    badge: "04 Convex NLP",
    badgeColor: "#93c5fd",
    goal: "Minimize quadratic portfolio risk w^T Sigma w globally using CVXPY Disciplined Convex Programming.",
    problemStatement: "Treasury wants at least `11%` expected return from two reserve assets (yields `7%` and `14%`, variances `0.02` and `0.08`, zero correlation) with minimum risk. Linear models dump 100% into the risky asset or edge asset—we need Quadratic Programming to unlock diversification while protecting against non-PSD floating-point matrices and infeasible target returns.",
    plainEnglish: "Linear models cannot reward diversification because weighted averages of linear costs stay linear—they would just dump 100% of money into one stock! Variance w^T Sigma w is a quadratic bowl whose cross-terms Sigma_ij measure how two assets move together. Putting weights in uncorrelated assets bends total risk down below the risk of any single asset.",
    mathBridge: "Because covariance matrices Sigma = E[(r - mu)(r - mu)^T] are symmetric positive semidefinite (w^T Sigma w >= 0), minimizing w^T Sigma w over linear constraints sum(w) = 1, mu^T w >= R_min, w >= 0 is a strictly/convex QP: ANY local minimum found by KKT conditions is guaranteed to be the GLOBAL optimum.",
    handWorkedTrace: `2-Asset Markowitz Hand Solve (mu = [0.07, 0.14], Sigma = diag(0.02, 0.08), R_min = 0.11):
1. Set w2 = 1 - w1. Target return: 0.07*w1 + 0.14*(1 - w1) >= 0.11 -> 0.07*w1 <= 0.03 -> w1 <= 3/7 = 0.4286!
2. Variance V(w1) = 0.02*w1^2 + 0.08*(1 - w1)^2. Derivative V'(w1) = 0.04*w1 - 0.16*(1 - w1) = 0 -> min variance at w1 = 0.80 (yields only 8.4% < 11%).
3. Because R_min = 11% pulls right of 0.80, boundary w1* = 3/7 = 0.4286, w2* = 4/7 = 0.5714 binds!
4. Minimum variance = 0.02*(3/7)^2 + 0.08*(4/7)^2 = (0.18 + 1.28)/49 = 1.46/49 = 0.02980 -> std_dev = sqrt(0.02980) = 0.1726 (17.26%)!`,
    stepByStepWalkthrough: [
      { step: "1. Coerce JSON Lists to Float64", detail: "Wrap `mu` and `Sigma` in `np.asarray(..., dtype=float)` so JSON arrays from FastAPI never break matrix multiplication." },
      { step: "2. Symmetrize & PSD-Wrap Sigma", detail: "Compute `0.5 * (Sigma + Sigma.T)` and wrap with `cp.psd_wrap()` so tiny sample-matrix roundoff passes CVXPY's DCP check." },
      { step: "3. Build Conic QP Constraints", detail: "Specify `cp.sum(w) == 1`, `mu @ w >= target_return`, `w >= 0`, and concentration cap `w <= max_weight`." },
      { step: "4. Guard SolverError & Clamping", detail: "Catch `cp.SolverError`, verify `prob.status`, clamp `max(0.0, prob.value)` before `np.sqrt`, and round weights to 4 decimals." },
    ],
    productionEngineering: "In WealthTech or Energy SaaS, raw sample covariance matrices become ill-conditioned when assets > observations; pair `cp.psd_wrap` with **Ledoit-Wolf shrinkage** or small ridge regularization (`+ 1e-6 * I`) and always return structured errors if `target_return > max(mu)` makes the problem infeasible (" + ch("NLP-07") + " & " + ch("APP-12") + ").",
    saasPlaybook: "Any time a SaaS balances risk vs return, energy battery losses (I^2 R), or diminishing marketing returns (concave log/root curves), swap SciPy LP for CVXPY + cp.psd_wrap() to retain global optimality guarantees.",
    file: "models/portfolio_qp.py",
    command: "python -c \"import numpy as np; from models.portfolio_qp import solve_portfolio; print(solve_portfolio(np.array([0.07,0.14]), np.diag([0.02,0.08]), 0.11))\"",
    checkpoint: "Verify status='optimal', weights sum to 1.0, and expected return >= 0.11.",
    simulatedOutput: `$ python -c "import numpy as np; from models.portfolio_qp import solve_portfolio; ..."
{'status': 'optimal', 'weights': [0.4286, 0.5714], 'std_dev': 0.1726}`,
    lineGuides: [
      {
        lines: "L4-L16",
        startLine: 4,
        endLine: 16,
        title: "Shape Check, Feasibility Pre-Screen & Eigenvalue PSD Clip",
        explanation: "Validates matrix dimensions, rejects impossible targets upfront, and projects slightly negative sample eigenvalues cleanly to PSD.",
      },
      {
        lines: "L17-L22",
        startLine: 17,
        endLine: 22,
        title: "Solve Global Conic QP",
        explanation: "Minimizes variance subject to target return >= R_min, full budget allocation sum(w)==1, no short-selling w>=0, and diversification cap w <= max_weight.",
      },
      {
        lines: "L23-L31",
        startLine: 23,
        endLine: 31,
        title: "SolverError, Infeasibility & Clamping Guard",
        explanation: "Catches cp.SolverError, verifies prob.status and w.value before rounding w to 4 decimals, and clamps max(0.0, prob.value) so sqrt(-1e-14) never returns NaN.",
      },
    ],
    quiz: {
      question: "Why should you always check prob.status before calling np.round(w.value, 4) in CVXPY?",
      options: [
        "If target_return exceeds the highest asset return, prob.status is 'infeasible' and w.value is None",
        "CVXPY returns strings inside w.value",
        "Because Sigma is always zero",
      ],
      correctIndex: 0,
      explanation: "Trying to call np.round(None, 4) on an infeasible user target crashes the worker instead of returning a clean 'infeasible' message.",
    },
    code: OPT_SAAS_FILES[6].code,
  },
  {
    id: 8,
    title: "solvers/validator.py — Independent Check",
    badge: "06 Verify",
    badgeColor: "#f9a8d4",
    goal: "Never blindly trust a black-box solver: independently verify every constraint and integrality rule within 1e-6.",
    problemStatement: "In real SaaS codebases, the bugliest failures are silent: a refactored matrix sign, a unit mismatch (minutes vs hours), `0.9999999` truncated via `int()`, or `NaN` creeping past a custom heuristic can pass right back to a plant floor unless an independent arithmetic verifier gates every output.",
    plainEnglish: "Even top solvers run on finite-precision IEEE-754 floating-point math, where 40.0 sometimes comes back as 39.999999999999 or a poorly scaled Big-M hides a tiny violation. Worse, a team member might accidentally swap a sign in matrix A during a refactor. Running an independent 10-line validator guarantees no bad schedule ever reaches a paying customer.",
    mathBridge: "Given candidate solution x*, directly substitute into every original business constraint: x >= -tol, a_i^T x <= b_i + tol, and |x_j - round(x_j)| <= tol when integer_only=True. Using tol = 1e-6 absorbs normal floating-point roundoff while catching real modeling bugs.",
    handWorkedTrace: `Safety Airbag Substitution Tests (b_mach = 100, b_asm = 80, tol = 1e-6):
- Valid Candidate (40, 20)    : isfinite OK; 2(40)+20 = 100 <= 100 + 1e-6; 40+2(20) = 80 <= 80 + 1e-6 -> PASS
- Bad Plan (60, 0)            : 2(60)+0 = 120 > 100 + 1e-6 -> ValueError("Machining capacity exceeded")
- Float Integer (3.0000001)   : abs(3.0000001 - 3) = 1e-7 <= 1e-6 -> snaps cleanly to v = 3 via int(round(...))
- Broken Integer (3.4, 4.0)   : abs(3.4 - 3) = 0.4 > 1e-6 -> ValueError("Integrality violation")`,
    stepByStepWalkthrough: [
      { step: "1. Enforce IEEE-754 Finiteness", detail: "Check `math.isfinite(v)` and `math.isfinite(p)` immediately so `NaN` can never slip silently past `>` comparisons." },
      { step: "2. Verify & Snap Integer Mode", detail: "When `req.integer_only` is True, check fractional distance to `round(...)` within `1e-6`, then snap BEFORE capacity checks." },
      { step: "3. Re-Evaluate Business Formulas Directly", detail: "Verify `2*v + p <= machining_hours + tol` and `v + 2*p <= assembly_hours + tol` completely independently of NumPy `A`." },
    ],
    productionEngineering: "Your independent validator should NEVER reuse helper functions from `models/` (avoiding correlated bugs!). Log validation failures as critical pager alerts (`Severity: Critical`), return job status `FAILED`, and store the offending artifact for post-mortem replay (" + ch("SOL-08") + ").",
    saasPlaybook: "Treat solvers/validator.py as your SaaS's 'airbag'. Log every validation failure to Sentry/Datadog and mark the job FAILED rather than letting a factory run an infeasible plan.",
    file: "solvers/validator.py",
    command: "python -c \"from schemas import ProductionRequest; from solvers.validator import verify_solution; verify_solution({'valves':40,'pumps':20}, ProductionRequest()); print('Verified!')\"",
    checkpoint: "Confirm valid plan passes silently and ValueError triggers on constraint violation.",
    simulatedOutput: `$ python -c "from schemas import ProductionRequest; from solvers.validator import verify_solution; verify_solution({'valves':40,'pumps':20}, ProductionRequest()); print('Verified!')"
Verified!`,
    lineGuides: [
      {
        lines: "L4-L11",
        startLine: 4,
        endLine: 11,
        title: "Finiteness Guard & Post-Rounding Integer Snap",
        explanation: "Rejects NaN/Inf values immediately via math.isfinite, then snaps integer variables to int(round(...)) before checking capacities.",
      },
      {
        lines: "L12-L17",
        startLine: 12,
        endLine: 17,
        title: "Independent Resource & Non-Negativity Check",
        explanation: "Re-evaluates 2*v + p <= machining_hours and v + 2*p <= assembly_hours within 1e-6 completely independently of SciPy matrices.",
      },
    ],
    quiz: {
      question: "Why check 2 * v + p > req.machining_hours + 1e-6 instead of strictly > req.machining_hours?",
      options: [
        "Floating-point solver outputs like 40.00000000000001 would cause false-positive crashes without a small feasibility tolerance",
        "To let users break capacity by 10 hours",
        "Python floats cannot compare without 1e-6",
      ],
      correctIndex: 0,
      explanation: "Hardware floating-point arithmetic introduces ~1e-15 noise; 1e-6 matches standard commercial solver feasibility tolerances.",
    },
    code: OPT_SAAS_FILES[7].code,
  },
  {
    id: 9,
    title: "engine.py — 5-Stage Pipeline",
    badge: "08 Engine",
    badgeColor: "#86efac",
    goal: "Wire validation -> model solve -> constraint verification -> dual extraction into one clean orchestrator.",
    problemStatement: "If model building, constraint validation, dual interpretation, and dispatch logic sit mixed inside FastAPI routes, you cannot unit-test math without spinning up an HTTP server or reuse the same engine across Batch Workers and CLI tools.",
    plainEnglish: "Great SaaS engineering separates WHAT the business problem is (schemas), HOW the math solves it (models), and WHETHER the answer is trustworthy (validator + sensitivity). engine.py connects those bricks in a clean linear pipeline that works identically from pytest, CLI scripts, or background API workers.",
    mathBridge: "Flow: req in R^4 -> solve_production_model() -> early exit if infeasible -> verify_solution(x*) checks Ax* <= b -> compute_shadow_prices(raw) maps duals y* for LP (or None for ILP).",
    handWorkedTrace: `End-to-End 5-Stage Trace on ProductionRequest():
Stage 1 (Inputs)     : b=[100.0, 80.0], c=[40.0, 50.0], integer_only=False
Stage 2 (Solve LP)   : HiGHS returns status='Optimal', x={valves:40.0, pumps:20.0}, objective=2600.0, raw_duals=[10.0, 20.0], mip_gap=0.0
Stage 3 (Guard)      : raw['x'] is not None -> proceed (if None, early return with shadow_prices=None!)
Stage 4 (Verify)     : verify_solution({'valves':40.0, 'pumps':20.0}, req) passes cleanly within 1e-6
Stage 5 (Interpret)  : compute_shadow_prices -> {'machining_usd_per_hr':10.0, 'assembly_usd_per_hr':20.0, 'net_overtime_roi':{'machining':10.0, 'assembly':20.0}, 'allowable_rhs':{'machining':[40.0, 160.0], 'assembly':[50.0, 200.0]}, 'recommendation':'Expand Assembly first (net +20.0 USD/hr after overtime)'}`,
    stepByStepWalkthrough: [
      { step: "1. Solve Pure Math Kernel", detail: "Call `solve_production_model(...)` extracting primal plan, slacks, and raw duals." },
      { step: "2. Exit Cleanly on Infeasibility", detail: "If `raw['x'] is None`, immediately return `{...raw, 'shadow_prices': None}` without calling `verify_solution`." },
      { step: "3. Verify & Interpret ROI", detail: "Run `verify_solution` airbag and enrich LP results with plain-English `shadow_prices` recommendations." },
      { step: "4. Unify Multi-Vertical Dispatch", detail: "Provide `dispatch_model(problem_type, payload)` routing `'production'`, `'facility'`, or `'portfolio'` cleanly." },
    ],
    productionEngineering: "Notice `engine.py` acts as the Application Service Layer (hexagonal architecture): HTTP handlers (`main.py`), Celery workers (`queue_worker.py`), and `pytest` (`test_optimization.py`) all call the exact same entry point while telemetry wraps `execute_pipeline` timing and status metrics (" + ch("SOL-08") + " & " + ch("PROD-03") + ").",
    saasPlaybook: "Notice engine.py has zero knowledge of HTTP status codes, Redis queues, or SQL tables. That clean boundary lets you add new verticals (Warehouse Engine, Routing Engine) side-by-side without rewriting your API layer.",
    file: "engine.py",
    command: "python -c \"from engine import execute_pipeline; from schemas import ProductionRequest; print(execute_pipeline(ProductionRequest()))\"",
    checkpoint: "Inspect complete verified JSON result dict with x, objective, slack, and shadow_prices.",
    simulatedOutput: `$ python -c "from engine import execute_pipeline; from schemas import ProductionRequest; print(execute_pipeline(ProductionRequest()))"
{'status': 'Optimal', 'x': {'valves': 40.0, 'pumps': 20.0}, 'objective': 2600.0, 'slack': {'machining': 0.0, 'assembly': 0.0}, 'raw_duals': [10.0, 20.0], 'mip_gap': 0.0, 'shadow_prices': {'machining_usd_per_hr': 10.0, 'assembly_usd_per_hr': 20.0, 'net_overtime_roi': {'machining': 10.0, 'assembly': 20.0}, 'allowable_rhs': {'machining': [40.0, 160.0], 'assembly': [50.0, 200.0]}, 'recommendation': 'Expand Assembly first (net +20.0 USD/hr after overtime)'}}`,
    lineGuides: [
      {
        lines: "L1-L7",
        startLine: 1,
        endLine: 7,
        title: "Clean Modular Imports",
        explanation: "Imports schemas, production LP/ILP, facility MILP, portfolio QP, validator, sensitivity analyzer, and IIS diagnostics.",
      },
      {
        lines: "L9-L19",
        startLine: 9,
        endLine: 19,
        title: "Solve & Plain-English Infeasibility Early Exit",
        explanation: "Executes HiGHS and safely routes failed/infeasible runs through solvers/diagnostics.py.",
      },
      {
        lines: "L20-L43",
        startLine: 20,
        endLine: 43,
        title: "Verify, Extract Overtime-Adjusted Duals & Dispatch",
        explanation: "Checks constraints within 1e-6, extracts net overtime duals + allowable RHS intervals for LP, and dispatches facility MILP or portfolio QP via dispatch_model().",
      },
    ],
    quiz: {
      question: "What breaks if engine.py skipped `if raw['x'] is None:` when a user submits an infeasible problem?",
      options: [
        "verify_solution(None, req) throws TypeError instead of returning the infeasible status cleanly",
        "HiGHS automatically makes it feasible",
        "Shadow prices become positive",
      ],
      correctIndex: 0,
      explanation: "Guarding None before calling verify_solution ensures infeasible jobs terminate gracefully with diagnostic status.",
    },
    code: OPT_SAAS_FILES[2].code,
  },
  {
    id: 10,
    title: "queue_worker.py — Async Job Isolation",
    badge: "08 Worker",
    badgeColor: "#fcd34d",
    goal: "Isolate CPU-heavy optimization runs behind thread-safe QUEUED -> RUNNING -> COMPLETED/FAILED transitions.",
    problemStatement: "If a SaaS runs Branch-and-Cut directly inside an HTTP handler, a single 45-second MILP stalls web workers, blocks `/health` probes, triggers 504 Gateway Timeouts behind Vercel/Nginx, and risks race conditions when status polls arrive concurrently.",
    plainEnglish: "A complex MILP can take 10 seconds to 15 minutes and use 100% of a CPU core. If you run it directly inside an HTTP web request, browsers time out at 30 seconds and other users cannot even load the homepage! Instead, a background worker picks up queued jobs safely while HTTP endpoints return in 5 milliseconds.",
    mathBridge: "Because optimization solvers mutate large branch-and-bound trees in memory, job state transitions (QUEUED -> RUNNING -> COMPLETED or FAILED) must be guarded by a lock (JOBS_LOCK locally; atomic PostgreSQL row updates + Redis/Celery queues in cloud production).",
    handWorkedTrace: `Async State Machine Lifecycle Trace (job_id = "8d2a..."):
- t = 0 ms   (HTTP Thread)   : Acquire JOBS_LOCK -> store JOBS[id] = {status: "QUEUED", org_id: "acme"} -> release lock -> return HTTP 202.
- t = 2 ms   (Worker Start)  : Acquire JOBS_LOCK -> verify job exists -> set status = "RUNNING" -> RELEASE lock!
- t = 2..150ms (Unlocked!)   : Execute CPU-bound execute_pipeline(req) OUTSIDE JOBS_LOCK so GET /v1/jobs/{id} never blocks!
- t = 152 ms (Worker Finish) : Acquire JOBS_LOCK -> set status = "COMPLETED", result = {...} (or "FAILED", error = str(exc) on exception).`,
    stepByStepWalkthrough: [
      { step: "1. Initialize Shared Locks & Dedup Store", detail: "Keep `JOBS`, `IDEMPOTENCY`, and `JOBS_LOCK` cleanly encapsulated in the worker module." },
      { step: "2. Guard Missing Job Tickets", detail: "Wait/return safely if a canceled or deleted `job_id` is no longer present inside `JOBS`." },
      { step: "3. Never Hold Locks During Solves", detail: "Mark `RUNNING`, release `JOBS_LOCK`, run CPU math (`execute_pipeline`), then re-acquire lock only to commit the result." },
      { step: "4. Capture Exceptions into FAILED State", detail: "Wrap `execute_pipeline` in `try/except Exception` so solver errors surface cleanly instead of zombie `RUNNING` jobs." },
    ],
    productionEngineering: "Replace the local `JOBS` dict + `BackgroundTasks` with PostgreSQL + Redis + Celery/ARQ worker pods (`docker-compose` / Kubernetes), cap worker memory via OS `cgroups`, enforce `soft_time_limit`, and run `SELECT ... FOR UPDATE` on `organizations` to prevent concurrent-job quota races (" + ch("PROD-03") + " & " + ch("PROD-05") + ").",
    saasPlaybook: "Locally during development, Python's threading.Lock + FastAPI BackgroundTasks lets you run zero-Docker demos. For real paying customers, deploy Celery/RQ/Arq workers in separate Docker containers with memory limits and solver timeouts per pricing tier.",
    file: "queue_worker.py",
    command: "python -c \"import queue_worker; print('Worker lock ready:', hasattr(queue_worker, 'JOBS_LOCK'))\"",
    checkpoint: "Confirm JOBS_LOCK protects job status and exceptions transition to FAILED cleanly.",
    simulatedOutput: `$ python -c "import queue_worker; print('Worker lock ready:', hasattr(queue_worker, 'JOBS_LOCK'))"
Worker lock ready: True`,
    lineGuides: [
      {
        lines: "L1-L7",
        startLine: 1,
        endLine: 7,
        title: "Thread-Safe Job Store",
        explanation: "Initializes JOBS dict alongside JOBS_LOCK so concurrent web threads and background tasks never race on shared dictionary state.",
      },
      {
        lines: "L9-L16",
        startLine: 9,
        endLine: 16,
        title: "Safe Lifecycle Transition (RUNNING -> COMPLETED)",
        explanation: "Marks status RUNNING before starting CPU work, runs execute_pipeline outside the lock so GET polling never blocks, then stores COMPLETED + result.",
      },
      {
        lines: "L17-L23",
        startLine: 17,
        endLine: 23,
        title: "Exception Safety (FAILED State)",
        explanation: "Catches exceptions so a buggy dataset or timeout marks FAILED with diagnostics instead of leaving jobs spinning forever in RUNNING.",
      },
    ],
    quiz: {
      question: "Why should the worker NOT hold JOBS_LOCK while execute_pipeline(req) is running for 60 seconds?",
      options: [
        "Holding the lock during the solve would block GET /v1/jobs/{id} status polls from reading progress",
        "Python locks expire after 5 seconds",
        "HiGHS cannot run inside a lock",
      ],
      correctIndex: 0,
      explanation: "Only guard quick in-memory reads/writes with the lock—never hold a shared mutex across long CPU computations.",
    },
    code: OPT_SAAS_FILES[3].code,
  },
  {
    id: 11,
    title: "main.py — FastAPI Endpoints",
    badge: "08 FastAPI",
    badgeColor: "#fdba74",
    goal: "Expose clean HTTP 202 Accepted job submission and HTTP 200 OK status polling with automatic OpenAPI docs.",
    problemStatement: "Frontend browsers need non-blocking APIs that reject bad inputs immediately (`422`), avoid duplicate billing if mobile networks retry a `POST` (`Idempotency-Key`), protect tenant isolation across organizations (`X-API-Key`), enforce valid lifecycle guards (`409` on premature `/duals`), and compute LP vs ILP scenario comparisons.",
    plainEnglish: "main.py is the thin front door connecting your Next.js / React frontend to the background solver worker. When the user clicks 'Optimize Plan', the browser sends JSON to POST /v1/jobs, gets back a tracking ticket (job_id) in under 10 milliseconds, and polls GET /v1/jobs/{job_id} until results appear.",
    mathBridge: "FastAPI validates incoming floats against ProductionRequest automatically, returns HTTP 422 on invalid bounds, deduplicates retries via Idempotency-Key + org_id, dispatches run_optimization_job asynchronously, strips internal org_id metadata from responses, and enforces HTTP 409 if /duals is queried before completion or on ILP runs.",
    handWorkedTrace: `HTTP Wire Protocol & Status Codes Check:
1. POST /v1/jobs (Headers: X-API-Key=acme, Idempotency-Key=req-99)
   -> 202 Accepted: {"job_id": "8d2a...", "status": "QUEUED", "result": null}
   -> Re-POST same Idempotency-Key=req-99 -> returns existing "8d2a..." WITHOUT queuing a duplicate job!
2. GET /v1/jobs/8d2a... (with wrong X-API-Key=rival) -> 404 Not Found (strict tenant isolation!)
3. GET /v1/jobs/8d2a.../duals while QUEUED or integer_only=True -> 409 Conflict (clear HTTP state error)
4. POST /v1/scenarios/compare -> runs both LP (integer_only=False, Z_LP) & ILP (integer_only=True, Z_ILP) -> computes exact integrality_gap = Z_LP - Z_ILP.`,
    stepByStepWalkthrough: [
      { step: "1. Configure Strict CORS & OpenAPI", detail: "Allow localhost frontend origins (`localhost:3000`, `127.0.0.1:3000`) and expose automatic Swagger UI at `/docs`." },
      { step: "2. Implement Idempotent 202 Submission", detail: "Check `(x_api_key, idempotency_key)` inside `JOBS_LOCK` before generating a new `uuid4()` job ticket." },
      { step: "3. Strip Internal Tenant Keys & Enforce 409", detail: "Exclude `org_id` from serialized responses and reject `/duals` with `409 Conflict` until `COMPLETED` with LP duals." },
      { step: "4. Expose Scenario Integrality Compare", detail: "Add `/v1/scenarios/compare` reusing `execute_pipeline` to return `lp`, `ilp`, and exact dollar `integrality_gap`." },
    ],
    productionEngineering: "In cloud production, verify hashed API keys or JWT claims against Postgres (`organizations.api_key_hash`), support Server-Sent Events (`/v1/jobs/{id}/events`) alongside polling, and enqueue scenario sweeps asynchronously whenever batch count exceeds ~5–10 MILP runs (" + ch("PROD-03") + " & " + ch("PROD-05") + ").",
    saasPlaybook: "Connect any Next.js/React form directly using `fetch('http://localhost:8000/v1/jobs', { method: 'POST', headers: {'Content-Type':'application/json', 'X-API-Key': orgKey}, body: JSON.stringify(payload) })`, read `job_id` from the 202 response, and poll `GET /v1/jobs/{job_id}` every 500ms until status === 'COMPLETED'.",
    file: "main.py",
    command: "uvicorn main:app --reload --port 8000",
    checkpoint: "Open http://localhost:8000/docs, test /health, POST /v1/jobs (202), GET /v1/jobs/{id}, /duals, and /v1/scenarios/compare.",
    simulatedOutput: `INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     127.0.0.1:54112 - "POST /v1/jobs HTTP/1.1" 202 Accepted
INFO:     127.0.0.1:54114 - "GET /v1/jobs/8d2a... HTTP/1.1" 200 OK
INFO:     127.0.0.1:54118 - "POST /v1/scenarios/compare HTTP/1.1" 200 OK`,
    lineGuides: [
      {
        lines: "L1-L22",
        startLine: 1,
        endLine: 22,
        title: "CORS Middleware & X-API-Key Auth Guard",
        explanation: "Loads env-driven CORS origins and enforces X-API-Key validation before executing any tenant-scoped route.",
      },
      {
        lines: "L28-L45",
        startLine: 28,
        endLine: 45,
        title: "Non-Blocking Tenant-Scoped & Idempotent 202 Submission",
        explanation: "Deduplicates (org_id, idempotency_key) under JOBS_LOCK, persists QUEUED state, dispatches worker execution, and returns 202 Accepted.",
      },
      {
        lines: "L47-L88",
        startLine: 47,
        endLine: 88,
        title: "Tenant Polling, 409 Duals Guard & Re-Validated Scenario Compare",
        explanation: "Strips internal org_id from GET /v1/jobs/{id}, enforces HTTP 409 on premature or ILP /duals requests, and re-validates scenario deltas via ProductionRequest.model_validate().",
      },
    ],
    quiz: {
      question: "What HTTP status code should POST /v1/jobs return when an optimization task is accepted into a background worker queue?",
      options: ["202 Accepted", "500 Internal Server Error", "404 Not Found"],
      correctIndex: 0,
      explanation: "HTTP 202 Accepted explicitly tells clients 'your valid request has been accepted for asynchronous processing; poll GET /v1/jobs/{id} for the result.'",
    },
    code: OPT_SAAS_FILES[0].code,
  },
  {
    id: 12,
    title: "tests/test_optimization.py — Regression Suite",
    badge: "06 Pytest",
    badgeColor: "#86efac",
    goal: "Lock in mathematical truth forever: automate primal, objective, and Strong Duality verification in CI.",
    problemStatement: "Standard web tests check HTTP `200`, which still passes if someone flips `<=` to `>=` or drops a constraint term in `production_lp.py`. Only automated mathematical assertions checking hand-worked primal optima, integer lattice optima, Strong Duality ($c^T x^* = b^T y^*$), and validator rejection stop silent math regressions.",
    plainEnglish: "Ordinary software bugs crash noisily. Optimization bugs are sneakiest of all—a flipped <= sign or missing negation still prints numbers that 'look plausible' while silently losing customers thousands of dollars! Writing automated mathematical tests comparing solver output against hand-worked Strong Duality solutions protects your SaaS forever.",
    mathBridge: "Checks primal optimum x* = (40, 20), optimal profit Z* = 2600.0, dual shadow prices y* = (10, 20), and indirectly locks in Strong Duality (100*10 + 80*20 = 2600 = c^T x*) within 1e-6.",
    handWorkedTrace: `CI Mathematical Proof Suite:
1. Test 1 (test_workshop_lp_strong_duality) : Assert x=(40,20), obj=2600, duals=(10,20) within 1e-6
   -> Implicitly proves Strong Duality: 100*(10) + 80*(20) = 2600.00 == 40*(40) + 50*(20)!
2. Test 2 (test_workshop_ilp_lattice)        : b=(10.5, 11), c=(40, 30), integer_only=True
   -> Assert x=(3, 4), shadow_prices=None (Branch-and-Cut matches hand enumeration!).
3. Test 3 (test_validator_rejects_over_capacity): Feed invalid x=(60, 0) where 2*60 = 120 > 100
   -> Assert verify_solution(...) raises ValueError!
4. Test 4 (test_api_ilp_duals_returns_409_and_422_forbids_typos): Verify missing X-API-Key -> 401, typo key -> 422, ILP /duals -> 409.
5. Test 5 (test_facility_missing_lane_raises_keyerror): Verify missing route key fails loudly with KeyError.`,
    stepByStepWalkthrough: [
      { step: "1. Lock Hand-Solved LP + Strong Duality", detail: "Assert primal variables, objective value, and dual multipliers match our hand-derived Lesson 3 values within `1e-6`." },
      { step: "2. Assert Exact Discrete Integer Lattice", detail: "Verify `integer_only=True` hits `(3, 4)` at `(10.5, 11)` rather than invalid rounded `(4, 4)` or `(3, 5)`." },
      { step: "3. Test Negative Failure Boundaries", detail: "Confirm `verify_solution` raises `ValueError` on impossible capacities, FastAPI enforces `401`/`422`/`409`, and missing freight lanes raise `KeyError`." },
    ],
    productionEngineering: "Run `pytest` in GitHub Actions on every PR alongside FastAPI `TestClient` integration tests (`401` auth, `422` validation, `409` dual guard, `Idempotency-Key` deduplication, cross-tenant `404` isolation, and known infeasible datasets) before any deploy touches customers (" + ch("SOL-08") + " & " + ch("PROD-03") + ").",
    saasPlaybook: "Before shipping ANY SaaS release, run pytest in GitHub Actions with test cases for: (1) known hand-solved optimum, (2) known infeasible input, (3) integer vs LP integrality gap, and (4) scaling stress tests (large vs tiny coefficients).",
    file: "tests/test_optimization.py",
    command: "python -m pytest -v",
    checkpoint: "All 5 regression tests pass (LP Strong Duality, ILP Lattice, Validator Rejection, FastAPI 401/422/409 Guards, Missing Freight KeyError).",
    simulatedOutput: `$ python -m pytest -v
============================= test session starts =============================
collected 5 items

tests/test_optimization.py::test_workshop_lp_strong_duality PASSED                 [ 20%]
tests/test_optimization.py::test_workshop_ilp_lattice PASSED                        [ 40%]
tests/test_optimization.py::test_validator_rejects_over_capacity PASSED             [ 60%]
tests/test_optimization.py::test_api_ilp_duals_returns_409_and_422_forbids_typos PASSED [ 80%]
tests/test_optimization.py::test_facility_missing_lane_raises_keyerror PASSED       [100%]

============================== 5 passed in 0.24s ==============================`,
    lineGuides: [
      {
        lines: "L1-L9",
        startLine: 1,
        endLine: 9,
        title: "Test Pipeline & FastAPI TestClient Setup",
        explanation: "Exercises Pydantic schemas, HiGHS LP/ILP solver, independent constraint validator, and FastAPI HTTP routes end-to-end.",
      },
      {
        lines: "L11-L24",
        startLine: 11,
        endLine: 24,
        title: "Assert LP Strong Duality & Integer Lattice",
        explanation: "Verifies x*=(40,20), Z*=2600, duals=(10,20) within 1e-6, plus discrete Branch-and-Cut integer optimum (3, 4).",
      },
      {
        lines: "L26-L45",
        startLine: 26,
        endLine: 45,
        title: "Assert Validator, 401/422/409 Guards & Fail-Loud Freight",
        explanation: "Confirms verify_solution raises ValueError, FastAPI blocks missing keys (401), typos (422), and ILP /duals (409), and facility_milp fails on missing lanes.",
      },
    ],
    quiz: {
      question: "Why check both primal x* = (40, 20) AND dual shadow prices (10, 20) in pytest?",
      options: [
        "Primal feasibility + Dual feasibility + equal objective (100*10 + 80*20 == 2600) mathematically certifies global LP optimality!",
        "pytest requires at least 5 assert lines",
        "To measure CPU clock speed",
      ],
      correctIndex: 0,
      explanation: "Strong Duality provides an ironclad mathematical certificate: if primal and dual objectives match at feasible primal/dual vectors, no better solution exists anywhere!",
    },
    code: OPT_SAAS_FILES[9].code,
  },
];

function solveLPObjectiveOnly(b1: number, b2: number, c1: number, c2: number) {
  const scale = Math.max(1, b1, b2);
  const eps = 1e-11 * scale;
  const candidates = [
    { x1: 0, x2: 0 },
    { x1: b1 / 2, x2: 0 },
    { x1: 0, x2: b1 },
    { x1: b2, x2: 0 },
    { x1: 0, x2: b2 / 2 },
    { x1: (2 * b1 - b2) / 3, x2: (2 * b2 - b1) / 3 },
  ].filter(
    (p) =>
      p.x1 >= -eps &&
      p.x2 >= -eps &&
      2 * p.x1 + p.x2 <= b1 + eps &&
      p.x1 + 2 * p.x2 <= b2 + eps
  );

  let best = { x1: 0, x2: 0, z: -Infinity };
  const tied: Array<{ x1: number; x2: number; z: number }> = [];
  for (const p of candidates) {
    const cx1 = Math.max(0, p.x1);
    const cx2 = Math.max(0, p.x2);
    const z = c1 * cx1 + c2 * cx2;
    if (z > best.z + 1e-9 * Math.max(1, z)) {
      best = { x1: cx1, x2: cx2, z };
      tied.length = 0;
      tied.push(best);
    } else if (Math.abs(z - best.z) <= 1e-9 * Math.max(1, Math.abs(best.z))) {
      tied.push({ x1: cx1, x2: cx2, z });
    }
  }
  const hasAlt = tied.some(
    (pt) => Math.hypot(pt.x1 - best.x1, pt.x2 - best.x2) > 1e-6 * Math.max(1, b1, b2)
  );
  return { best, hasAlt };
}

/**
 * Exact 2-variable LP & Integer solver for the workshop problem:
 * max c1*x1 + c2*x2  s.t.  2*x1 + x2 <= b1,  x1 + 2*x2 <= b2,  x1, x2 >= 0
 * Computes exact right/left directional shadow prices (safe under degeneracy),
 * allowable RHS basis ranges, alternative-optima detection, and O(1) integer lattice solve.
 */
export function solveWorkshopExact(params: {
  machining_hours: number;
  assembly_hours: number;
  profit_valve: number;
  profit_pump: number;
  integer_only?: boolean;
}) {
  const b1 = Number.isFinite(params.machining_hours) && params.machining_hours > 0 ? params.machining_hours : 1e-9;
  const b2 = Number.isFinite(params.assembly_hours) && params.assembly_hours > 0 ? params.assembly_hours : 1e-9;
  const c1 = Math.max(0, params.profit_valve);
  const c2 = Math.max(0, params.profit_pump);

  const { best: lpBest, hasAlt: alternative_optima } = solveLPObjectiveOnly(b1, b2, c1, c2);

  const s1 = Math.max(0, b1 - (2 * lpBest.x1 + lpBest.x2));
  const s2 = Math.max(0, b2 - (lpBest.x1 + 2 * lpBest.x2));

  // Exact directional shadow prices via small forward/backward RHS perturbations:
  // Handles primal degeneracy cleanly (e.g. b = (8, 16), c = (40, 50) -> y1+ = 10 != y1- = 50)
  const h1 = b1 * 1e-6;
  const h2 = b2 * 1e-6;
  const zB1Plus = solveLPObjectiveOnly(b1 + h1, b2, c1, c2).best.z;
  const zB1Minus = solveLPObjectiveOnly(Math.max(0, b1 - h1), b2, c1, c2).best.z;
  const zB2Plus = solveLPObjectiveOnly(b1, b2 + h2, c1, c2).best.z;
  const zB2Minus = solveLPObjectiveOnly(b1, Math.max(0, b2 - h2), c1, c2).best.z;

  const y1Plus = Math.max(0, (zB1Plus - lpBest.z) / h1);
  const y1Minus = Math.max(0, (lpBest.z - zB1Minus) / h1);
  const y2Plus = Math.max(0, (zB2Plus - lpBest.z) / h2);
  const y2Minus = Math.max(0, (lpBest.z - zB2Minus) / h2);

  const degenerate =
    Math.abs(y1Plus - y1Minus) > 1e-3 || Math.abs(y2Plus - y2Minus) > 1e-3;

  // Compute exact allowable RHS intervals from active constraints & (c1, c2) profit ratio
  const allowableInterval = (
    bVal: number,
    bOther: number,
    cSelf: number,
    cOther: number
  ): [number, number] => {
    if (cSelf <= 0 && cOther <= 0) return [0, Infinity];
    const epsC = 1e-9 * Math.max(1, cSelf, cOther);
    const epsB = 1e-7 * Math.max(1, bVal, bOther);
    if (cSelf >= 2 * cOther - epsC) {
      const bp = 2 * bOther;
      return bVal < bp - epsB ? [0, bp] : [bp, Infinity];
    }
    if (cOther >= 2 * cSelf - epsC) {
      const bp = bOther / 2;
      return bVal < bp - epsB ? [0, bp] : [bp, Infinity];
    }
    const loBp = bOther / 2;
    const hiBp = 2 * bOther;
    if (bVal < loBp - epsB) return [0, loBp];
    if (bVal < hiBp - epsB) return [loBp, hiBp];
    return [hiBp, Infinity];
  };

  const [b1Min, b1Max] = allowableInterval(b1, b2, c1, c2);
  const [b2Min, b2Max] = allowableInterval(b2, b1, c2, c1);

  const lpBound = Number(lpBest.z.toFixed(2)) + 0.0;

  if (!params.integer_only) {
    return {
      status: "Optimal",
      x: {
        valves: Number(lpBest.x1.toFixed(4)) + 0.0,
        pumps: Number(lpBest.x2.toFixed(4)) + 0.0,
      },
      objective: lpBound,
      slack: {
        machining: Number(s1.toFixed(4)) + 0.0,
        assembly: Number(s2.toFixed(4)) + 0.0,
      },
      shadow_prices: {
        machining_usd_per_hr: Number(y1Plus.toFixed(4)) + 0.0,
        assembly_usd_per_hr: Number(y2Plus.toFixed(4)) + 0.0,
      },
      directional_duals: {
        machining_plus: Number(y1Plus.toFixed(4)) + 0.0,
        machining_minus: Number(y1Minus.toFixed(4)) + 0.0,
        assembly_plus: Number(y2Plus.toFixed(4)) + 0.0,
        assembly_minus: Number(y2Minus.toFixed(4)) + 0.0,
      },
      allowable_rhs: {
        machining: [Number(b1Min.toFixed(2)), Number.isFinite(b1Max) ? Number(b1Max.toFixed(2)) : null] as [number, number | null],
        assembly: [Number(b2Min.toFixed(2)), Number.isFinite(b2Max) ? Number(b2Max.toFixed(2)) : null] as [number, number | null],
      },
      degenerate,
      alternative_optima,
      lp_bound: lpBound,
    };
  }

  // O(1) exact 2-variable integer lattice solver using parity linearity across both constraint faces
  const intEps = 1e-9 * Math.max(1, b1, b2);
  const maxX1 = Math.max(0, Math.floor(Math.min(b1 / 2, b2) + intEps));
  const candidatesX1 = new Set<number>();
  const addWindow = (center: number) => {
    const c = Math.round(center);
    for (let d = -6; d <= 6; d++) {
      const xi = c + d;
      if (xi >= 0 && xi <= maxX1) candidatesX1.add(xi);
    }
  };
  addWindow(0);
  addWindow((2 * b1 - b2) / 3);
  addWindow(lpBest.x1);
  addWindow(maxX1);

  let intBest = { x1: 0, x2: 0, z: 0 };
  for (const x1 of candidatesX1) {
    const x2 = Math.floor(Math.min(b1 - 2 * x1, (b2 - x1) / 2) + intEps);
    if (x2 >= 0) {
      const z = c1 * x1 + c2 * x2;
      if (z > intBest.z) intBest = { x1, x2, z };
    }
  }

  const is1 = Math.max(0, b1 - (2 * intBest.x1 + intBest.x2));
  const is2 = Math.max(0, b2 - (intBest.x1 + 2 * intBest.x2));
  const intObj = Number(intBest.z.toFixed(2)) + 0.0;
  return {
    status: "Optimal (Integer)",
    x: { valves: intBest.x1, pumps: intBest.x2 },
    objective: intObj,
    slack: {
      machining: Number(is1.toFixed(4)) + 0.0,
      assembly: Number(is2.toFixed(4)) + 0.0,
    },
    shadow_prices: null,
    directional_duals: null,
    allowable_rhs: null,
    degenerate: false,
    alternative_optima: false,
    lp_bound: lpBound,
    integrality_gap: Number((lpBound - intObj).toFixed(2)) + 0.0,
  };
}

