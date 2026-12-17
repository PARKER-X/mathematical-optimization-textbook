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
}

export interface ProjectFile {
  path: string;
  folder: "CORE" | "MODELS" | "SOLVERS" | "TESTS";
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
    code: `from fastapi import FastAPI, BackgroundTasks, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional
import uuid
from schemas import ProductionRequest, JobResponse
from engine import execute_pipeline
from queue_worker import JOBS, IDEMPOTENCY, JOBS_LOCK, run_optimization_job

app = FastAPI(title="OptSaaS Production Engine", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://127.0.0.1:8000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/v1/jobs", response_model=JobResponse, status_code=202)
def submit_job(
    req: ProductionRequest,
    bg: BackgroundTasks,
    x_api_key: str = Header(default="demo-org"),
    idempotency_key: Optional[str] = Header(default=None),
):
    with JOBS_LOCK:
        if idempotency_key and (x_api_key, idempotency_key) in IDEMPOTENCY:
            existing = JOBS[IDEMPOTENCY[(x_api_key, idempotency_key)]]
            return {k: v for k, v in existing.items() if k != "org_id"}
        job_id = str(uuid.uuid4())
        JOBS[job_id] = {"job_id": job_id, "org_id": x_api_key, "status": "QUEUED", "result": None}
        if idempotency_key:
            IDEMPOTENCY[(x_api_key, idempotency_key)] = job_id
        snapshot = {k: v for k, v in JOBS[job_id].items() if k != "org_id"}
    bg.add_task(run_optimization_job, job_id, req)
    return snapshot

@app.get("/v1/jobs/{job_id}", response_model=JobResponse)
def get_job(job_id: str, x_api_key: str = Header(default="demo-org")):
    with JOBS_LOCK:
        job = JOBS.get(job_id)
        if not job or job["org_id"] != x_api_key:
            raise HTTPException(status_code=404, detail="Job not found")
        return {k: v for k, v in job.items() if k != "org_id"}

@app.get("/v1/jobs/{job_id}/duals")
def get_job_duals(job_id: str, x_api_key: str = Header(default="demo-org")):
    job = get_job(job_id, x_api_key)
    if job["status"] != "COMPLETED":
        raise HTTPException(status_code=409, detail=f"Job status is {job['status']}, wait for COMPLETED")
    res = job.get("result") or {}
    return {"job_id": job_id, "shadow_prices": res.get("shadow_prices"), "slack": res.get("slack")}

@app.post("/v1/scenarios/compare")
def compare_scenarios(req: ProductionRequest):
    lp = execute_pipeline(req.model_copy(update={"integer_only": False}))
    ilp = execute_pipeline(req.model_copy(update={"integer_only": True}))
    gap = round(lp["objective"] - ilp["objective"], 2) if lp["x"] and ilp["x"] else None
    return {"lp": lp, "ilp": ilp, "integrality_gap": gap}`,
    annotations: [
      {
        lines: "L1-L15",
        startLine: 1,
        endLine: 15,
        title: "FastAPI App & CORS Middleware",
        desc: "Enables browser CORS from localhost:3000 / 127.0.0.1:3000 so React/Next.js frontends can submit jobs cleanly.",
      },
      {
        lines: "L21-L37",
        startLine: 21,
        endLine: 37,
        title: "202 Accepted Tenant-Scoped & Idempotent Submit",
        desc: "Deduplicates retries via (X-API-Key, Idempotency-Key), stores QUEUED state under lock, and dispatches worker.",
      },
      {
        lines: "L39-L59",
        startLine: 39,
        endLine: 59,
        title: "Polling, 409-Guarded Dual Export & Compare",
        desc: "Enforces tenant isolation on GET /v1/jobs/{id}, returns 409 if duals requested before completion, and compares LP vs ILP.",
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
      },
      {
        question: "What validates negative machine hours before the solver runs?",
        options: ["HiGHS", "Pydantic ProductionRequest", "UUID"],
        correctIndex: 1,
      },
      {
        question: "What happens if get_job receives an unknown job_id?",
        options: ["Returns 404 Not Found", "Starts a new solve", "Returns empty dict"],
        correctIndex: 0,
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
    calledBy: ["main.py", "engine.py", "queue_worker.py", "solvers/validator.py", "tests/test_optimization.py"],
    calls: ["pydantic"],
    readsWrites: "Pure immutable data contracts.",
    code: `from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Dict, Any

class ProductionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    machining_hours: float = Field(default=100.0, gt=0)
    assembly_hours: float = Field(default=80.0, gt=0)
    profit_valve: float = Field(default=40.0, ge=0)
    profit_pump: float = Field(default=50.0, ge=0)
    integer_only: bool = Field(default=False)

class JobResponse(BaseModel):
    job_id: str
    status: str
    result: Optional[Dict[str, Any]] = None`,
    annotations: [
      {
        lines: "L4-L10",
        startLine: 4,
        endLine: 10,
        title: "Domain Bounds, Strict Fields & Finite Numbers",
        desc: "ConfigDict(extra='forbid', allow_inf_nan=False) rejects unknown JSON keys, NaN, and Inf before reaching the solver.",
      },
      {
        lines: "L12-L15",
        startLine: 12,
        endLine: 15,
        title: "Typed Response Contract",
        desc: "Standardizes job_id, status (QUEUED/RUNNING/COMPLETED), and result payload.",
      },
    ],
    quiz: [
      {
        question: "What does Field(gt=0) guarantee on machining_hours?",
        options: ["It is an integer", "It must be strictly greater than zero", "It defaults to 0"],
        correctIndex: 1,
      },
      {
        question: "What does integer_only=True switch the model from?",
        options: ["LP to ILP", "NLP to LP", "QP to SOCP"],
        correctIndex: 0,
      },
      {
        question: "Why validate inputs in schemas.py instead of inside the solver?",
        options: [
          "Solvers cannot parse JSON",
          "Fail fast with clear 422 errors before allocating solver memory",
          "To skip Simplex",
        ],
        correctIndex: 1,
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
    calls: ["models/production_lp.py", "models/facility_milp.py", "models/portfolio_qp.py", "solvers/validator.py", "solvers/sensitivity.py"],
    readsWrites: "Produces verified primal solution, objective, slack, and shadow prices across model types.",
    code: `from schemas import ProductionRequest
from models.production_lp import solve_production_model
from models.facility_milp import solve_facility_location
from models.portfolio_qp import solve_portfolio
from solvers.validator import verify_solution
from solvers.sensitivity import compute_shadow_prices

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
        return {**raw, "shadow_prices": None}
    # 2. Independently verify every constraint
    verify_solution(raw["x"], req)
    # 3. Extract economic shadow prices (for LP)
    duals = compute_shadow_prices(raw) if not req.integer_only else None
    return {**raw, "shadow_prices": duals}

def dispatch_model(kind: str, payload: dict) -> dict:
    if kind == "facility":
        return solve_facility_location(**payload)
    if kind == "portfolio":
        return solve_portfolio(**payload)
    return execute_pipeline(ProductionRequest(**payload))`,
    annotations: [
      {
        lines: "L8-L18",
        startLine: 8,
        endLine: 18,
        title: "Model Construction, Solve & Guard",
        desc: "Delegates matrix building and HiGHS execution to models/production_lp.py and returns early if infeasible.",
      },
      {
        lines: "L19-L30",
        startLine: 19,
        endLine: 30,
        title: "Verification, Duals & Multi-Model Dispatch",
        desc: "Verifies constraints in Python, extracts duals for LP, and dispatches facility MILP or portfolio QP models.",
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
      },
      {
        question: "Why run verify_solution() after the solver finishes?",
        options: [
          "To catch floating-point tolerance violations or unit bugs",
          "To make the solver faster",
          "To generate HTML",
        ],
        correctIndex: 0,
      },
      {
        question: "Which module builds the LP/ILP matrices?",
        options: ["main.py", "models/production_lp.py", "schemas.py"],
        correctIndex: 1,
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
      },
      {
        question: "In production, what replaces the in-memory JOBS dict + BackgroundTasks?",
        options: ["PostgreSQL + Redis/Celery worker containers", "CSS", "LocalStorage"],
        correctIndex: 0,
      },
      {
        question: "Why transition to RUNNING before calling execute_pipeline?",
        options: [
          "So polling clients know a worker picked up the job",
          "To reset the UUID",
          "To skip validation",
        ],
        correctIndex: 0,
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
            return {"status": res.message, "x": None, "objective": None, "slack": None, "raw_duals": None}
        duals = (-res.ineqlin.marginals).tolist()
        slack = res.slack.tolist()
    else:
        constraints = LinearConstraint(A, -np.inf, b)
        res = milp(c=c, integrality=[1, 1], bounds=Bounds(0, np.inf), constraints=constraints, options={"time_limit": 30.0, "mip_rel_gap": 0.0})
        if res.x is None:
            return {"status": res.message, "x": None, "objective": None, "slack": None, "raw_duals": None}
        duals = None
        slack = (b - A @ res.x).tolist()

    return {
        "status": "Optimal" if res.success else res.message,
        "x": {"valves": float(res.x[0]), "pumps": float(res.x[1])},
        "objective": float(-res.fun),
        "slack": {"machining": float(slack[0]), "assembly": float(slack[1])},
        "raw_duals": duals,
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
        lines: "L11-L16",
        startLine: 11,
        endLine: 16,
        title: "Continuous LP via HiGHS (With Time Limit)",
        desc: "Solves LP with explicit 30s time limit, guards against failure, and extracts duals from res.ineqlin.marginals.",
      },
      {
        lines: "L17-L23",
        startLine: 17,
        endLine: 23,
        title: "Pure Integer ILP via Branch & Cut",
        desc: "Passes integrality=[1, 1], 30s timeout, and 0.0% MIP gap to scipy.optimize.milp.",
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
      },
      {
        question: "What does integrality=[1, 1] enforce?",
        options: ["Binary variables only", "Both x1 and x2 must be integers", "Non-negativity"],
        correctIndex: 1,
      },
      {
        question: "How is slack computed for Ax <= b?",
        options: ["A @ x - b", "b - A @ x", "c^T x"],
        correctIndex: 1,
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
    get_cost = lambda i, j: ship_cost[i, j] if (i, j) in ship_cost else ship_cost.get(f"{i}->{j}", ship_cost.get(i, {}).get(j, 0.0))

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

    m.solve(pulp.PULP_CBC_CMD(msg=False, timeLimit=30, gapRel=0.01, threads=2))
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
        lines: "L5-L6",
        startLine: 5,
        endLine: 6,
        title: "Mixed Binary & Continuous Variables",
        desc: "y[i] is Binary {0,1} (open/close); x[i,j] >= 0 is continuous shipping volume.",
      },
      {
        lines: "L14-L17",
        startLine: 14,
        endLine: 17,
        title: "Tight Capacity & Disaggregate Linking Cuts",
        desc: "Aggregate cap[i]*y[i] plus disaggregate x[i,j] <= min(cap[i], demand[j])*y[i] tighten the LP relaxation.",
      },
    ],
    quiz: [
      {
        question: "If y[i] = 0, what does sum(x[i, j]) <= cap[i] * y[i] force?",
        options: ["All shipments from i must be 0", "Customer demand becomes 0", "Cost doubles"],
        correctIndex: 0,
      },
      {
        question: "Why is Facility Location an MILP instead of Pure ILP?",
        options: ["It has both binary y_i and continuous x_ij", "It uses sin(x)", "It has no constraints"],
        correctIndex: 0,
      },
      {
        question: "What tightens the LP relaxation of Facility Location?",
        options: ["Setting M=10^9", "Adding disaggregate cuts x_ij <= demand[j] * y_i", "Removing demand"],
        correctIndex: 1,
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
    Sigma_sym = 0.5 * (Sigma_arr + Sigma_arr.T)
    w = cp.Variable(n)
    risk = cp.quad_form(w, cp.psd_wrap(Sigma_sym))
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
        lines: "L4-L23",
        startLine: 4,
        endLine: 23,
        title: "JSON Coercion, PSD Wrap & Error Guard",
        desc: "Converts lists to NumPy arrays for dispatch_model, wraps Sigma cleanly with cp.psd_wrap, enforces optional max_weight, and guards SolverError/infeasibility.",
      },
    ],
    quiz: [
      {
        question: "Why is any KKT solution to Markowitz QP guaranteed to be global?",
        options: ["Covariance matrix Sigma is positive semidefinite (convex)", "It uses random restarts", "It is linear"],
        correctIndex: 0,
      },
      {
        question: "What does cp.sum(w) == 1 enforce?",
        options: ["100% of capital is invested", "No asset exceeds 1%", "Zero risk"],
        correctIndex: 0,
      },
      {
        question: "What does w >= 0 forbid?",
        options: ["Diversification", "Short-selling", "Positive returns"],
        correctIndex: 1,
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
      },
      {
        question: "What does verify_solution do if assembly capacity is exceeded?",
        options: ["Logs a warning", "Raises ValueError so invalid plans never ship", "Rounds down"],
        correctIndex: 1,
      },
      {
        question: "When is integrality checked?",
        options: ["Always", "Only when req.integer_only is True", "Never"],
        correctIndex: 1,
      },
    ],
  },
  {
    path: "solvers/sensitivity.py",
    folder: "SOLVERS",
    dotColor: "#c4b5fd",
    badge: "02 Duality",
    badgeColor: "#c4b5fd",
    whyExists: "Translates raw LP dual marginals into plain-English economic shadow prices.",
    calledBy: ["engine.py"],
    calls: [],
    readsWrites: "Reads raw_duals from LP output.",
    code: `def compute_shadow_prices(raw: dict) -> dict:
    duals = raw.get("raw_duals") or [0.0, 0.0]
    y_mach, y_asm = float(duals[0]), float(duals[1])
    if y_mach <= 1e-6 and y_asm <= 1e-6:
        rec = "Neither resource is binding (zero shadow prices)"
    elif abs(y_asm - y_mach) <= 1e-6:
        rec = "Equal marginal value on both resources"
    elif y_asm > y_mach:
        rec = "Expand Assembly first"
    else:
        rec = "Expand Machining first"
    return {
        "machining_usd_per_hr": round(y_mach, 4) + 0.0,
        "assembly_usd_per_hr": round(y_asm, 4) + 0.0,
        "recommendation": rec,
    }`,
    annotations: [
      {
        lines: "L1-L16",
        startLine: 1,
        endLine: 16,
        title: "Economic Interpretation of Duals",
        desc: "Maps dual variables y1, y2 to marginal dollar value per extra resource hour and handles ties or non-binding slacks cleanly.",
      },
    ],
    quiz: [
      {
        question: "If Machining has positive slack > 0, what must its shadow price equal?",
        options: ["0.0 (by Complementary Slackness)", "40.0", "100.0"],
        correctIndex: 0,
      },
      {
        question: "At (40, 20) with profits (40, 50), what are (y_mach, y_asm)?",
        options: ["(10, 20)", "(40, 50)", "(0, 0)"],
        correctIndex: 0,
      },
      {
        question: "Which resource should management expand first when y_asm > y_mach?",
        options: ["Machining", "Assembly", "Neither"],
        correctIndex: 1,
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
    calls: ["engine.py", "schemas.py", "solvers/validator.py"],
    readsWrites: "Asserts exact theoretical benchmarks and validator guardrails.",
    code: `import pytest
from schemas import ProductionRequest
from engine import execute_pipeline
from solvers.validator import verify_solution

def test_workshop_lp_optimum():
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
    assert res["x"] == {"valves": 3.0, "pumps": 4.0}
    assert res["shadow_prices"] is None

def test_validator_rejects_over_capacity():
    req = ProductionRequest(machining_hours=100, assembly_hours=80)
    with pytest.raises(ValueError):
        verify_solution({"valves": 60, "pumps": 0}, req)`,
    annotations: [
      {
        lines: "L6-L19",
        startLine: 6,
        endLine: 19,
        title: "LP Strong Duality & ILP Lattice Tests",
        desc: "Locks in x*=(40,20), Strong Duality (100*10 + 80*20 = 2600), and discrete Branch-and-Cut.",
      },
      {
        lines: "L21-L24",
        startLine: 21,
        endLine: 24,
        title: "Safety Validator Negative Test",
        desc: "Proves verify_solution rejects over-capacity plans with ValueError.",
      },
    ],
    quiz: [
      {
        question: "What does 100 * 10 + 80 * 20 = 2600 verify?",
        options: ["Strong Duality (Primal = Dual)", "Infeasibility", "Degeneracy"],
        correctIndex: 0,
      },
      {
        question: "Why use abs(val - expected) < 1e-6 instead of ==?",
        options: ["Floating-point solver precision", "Pytest requires it", "Integer rounding"],
        correctIndex: 0,
      },
      {
        question: "What happens if someone breaks a constraint sign in production_lp.py?",
        options: ["Nothing", "test_workshop_lp_optimum fails immediately in CI", "It auto-fixes"],
        correctIndex: 1,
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
    productionEngineering: "In Docker production, use multi-stage builds (`python:3.12-slim`), hash-pinned `requirements.lock` / `uv.lock`, and separate the lightweight API image (no heavy solvers if only queuing!) from CPU/RAM-tuned solver worker containers (Ch. 34 & Ch. 44).",
    saasPlaybook: "Start every commercial optimization SaaS with permissive-license engines (SciPy/HiGHS = MIT, OR-Tools = Apache 2.0, CVXPY = Apache 2.0) so you owe 0 USD per customer seat. Add Gurobi or CPLEX only when enterprise scale demands OEM licensing. Add `pyproject.toml` with `[tool.pytest.ini_options]\\npythonpath = [\".\"]` so `pytest` resolves local imports cleanly.",
    file: "requirements.txt",
    command: "python -m venv .venv && source .venv/bin/activate  # Windows: .venv\\Scripts\\Activate.ps1 && pip install -r requirements.txt",
    checkpoint: "Create models/__init__.py, solvers/__init__.py, tests/__init__.py, add pyproject.toml (pythonpath = ['.']), and run: python -c \"import scipy, pulp, cvxpy, fastapi, httpx; print('OK')\"",
    simulatedOutput: `$ python -m venv .venv && pip install -r requirements.txt
Successfully installed cvxpy-1.5.3 fastapi-0.115.0 httpx-0.27.2 numpy-2.1.2 pulp-2.9.0 pydantic-2.9.2 pytest-8.3.3 scipy-1.14.1 uvicorn-0.32.0
$ python -c "import scipy, pulp, cvxpy, fastapi, httpx; print('OK')"
OK`,
    lineGuides: [
      {
        lines: "L1-L3",
        startLine: 1,
        endLine: 3,
        title: "Web Server & Schema Validation",
        explanation: "FastAPI exposes typed REST endpoints, Uvicorn runs the ASGI web server, and Pydantic v2 rejects malformed inputs with HTTP 422 before touching solver memory.",
      },
      {
        lines: "L4-L7",
        startLine: 4,
        endLine: 7,
        title: "Mathematical & Solver Stack",
        explanation: "NumPy + SciPy 1.14 gives you HiGHS for LP/MILP, PuLP provides clean algebraic modeling, and CVXPY handles convex quadratic/conic optimization.",
      },
      {
        lines: "L8-L9",
        startLine: 8,
        endLine: 9,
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
    code: `fastapi==0.115.0
uvicorn==0.32.0
pydantic==2.9.2
numpy==2.1.2
scipy==1.14.1
pulp==2.9.0
cvxpy==1.5.3
pytest==8.3.3
httpx==0.27.2`,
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
    productionEngineering: "In multi-table enterprise SaaS (routing, scheduling, replenishment), add `@model_validator(mode='after')` cross-field checks (e.g. `sum(depot_caps) >= sum(demands)`, `max_horizon >= lead_time`) to surface actionable business errors in <1 ms instead of queuing doomed MILPs (Ch. 1 & Ch. 38).",
    saasPlaybook: "In your own SaaS (delivery routing, staff scheduling, inventory), put cross-field sanity validators here too—e.g. verifying sum(warehouse_capacities) >= sum(customer_demands) so you give users an instant actionable message before even spinning up a MILP container.",
    file: "schemas.py",
    command: "python -c \"from schemas import ProductionRequest; print(ProductionRequest())\"",
    checkpoint: "Verify ProductionRequest(machining_hours=-5) raises ValidationError.",
    simulatedOutput: `$ python -c "from schemas import ProductionRequest; print(ProductionRequest())"
machining_hours=100.0 assembly_hours=80.0 profit_valve=40.0 profit_pump=50.0 integer_only=False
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
        lines: "L4-L10",
        startLine: 4,
        endLine: 10,
        title: "Domain Bounds (gt=0, ge=0), Strict Fields & Mode Switch",
        explanation: "ConfigDict(extra='forbid', allow_inf_nan=False) blocks unknown JSON keys and NaN/Inf, while gt=0 / ge=0 enforce b > 0, c >= 0, and integer_only toggles LP vs. ILP.",
      },
      {
        lines: "L12-L15",
        startLine: 12,
        endLine: 15,
        title: "Unified Asynchronous Job Contract",
        explanation: "JobResponse gives the frontend one predictable shape across QUEUED, RUNNING, COMPLETED, and FAILED states.",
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
    productionEngineering: "Keep optimization kernels 100% pure functions (`inputs -> dict`) with zero FastAPI/SQL imports. Always set `time_limit`, construct sparse CSC matrices (`scipy.sparse`) when variables exceed ~5,000, and map `res.status` cleanly so timeouts or scaling issues surface clear user diagnostics (Ch. 3, Ch. 7–10, Ch. 35).",
    saasPlaybook: "Notice how this function takes plain floats (no global state, no HTTP, no DB!). Keep EVERY optimization model in your SaaS as a pure function (inputs -> math -> solution dict) so you can unit-test, benchmark, and reuse it in CLI scripts or batch workers.",
    file: "models/production_lp.py",
    command: "python -c \"from models.production_lp import solve_production_model; print(solve_production_model(100,80,40,50))\"",
    checkpoint: "Confirm x* = (40, 20), objective = 2600.0, and raw_duals = [10.0, 20.0].",
    simulatedOutput: `$ python -c "from models.production_lp import solve_production_model; print(solve_production_model(100,80,40,50))"
{'status': 'Optimal', 'x': {'valves': 40.0, 'pumps': 20.0}, 'objective': 2600.0, 'slack': {'machining': 0.0, 'assembly': 0.0}, 'raw_duals': [10.0, 20.0]}`,
    lineGuides: [
      {
        lines: "L7-L9",
        startLine: 7,
        endLine: 9,
        title: "Matrices c, A, b from First Principles",
        explanation: "Negates profit into c = [-c_valve, -c_pump] because SciPy minimizes, and packs the two machine rows into A and b.",
      },
      {
        lines: "L11-L16",
        startLine: 11,
        endLine: 16,
        title: "Solve Continuous LP & Guard Failures",
        explanation: "Calls HiGHS dual Simplex, checks res.success before reading arrays (preventing NoneType crashes on infeasibility), and flips dual marginals back to +profit.",
      },
      {
        lines: "L24-L31",
        startLine: 24,
        endLine: 31,
        title: "Business-Readable JSON Output",
        explanation: "Negates -res.fun back into +2600.0 USD profit and labels slacks and duals with domain names.",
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
    productionEngineering: "Remember shadow prices only hold inside a bounded RHS allowable range (before a basis change alters which constraints bind — Ch. 13). In enterprise dashboards, pair shadow prices with an explicit `/v1/scenarios/compare` sensitivity check for large (+20%) shifts (Ch. 12 & Ch. 13).",
    saasPlaybook: "Shadow prices and bottleneck rankings are the #1 reason B2B customers pay monthly SaaS subscriptions: a 2600 USD schedule is nice, but knowing '1 hour of Assembly adds +20 USD profit' turns your SaaS into a strategic CFO tool.",
    file: "solvers/sensitivity.py",
    command: "python -c \"from solvers.sensitivity import compute_shadow_prices; print(compute_shadow_prices({'raw_duals':[10,20]}))\"",
    checkpoint: "Verify machining = 10.0 USD/hr, assembly = 20.0 USD/hr, and Assembly recommended first.",
    simulatedOutput: `$ python -c "from solvers.sensitivity import compute_shadow_prices; print(compute_shadow_prices({'raw_duals':[10,20]}))"
{'machining_usd_per_hr': 10.0, 'assembly_usd_per_hr': 20.0, 'recommendation': 'Expand Assembly first'}`,
    lineGuides: [
      {
        lines: "L1-L3",
        startLine: 1,
        endLine: 3,
        title: "Safe Dual Unpacking",
        explanation: "Falls back to [0.0, 0.0] if raw_duals is None (for example during an ILP solve) so downstream code never crashes.",
      },
      {
        lines: "L4-L11",
        startLine: 4,
        endLine: 11,
        title: "Bottleneck Tie & Zero-Slack Logic",
        explanation: "Handles three distinct economic regimes cleanly: neither constraint binding (both ~0), equal marginal value, or strictly higher bottleneck ROI.",
      },
      {
        lines: "L12-L16",
        startLine: 12,
        endLine: 16,
        title: "Executive ROI Payload",
        explanation: "Formats rounded dollar-per-hour values and plain-English expansion guidance for the UI.",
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
    problemStatement: "When resource limits shift to `10.5` Machining hours and `11` Assembly hours with profits `(40, 30)`, continuous LP suggests `(3.167, 4.167)` units. Rounding up `(4, 4)` breaks constraints (`2*4 + 4 = 12 > 10.5`), while naive rounding down loses profit. We need exact Branch-and-Cut integer optimization.",
    plainEnglish: "With b_mach = 10.5 and b_asm = 11, continuous LP calmly tells a factory manager to ship 3.167 valves and 4.167 pumps—useless if pumps cannot be shipped in pieces! Naive rounding down to (3, 4) might work sometimes, or fail constraints/lose money on other problems. Pure Integer Linear Programming searches the whole-number grid systematically.",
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
    productionEngineering: "In large production MILPs (thousands of variables), `mip_rel_gap=0.01` (1% tolerance) + `time_limit=60` prevents Branch-and-Bound from burning 20 minutes proving the last 0.2% optimality tail, while returning the true relative gap `abs(ub - best)/abs(best)` to users (Ch. 15, Ch. 18–20).",
    saasPlaybook: "Always expose an integer_only (or discrete_batches) flag cleanly and compute the Integrality Gap (Z_LP* - Z_ILP*): customers love seeing exact whole-unit plans plus the exact dollar cost of batch-size rules.",
    file: "models/production_lp.py",
    command: "python -c \"from models.production_lp import solve_production_model; print(solve_production_model(10.5,11,40,30,True))\"",
    checkpoint: "Confirm discrete integer optimum without fractional units.",
    simulatedOutput: `$ python -c "from models.production_lp import solve_production_model; print(solve_production_model(10.5,11,40,30,True))"
{'status': 'Optimal', 'x': {'valves': 3.0, 'pumps': 4.0}, 'objective': 240.0, 'slack': {'machining': 0.5, 'assembly': 0.0}, 'raw_duals': None}`,
    lineGuides: [
      {
        lines: "L1-L6",
        startLine: 1,
        endLine: 6,
        title: "Keep Same Module Signature (LP + ILP Toggle)",
        explanation: "Never overwrite your LP file! Adding an `else:` branch inside solve_production_model lets the API toggle LP vs ILP with one boolean flag.",
      },
      {
        lines: "L17-L23",
        startLine: 17,
        endLine: 23,
        title: "Enforce Z_>=0 Lattice via integrality=[1, 1]",
        explanation: "Passing integrality=[1, 1], 30s time_limit, and 0.0% mip_rel_gap invokes HiGHS Branch-and-Cut; notice raw_duals stays None for integer models.",
      },
      {
        lines: "L25-L31",
        startLine: 25,
        endLine: 31,
        title: "Verify Integer Output & Slack",
        explanation: "At b=[10.5, 11], the LP optimum (3.167, 4.167) yields 251.67 USD, while exact integer Branch-and-Cut finds (3, 4) for 240.0 USD (0.5 hr Machining slack).",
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
    productionEngineering: "In production Python services, tuple keys like `('N', 'C1')` crash `FastAPI`'s JSON serializer (`TypeError: keys must be str, int...`). Converting arc keys to `f'{i}->{j}'` and configuring `gapRel=0.01, timeLimit=60` keeps REST APIs fast and JSON-safe (Ch. 16–18, Ch. 36, Ch. 40).",
    saasPlaybook: "This exact Fixed-Charge MILP pattern powers 70% of real supply-chain & SaaS products: warehouse site selection, cloud server provisioning, supplier onboarding, and factory shift activation.",
    file: "models/facility_milp.py",
    command: "python -c \"from models.facility_milp import solve_facility_location; print(solve_facility_location(['N','S'], ['C1','C2'], {'N':40,'S':30}, {'N':100,'S':100}, {'C1':40,'C2':30}, {('N','C1'):2,('N','C2'):4,('S','C1'):5,('S','C2'):1}))\"",
    checkpoint: "Confirm closed warehouses carry zero outbound flow and total cost is minimal.",
    simulatedOutput: `$ python -c "from models.facility_milp import solve_facility_location; ..."
{'status': 'Optimal', 'cost': 180.0, 'open': ['N', 'S'], 'shipments': {'N->C1': 40.0, 'S->C2': 30.0}}`,
    lineGuides: [
      {
        lines: "L4-L7",
        startLine: 4,
        endLine: 7,
        title: "Mixed Decision Variables (Binary + Continuous)",
        explanation: "Defines Binary y[i] for warehouse lease decisions alongside continuous non-negative x[i, j] for freight volumes.",
      },
      {
        lines: "L9-L14",
        startLine: 9,
        endLine: 14,
        title: "Fixed + Freight Objective & Customer Demand",
        explanation: "Supports tuple or 'i->j' freight cost keys, minimizes lease + freight cost, and guarantees every customer receives 100% of demand[j].",
      },
      {
        lines: "L15-L28",
        startLine: 15,
        endLine: 28,
        title: "Tight Capacity Cuts, Status Guard & JSON-Safe Plan",
        explanation: "Enforces cap[i]*y[i] plus disaggregate x[i,j] <= min(cap[i], demand[j])*y[i] cuts, solves with CBC, verifies LpStatusOptimal, and serializes string shipment keys.",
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
    productionEngineering: "In WealthTech or Energy SaaS, raw sample covariance matrices become ill-conditioned when assets > observations; pair `cp.psd_wrap` with **Ledoit-Wolf shrinkage** or small ridge regularization (`+ 1e-6 * I`) and always return structured errors if `target_return > max(mu)` makes the problem infeasible (Ch. 26 & Ch. 42).",
    saasPlaybook: "Any time a SaaS balances risk vs return, energy battery losses (I^2 R), or diminishing marketing returns (concave log/root curves), swap SciPy LP for CVXPY + cp.psd_wrap() to retain global optimality guarantees.",
    file: "models/portfolio_qp.py",
    command: "python -c \"import numpy as np; from models.portfolio_qp import solve_portfolio; print(solve_portfolio(np.array([0.07,0.14]), np.diag([0.02,0.08]), 0.11))\"",
    checkpoint: "Verify status='optimal', weights sum to 1.0, and expected return >= 0.11.",
    simulatedOutput: `$ python -c "import numpy as np; from models.portfolio_qp import solve_portfolio; ..."
{'status': 'optimal', 'weights': [0.4286, 0.5714], 'std_dev': 0.1726}`,
    lineGuides: [
      {
        lines: "L4-L10",
        startLine: 4,
        endLine: 10,
        title: "Coerce NumPy Inputs & PSD-Wrap Covariance Matrix",
        explanation: "Converts JSON lists safely to float64 arrays and uses 0.5*(Sigma + Sigma.T) + cp.psd_wrap so CVXPY's DCP check stays rock-solid.",
      },
      {
        lines: "L11-L15",
        startLine: 11,
        endLine: 15,
        title: "Solve Global Conic QP",
        explanation: "Minimizes variance subject to target return >= R_min, full budget allocation sum(w)==1, no short-selling w>=0, and diversification cap w <= max_weight.",
      },
      {
        lines: "L16-L23",
        startLine: 16,
        endLine: 23,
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
    productionEngineering: "Your independent validator should NEVER reuse helper functions from `models/` (avoiding correlated bugs!). Log validation failures as critical pager alerts (`Severity: Critical`), return job status `FAILED`, and store the offending artifact for post-mortem replay (Ch. 38).",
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
        lines: "L12-L16",
        startLine: 12,
        endLine: 16,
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
Stage 2 (Solve LP)   : HiGHS returns status='Optimal', x={valves:40.0, pumps:20.0}, objective=2600.0, raw_duals=[10.0, 20.0]
Stage 3 (Guard)      : raw['x'] is not None -> proceed (if None, early return with shadow_prices=None!)
Stage 4 (Verify)     : verify_solution({'valves':40.0, 'pumps':20.0}, req) passes cleanly within 1e-6
Stage 5 (Interpret)  : compute_shadow_prices -> {'machining_usd_per_hr':10.0, 'assembly_usd_per_hr':20.0, 'recommendation':'Expand Assembly first'}`,
    stepByStepWalkthrough: [
      { step: "1. Solve Pure Math Kernel", detail: "Call `solve_production_model(...)` extracting primal plan, slacks, and raw duals." },
      { step: "2. Exit Cleanly on Infeasibility", detail: "If `raw['x'] is None`, immediately return `{...raw, 'shadow_prices': None}` without calling `verify_solution`." },
      { step: "3. Verify & Interpret ROI", detail: "Run `verify_solution` airbag and enrich LP results with plain-English `shadow_prices` recommendations." },
      { step: "4. Unify Multi-Vertical Dispatch", detail: "Provide `dispatch_model(problem_type, payload)` routing `'production'`, `'facility'`, or `'portfolio'` cleanly." },
    ],
    productionEngineering: "Notice `engine.py` acts as the Application Service Layer (hexagonal architecture): HTTP handlers (`main.py`), Celery workers (`queue_worker.py`), and `pytest` (`test_optimization.py`) all call the exact same entry point while telemetry wraps `execute_pipeline` timing and status metrics (Ch. 41).",
    saasPlaybook: "Notice engine.py has zero knowledge of HTTP status codes, Redis queues, or SQL tables. That clean boundary lets you add new verticals (Warehouse Engine, Routing Engine) side-by-side without rewriting your API layer.",
    file: "engine.py",
    command: "python -c \"from engine import execute_pipeline; from schemas import ProductionRequest; print(execute_pipeline(ProductionRequest()))\"",
    checkpoint: "Inspect complete verified JSON result dict with x, objective, slack, and shadow_prices.",
    simulatedOutput: `$ python -c "from engine import execute_pipeline; from schemas import ProductionRequest; print(execute_pipeline(ProductionRequest()))"
{'status': 'Optimal', 'x': {'valves': 40.0, 'pumps': 20.0}, 'objective': 2600.0, 'slack': {'machining': 0.0, 'assembly': 0.0}, 'raw_duals': [10.0, 20.0], 'shadow_prices': {'machining_usd_per_hr': 10.0, 'assembly_usd_per_hr': 20.0, 'recommendation': 'Expand Assembly first'}}`,
    lineGuides: [
      {
        lines: "L1-L6",
        startLine: 1,
        endLine: 6,
        title: "Clean Modular Imports",
        explanation: "Imports schemas, production LP/ILP, facility MILP, portfolio QP, validator, and sensitivity analyzer.",
      },
      {
        lines: "L8-L18",
        startLine: 8,
        endLine: 18,
        title: "Solve & Infeasibility Early Exit",
        explanation: "Executes HiGHS and safely exits early with shadow_prices=None if the user's constraints are infeasible.",
      },
      {
        lines: "L19-L30",
        startLine: 19,
        endLine: 30,
        title: "Verify, Extract Duals & Dispatch Models",
        explanation: "Checks constraints within 1e-6, extracts duals for LP, and dispatches facility MILP or portfolio QP via dispatch_model().",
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
    productionEngineering: "Replace the local `JOBS` dict + `BackgroundTasks` with PostgreSQL + Redis + Celery/ARQ worker pods (`docker-compose` / Kubernetes), cap worker memory via OS `cgroups`, enforce `soft_time_limit`, and run `SELECT ... FOR UPDATE` on `organizations` to prevent concurrent-job quota races (Ch. 40, Ch. 44 Ex. 44.2).",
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
        lines: "L17-L20",
        startLine: 17,
        endLine: 20,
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
    productionEngineering: "In cloud production, verify hashed API keys or JWT claims against Postgres (`organizations.api_key_hash`), support Server-Sent Events (`/v1/jobs/{id}/events`) alongside polling, and enqueue scenario sweeps asynchronously whenever batch count exceeds ~5–10 MILP runs (Ch. 42 & Ch. 44 Ex. 44.4).",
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
        lines: "L1-L15",
        startLine: 1,
        endLine: 15,
        title: "FastAPI App & CORS Middleware",
        explanation: "Adds CORSMiddleware for localhost:3000 / 127.0.0.1:3000 browsers so a React/Next.js frontend can POST optimization jobs cleanly.",
      },
      {
        lines: "L21-L37",
        startLine: 21,
        endLine: 37,
        title: "Non-Blocking Tenant-Scoped & Idempotent 202 Submission",
        explanation: "Deduplicates (x_api_key, idempotency_key) under JOBS_LOCK, persists QUEUED state, queues worker execution, and returns 202 Accepted.",
      },
      {
        lines: "L39-L59",
        startLine: 39,
        endLine: 59,
        title: "Tenant Polling, 409 Duals Guard & Scenario Compare",
        explanation: "Strips internal org_id from GET /v1/jobs/{id}, enforces HTTP 409 on premature or ILP /duals requests, and computes exact LP vs ILP integrality gap on /v1/scenarios/compare.",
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
1. Test 1 (test_workshop_lp_optimum)   : Assert x=(40,20), obj=2600, duals=(10,20) within 1e-6
   -> Implicitly proves Strong Duality: 100*(10) + 80*(20) = 2600.00 == 40*(40) + 50*(20)!
2. Test 2 (test_workshop_ilp_lattice)  : b=(10.5, 11), c=(40, 30), integer_only=True
   -> Assert x=(3, 4), obj=240.0, shadow_prices=None (Branch-and-Cut matches hand enumeration!).
3. Test 3 (test_validator_rejects_over_capacity): Feed invalid x=(60, 0) where 2*60 = 120 > 100
   -> Assert verify_solution(...) raises ValueError!`,
    stepByStepWalkthrough: [
      { step: "1. Lock Hand-Solved LP + Strong Duality", detail: "Assert primal variables, objective value, and dual multipliers match our hand-derived Lesson 3 values within `1e-6`." },
      { step: "2. Assert Exact Discrete Integer Lattice", detail: "Verify `integer_only=True` hits `(3, 4)` at `(10.5, 11)` rather than invalid rounded `(4, 4)` or `(3, 5)`." },
      { step: "3. Test Negative Failure Boundaries", detail: "Confirm `verify_solution` raises `ValueError` on impossible capacities and add API tests using FastAPI `TestClient`." },
    ],
    productionEngineering: "Run `pytest` in GitHub Actions on every PR alongside FastAPI `TestClient` integration tests (`422` validation, `Idempotency-Key` deduplication, cross-tenant `404` isolation, and known infeasible datasets) before any deploy touches customers (Ch. 38, Ch. 44).",
    saasPlaybook: "Before shipping ANY SaaS release, run pytest in GitHub Actions with test cases for: (1) known hand-solved optimum, (2) known infeasible input, (3) integer vs LP integrality gap, and (4) scaling stress tests (large vs tiny coefficients).",
    file: "tests/test_optimization.py",
    command: "python -m pytest -v",
    checkpoint: "All 3 regression tests pass (LP Strong Duality, ILP Lattice, Validator Rejection).",
    simulatedOutput: `$ python -m pytest -v
============================= test session starts =============================
collected 3 items

tests/test_optimization.py::test_workshop_lp_optimum PASSED              [ 33%]
tests/test_optimization.py::test_workshop_ilp_lattice PASSED             [ 66%]
tests/test_optimization.py::test_validator_rejects_over_capacity PASSED  [100%]

============================== 3 passed in 0.19s ==============================`,
    lineGuides: [
      {
        lines: "L1-L4",
        startLine: 1,
        endLine: 4,
        title: "Test Pipeline Imports",
        explanation: "Exercises Pydantic schemas, HiGHS LP/ILP solver, and independent constraint validator end-to-end.",
      },
      {
        lines: "L6-L19",
        startLine: 6,
        endLine: 19,
        title: "Assert LP Strong Duality & ILP Lattice",
        explanation: "Verifies x*=(40,20), Z*=2600, duals=(10,20) within 1e-6, plus discrete Branch-and-Cut optimum (3, 4).",
      },
      {
        lines: "L21-L24",
        startLine: 21,
        endLine: 24,
        title: "Assert Validator Catches Bad Solutions",
        explanation: "Confirms verify_solution raises ValueError on an infeasible 60-valve plan so unsafe plans never ship.",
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

/**
 * Exact 2-variable LP & Integer solver for the workshop problem:
 * max c1*x1 + c2*x2  s.t.  2*x1 + x2 <= b1,  x1 + 2*x2 <= b2,  x1, x2 >= 0
 * Used by the FastAPI Try-it Console & Live Lab Simulator for 100% accurate OR math.
 */
export function solveWorkshopExact(params: {
  machining_hours: number;
  assembly_hours: number;
  profit_valve: number;
  profit_pump: number;
  integer_only?: boolean;
}) {
  const b1 = Math.max(1e-6, params.machining_hours);
  const b2 = Math.max(1e-6, params.assembly_hours);
  const c1 = Math.max(0, params.profit_valve);
  const c2 = Math.max(0, params.profit_pump);
  const eps = 1e-9;

  // Candidate vertices of 2x1 + x2 <= b1, x1 + 2x2 <= b2, x >= 0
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

  let lpBest = { x1: 0, x2: 0, z: -Infinity };
  for (const p of candidates) {
    const z = c1 * p.x1 + c2 * p.x2;
    if (z > lpBest.z) lpBest = { x1: Math.max(0, p.x1), x2: Math.max(0, p.x2), z };
  }

  // Exact dual shadow prices by minimizing dual objective b^T y over dual LP vertices:
  // min b1*y1 + b2*y2  s.t.  2y1 + y2 >= c1,  y1 + 2y2 >= c2,  y1, y2 >= 0
  const s1 = Math.max(0, b1 - (2 * lpBest.x1 + lpBest.x2));
  const s2 = Math.max(0, b2 - (lpBest.x1 + 2 * lpBest.x2));
  const dualCandidates = [
    { y1: c1 / 2, y2: 0 },
    { y1: 0, y2: c2 / 2 },
    { y1: c2, y2: 0 },
    { y1: 0, y2: c1 },
    { y1: (2 * c1 - c2) / 3, y2: (2 * c2 - c1) / 3 },
  ].filter(
    (d) =>
      d.y1 >= -eps &&
      d.y2 >= -eps &&
      2 * d.y1 + d.y2 >= c1 - eps &&
      d.y1 + 2 * d.y2 >= c2 - eps
  );
  let y1 = 0;
  let y2 = 0;
  let dualBestObj = Infinity;
  for (const d of dualCandidates) {
    const obj = b1 * Math.max(0, d.y1) + b2 * Math.max(0, d.y2);
    if (obj < dualBestObj) {
      dualBestObj = obj;
      y1 = Math.max(0, d.y1);
      y2 = Math.max(0, d.y2);
    }
  }

  if (!params.integer_only) {
    return {
      status: "Optimal",
      x: { valves: Number(lpBest.x1.toFixed(4)), pumps: Number(lpBest.x2.toFixed(4)) },
      objective: Number(lpBest.z.toFixed(2)),
      slack: { machining: Number(s1.toFixed(4)), assembly: Number(s2.toFixed(4)) },
      shadow_prices: {
        machining_usd_per_hr: Number(y1.toFixed(4)),
        assembly_usd_per_hr: Number(y2.toFixed(4)),
      },
      lp_bound: Number(lpBest.z.toFixed(2)),
    };
  }

  // Exact integer lattice search for 2-variable ILP
  let intBest = { x1: 0, x2: 0, z: -Infinity };
  const maxX1 = Math.floor(Math.min(b1 / 2, b2) + eps);
  for (let x1 = 0; x1 <= maxX1; x1++) {
    const maxX2 = Math.floor(Math.min(b1 - 2 * x1, (b2 - x1) / 2) + eps);
    if (maxX2 >= 0) {
      const z = c1 * x1 + c2 * maxX2;
      if (z > intBest.z) intBest = { x1, x2: maxX2, z };
    }
  }

  const is1 = b1 - (2 * intBest.x1 + intBest.x2);
  const is2 = b2 - (intBest.x1 + 2 * intBest.x2);
  return {
    status: "Optimal (Integer)",
    x: { valves: intBest.x1, pumps: intBest.x2 },
    objective: Number(intBest.z.toFixed(2)),
    slack: { machining: Number(is1.toFixed(4)), assembly: Number(is2.toFixed(4)) },
    shadow_prices: null,
    lp_bound: Number(lpBest.z.toFixed(2)),
    integrality_gap: Number((lpBest.z - intBest.z).toFixed(2)),
  };
}

