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

export interface LessonStep {
  id: number;
  title: string;
  badge: string;
  badgeColor: string;
  goal: string;
  file: string;
  command: string;
  checkpoint: string;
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
    calls: ["schemas.py", "queue_worker.py"],
    readsWrites: "Reads job status & duals from job store; writes new queued jobs.",
    code: `from fastapi import FastAPI, BackgroundTasks, HTTPException
import uuid
from schemas import ProductionRequest, JobResponse
from queue_worker import JOBS, JOBS_LOCK, run_optimization_job

app = FastAPI(title="OptSaaS Production Engine", version="1.0.0")

@app.post("/v1/jobs", response_model=JobResponse, status_code=202)
def submit_job(req: ProductionRequest, bg: BackgroundTasks):
    job_id = str(uuid.uuid4())
    with JOBS_LOCK:
        JOBS[job_id] = {"job_id": job_id, "status": "QUEUED", "result": None}
        snapshot = dict(JOBS[job_id])
    bg.add_task(run_optimization_job, job_id, req)
    return snapshot

@app.get("/v1/jobs/{job_id}", response_model=JobResponse)
def get_job(job_id: str):
    with JOBS_LOCK:
        if job_id not in JOBS:
            raise HTTPException(status_code=404, detail="Job not found")
        return dict(JOBS[job_id])`,
    annotations: [
      {
        lines: "L1-L6",
        startLine: 1,
        endLine: 6,
        title: "FastAPI App & Imports",
        desc: "Imports Pydantic request schemas and the background worker so HTTP handlers never block on solver CPU.",
      },
      {
        lines: "L8-L15",
        startLine: 8,
        endLine: 15,
        title: "202 Accepted Job Submission",
        desc: "Generates a UUID, stores thread-safe QUEUED state under lock, and dispatches the solver task asynchronously.",
      },
      {
        lines: "L17-L22",
        startLine: 17,
        endLine: 22,
        title: "Status & Solution Polling",
        desc: "Returns 404 for unknown IDs or a snapshot of the completed primal plan, shadow prices, and slack.",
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
    calledBy: ["main.py", "engine.py"],
    calls: ["pydantic"],
    readsWrites: "Pure immutable data contracts.",
    code: `from pydantic import BaseModel, Field
from typing import Optional, Dict, Any

class ProductionRequest(BaseModel):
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
        lines: "L4-L9",
        startLine: 4,
        endLine: 9,
        title: "Domain Bounds (gt=0, ge=0)",
        desc: "Prevents division-by-zero or nonsensical negative capacities from ever reaching the LP/MILP solver.",
      },
      {
        lines: "L11-L14",
        startLine: 11,
        endLine: 14,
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
    calledBy: ["queue_worker.py", "tests/test_optimization.py"],
    calls: ["models/production_lp.py", "solvers/validator.py", "solvers/sensitivity.py"],
    readsWrites: "Produces verified primal solution, objective, slack, and shadow prices.",
    code: `from schemas import ProductionRequest
from models.production_lp import solve_production_model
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
    # 2. Independently verify every constraint
    verify_solution(raw["x"], req)
    # 3. Extract economic shadow prices (for LP)
    duals = compute_shadow_prices(raw) if not req.integer_only else None
    return {**raw, "shadow_prices": duals}`,
    annotations: [
      {
        lines: "L7-L14",
        startLine: 7,
        endLine: 14,
        title: "Model Construction & Solve",
        desc: "Delegates matrix building and HiGHS execution to models/production_lp.py.",
      },
      {
        lines: "L15-L18",
        startLine: 15,
        endLine: 18,
        title: "Independent Verification & Duals",
        desc: "Double-checks constraints in Python and extracts dual shadow prices only when continuous (LP).",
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
    calls: ["engine.py"],
    readsWrites: "Updates JOBS state store with results or error messages.",
    code: `import threading
from typing import Dict, Any
from schemas import ProductionRequest
from engine import execute_pipeline

JOBS: Dict[str, Dict[str, Any]] = {}
JOBS_LOCK = threading.Lock()

def run_optimization_job(job_id: str, req: ProductionRequest) -> None:
    with JOBS_LOCK:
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
        lines: "L9-L20",
        startLine: 9,
        endLine: 20,
        title: "Safe Lifecycle Wrapper",
        desc: "Transitions status under lock and captures exceptions so worker crashes never leave jobs stuck in RUNNING.",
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
        res = linprog(c, A_ub=A, b_ub=b, bounds=[(0, None), (0, None)], method="highs")
        if not res.success or res.x is None:
            return {"status": res.message, "x": None, "objective": None, "slack": None, "raw_duals": None}
        duals = (-res.ineqlin.marginals).tolist()
        slack = res.slack.tolist()
    else:
        constraints = LinearConstraint(A, -np.inf, b)
        res = milp(c=c, integrality=[1, 1], bounds=Bounds(0, np.inf), constraints=constraints)
        if not res.success or res.x is None:
            return {"status": res.message, "x": None, "objective": None, "slack": None, "raw_duals": None}
        duals = None
        slack = (b - A @ res.x).tolist()

    return {
        "status": "Optimal",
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
        title: "Continuous LP via HiGHS",
        desc: "Solves the LP, guards against non-optimal outcomes, and extracts dual shadow prices from res.ineqlin.marginals.",
      },
      {
        lines: "L17-L22",
        startLine: 17,
        endLine: 22,
        title: "Pure Integer ILP via Branch & Cut",
        desc: "Passes integrality=[1, 1] to scipy.optimize.milp (powered by HiGHS Branch-and-Cut).",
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

    m += (
        pulp.lpSum(fixed_cost[i] * y[i] for i in warehouses)
        + pulp.lpSum(ship_cost[i, j] * x[i, j] for i in warehouses for j in customers)
    )
    for j in customers:
        m += pulp.lpSum(x[i, j] for i in warehouses) == demand[j]
    for i in warehouses:
        m += pulp.lpSum(x[i, j] for j in customers) <= cap[i] * y[i]
        for j in customers:
            m += x[i, j] <= min(cap[i], demand[j]) * y[i]

    m.solve(pulp.PULP_CBC_CMD(msg=False))
    return {
        "status": pulp.LpStatus[m.status],
        "cost": pulp.value(m.objective),
        "open": [i for i in warehouses if (pulp.value(y[i]) or 0) > 0.5],
        "shipments": {(i, j): pulp.value(x[i, j]) for i in warehouses for j in customers if (pulp.value(x[i, j]) or 0) > 1e-6},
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

def solve_portfolio(mu: np.ndarray, Sigma: np.ndarray, target_return: float) -> dict:
    n = len(mu)
    Sigma_sym = 0.5 * (Sigma + Sigma.T)
    w = cp.Variable(n)
    risk = cp.quad_form(w, cp.psd_wrap(Sigma_sym))
    prob = cp.Problem(
        cp.Minimize(risk),
        [mu @ w >= target_return, cp.sum(w) == 1, w >= 0],
    )
    prob.solve()
    if prob.status not in (cp.OPTIMAL, cp.OPTIMAL_INACCURATE) or w.value is None:
        return {"status": prob.status, "weights": None, "std_dev": None}
    return {
        "status": prob.status,
        "weights": np.round(w.value, 4).tolist(),
        "std_dev": float(np.sqrt(max(0.0, float(prob.value)))),
    }`,
    annotations: [
      {
        lines: "L6-L14",
        startLine: 6,
        endLine: 14,
        title: "Convex Quadratic Objective & Status Guard",
        desc: "cp.psd_wrap(Sigma_sym) guarantees DCP convexity and explicit status checking prevents NoneType errors if target_return is infeasible.",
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
    calledBy: ["engine.py"],
    calls: ["schemas.py"],
    readsWrites: "Raises ValueError if any constraint is violated.",
    code: `from schemas import ProductionRequest

def verify_solution(x: dict, req: ProductionRequest, tol: float = 1e-6) -> None:
    v, p = x["valves"], x["pumps"]
    if v < -tol or p < -tol:
        raise ValueError("Negative production quantity detected")
    if 2 * v + p > req.machining_hours + tol:
        raise ValueError("Machining capacity violated")
    if v + 2 * p > req.assembly_hours + tol:
        raise ValueError("Assembly capacity violated")
    if req.integer_only:
        if abs(v - round(v)) > tol or abs(p - round(p)) > tol:
            raise ValueError("Integrality violated")`,
    annotations: [
      {
        lines: "L3-L13",
        startLine: 3,
        endLine: 13,
        title: "Tolerance-Aware Constraint Verification",
        desc: "Checks non-negativity, both resource inequalities, and integrality independently of the solver.",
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
        "machining_usd_per_hr": round(y_mach, 4),
        "assembly_usd_per_hr": round(y_asm, 4),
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
    calls: ["engine.py", "schemas.py"],
    readsWrites: "Asserts exact theoretical benchmarks.",
    code: `from schemas import ProductionRequest
from engine import execute_pipeline

def test_workshop_lp_optimum():
    req = ProductionRequest(machining_hours=100, assembly_hours=80, profit_valve=40, profit_pump=50)
    res = execute_pipeline(req)
    assert abs(res["x"]["valves"] - 40.0) < 1e-6
    assert abs(res["x"]["pumps"] - 20.0) < 1e-6
    assert abs(res["objective"] - 2600.0) < 1e-6
    assert abs(res["shadow_prices"]["machining_usd_per_hr"] - 10.0) < 1e-6
    assert abs(res["shadow_prices"]["assembly_usd_per_hr"] - 20.0) < 1e-6`,
    annotations: [
      {
        lines: "L4-L11",
        startLine: 4,
        endLine: 11,
        title: "Primal & Dual Regression Check",
        desc: "Verifies x* = (40, 20), Z* = 2600, and Strong Duality (100*10 + 80*20 = 2600).",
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
    goal: "Create a Python 3.11+ virtual environment with pinned SciPy (HiGHS), PuLP, CVXPY, FastAPI, and pytest.",
    file: "requirements.txt",
    command: "python -m venv .venv && pip install -r requirements.txt",
    checkpoint: "python -c \"import scipy, pulp, cvxpy, fastapi; print('OK')\"",
    code: `fastapi==0.115.0
uvicorn==0.32.0
pydantic==2.9.2
numpy==2.1.2
scipy==1.14.1
pulp==2.9.0
cvxpy==1.5.3
pytest==8.3.3`,
  },
  {
    id: 2,
    title: "schemas.py — Input Contracts & Bounds",
    badge: "01 Foundations",
    badgeColor: "#5eead4",
    goal: "Define strict Pydantic schemas enforcing positive capacities and non-negative profits.",
    file: "schemas.py",
    command: "python -c \"from schemas import ProductionRequest; print(ProductionRequest())\"",
    checkpoint: "Verify ProductionRequest(machining_hours=-5) raises ValidationError.",
    code: OPT_SAAS_FILES[1].code,
  },
  {
    id: 3,
    title: "models/production_lp.py — LP & HiGHS",
    badge: "02 Linear Prog",
    badgeColor: "#c4b5fd",
    goal: "Formulate the 2-resource workshop LP in matrix form and solve with HiGHS.",
    file: "models/production_lp.py",
    command: "python -c \"from models.production_lp import solve_production_model; print(solve_production_model(100,80,40,50))\"",
    checkpoint: "Confirm x* = (40, 20) and objective = 2600.0.",
    code: OPT_SAAS_FILES[4].code,
  },
  {
    id: 4,
    title: "solvers/sensitivity.py — Shadow Prices",
    badge: "02 Duality",
    badgeColor: "#c4b5fd",
    goal: "Extract dual variables and verify Strong Duality (b^T y* = c^T x*).",
    file: "solvers/sensitivity.py",
    command: "python -c \"from solvers.sensitivity import compute_shadow_prices; print(compute_shadow_prices({'raw_duals':[10,20]}))\"",
    checkpoint: "Verify machining = 10.0 USD/hr, assembly = 20.0 USD/hr.",
    code: OPT_SAAS_FILES[8].code,
  },
  {
    id: 5,
    title: "models/production_lp.py — ILP Mode",
    badge: "03 Integer",
    badgeColor: "#fcd34d",
    goal: "Switch integrality=[1, 1] to invoke HiGHS Branch-and-Cut for discrete production.",
    file: "models/production_lp.py",
    command: "python -c \"from models.production_lp import solve_production_model; print(solve_production_model(10.5,11,40,30,True))\"",
    checkpoint: "Confirm discrete lattice solution without fractional units.",
    code: `from scipy.optimize import milp, LinearConstraint, Bounds
import numpy as np

# Enforce x1, x2 in Z_>=0
res = milp(
    c=np.array([-40.0, -30.0]),
    integrality=[1, 1],
    bounds=Bounds(0, np.inf),
    constraints=LinearConstraint(np.array([[2.0, 1.0], [1.0, 2.0]]), -np.inf, np.array([10.5, 11.0])),
)
print("Integer optimum:", res.x, "Z*:", -res.fun)`,
  },
  {
    id: 6,
    title: "models/facility_milp.py — Warehouse MILP",
    badge: "03 MILP",
    badgeColor: "#86efac",
    goal: "Combine binary opening decisions y_i with continuous shipping flows x_ij.",
    file: "models/facility_milp.py",
    command: "python -c \"from models.facility_milp import solve_facility_location; print(solve_facility_location(['N','S'], ['C1','C2'], {'N':40,'S':30}, {'N':100,'S':100}, {'C1':40,'C2':30}, {('N','C1'):2,('N','C2'):4,('S','C1'):5,('S','C2'):1}))\"",
    checkpoint: "Confirm closed warehouses carry zero outbound flow.",
    code: OPT_SAAS_FILES[5].code,
  },
  {
    id: 7,
    title: "models/portfolio_qp.py — Convex QP",
    badge: "04 Convex NLP",
    badgeColor: "#93c5fd",
    goal: "Minimize portfolio variance w^T Sigma w using CVXPY Disciplined Convex Programming.",
    file: "models/portfolio_qp.py",
    command: "python -c \"import numpy as np; from models.portfolio_qp import solve_portfolio; print(solve_portfolio(np.array([0.07,0.14]), np.diag([0.02,0.08]), 0.11))\"",
    checkpoint: "Verify weights sum to 1.0 and return >= target.",
    code: OPT_SAAS_FILES[6].code,
  },
  {
    id: 8,
    title: "solvers/validator.py — Independent Check",
    badge: "06 Verify",
    badgeColor: "#f9a8d4",
    goal: "Independently check every primal and integrality constraint within 1e-6.",
    file: "solvers/validator.py",
    command: "python -c \"from solvers.validator import verify_solution; print('Validator ready')\"",
    checkpoint: "Confirm ValueError triggers if a constraint is violated.",
    code: OPT_SAAS_FILES[7].code,
  },
  {
    id: 9,
    title: "engine.py — 5-Stage Pipeline",
    badge: "08 Engine",
    badgeColor: "#86efac",
    goal: "Wire validation -> model solve -> constraint verification -> dual extraction.",
    file: "engine.py",
    command: "python -c \"from engine import execute_pipeline; from schemas import ProductionRequest; print(execute_pipeline(ProductionRequest()))\"",
    checkpoint: "Inspect complete structured JSON result dict.",
    code: OPT_SAAS_FILES[2].code,
  },
  {
    id: 10,
    title: "queue_worker.py — Async Job Isolation",
    badge: "08 Worker",
    badgeColor: "#fcd34d",
    goal: "Wrap solver execution in QUEUED -> RUNNING -> COMPLETED/FAILED transitions.",
    file: "queue_worker.py",
    command: "python -c \"import queue_worker; print('Worker loaded')\"",
    checkpoint: "Confirm exceptions set FAILED status cleanly.",
    code: OPT_SAAS_FILES[3].code,
  },
  {
    id: 11,
    title: "main.py — FastAPI Endpoints",
    badge: "08 FastAPI",
    badgeColor: "#fdba74",
    goal: "Expose POST /v1/jobs (202 Accepted) and GET /v1/jobs/{job_id} (200 OK).",
    file: "main.py",
    command: "uvicorn main:app --reload --port 8000",
    checkpoint: "Open http://localhost:8000/docs and test POST /v1/jobs.",
    code: OPT_SAAS_FILES[0].code,
  },
  {
    id: 12,
    title: "tests/test_optimization.py — Regression Suite",
    badge: "06 Pytest",
    badgeColor: "#86efac",
    goal: "Lock in mathematical correctness with automated primal + Strong Duality tests.",
    file: "tests/test_optimization.py",
    command: "pytest -v",
    checkpoint: "All assertions pass (x*=(40,20), Z*=2600, duals=(10,20)).",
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
  const b1 = Math.max(0.1, params.machining_hours);
  const b2 = Math.max(0.1, params.assembly_hours);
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
    { y1: c1, y2: 0 },
    { y1: 0, y2: c2 },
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

