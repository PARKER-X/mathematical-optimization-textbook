import math
from typing import List
import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from scipy.optimize import Bounds, LinearConstraint, linprog, milp

class CutItem(BaseModel):
    model_config = ConfigDict(extra="forbid")
    sku: str
    length: float = Field(gt=0)
    demand: int = Field(gt=0, le=100_000)

class CutOptRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    stock_length: float = Field(gt=0, le=100_000)
    kerf_width: float = Field(default=0.0, ge=0.0)
    items: List[CutItem] = Field(min_length=1, max_length=200)

def _solve_knapsack_pricing(duals: np.ndarray, lengths: np.ndarray, stock_len: float) -> tuple[float, np.ndarray]:
    m = len(lengths)
    res = milp(
        c=-duals,
        integrality=np.ones(m, dtype=int),
        bounds=Bounds(0, np.floor(stock_len / lengths + 1e-9)),
        constraints=LinearConstraint(lengths.reshape(1, -1), -np.inf, stock_len),
    )
    if not res.success or res.x is None:
        return 0.0, np.zeros(m, dtype=int)
    pattern = np.round(res.x).astype(int)
    return float(duals @ pattern), pattern

def _all_full_patterns(lengths: np.ndarray, stock_len: float, limit: int = 20_000) -> list[np.ndarray] | None:
    """Every pattern with no room for another piece, or None if there are too many to list."""
    full, checked = [], 0
    stack = [((), stock_len)]
    while stack:
        counts, room = stack.pop()
        if len(counts) < len(lengths):
            most = int((room + 1e-9) // lengths[len(counts)])
            stack += [((*counts, k), room - k * lengths[len(counts)]) for k in range(most + 1)]
        elif room < lengths.min() - 1e-9:
            full.append(np.array(counts))
        checked += 1
        if checked > limit:
            return None
    return full

def solve_cutopt(req: CutOptRequest) -> dict:
    kerf = req.kerf_width
    eff_L = req.stock_length + kerf
    lengths = np.array([it.length + kerf for it in req.items], dtype=float)
    demands = np.array([it.demand for it in req.items], dtype=float)
    if np.any(lengths > eff_L + 1e-9):
        raise ValueError("One or more part lengths exceed stock_length")

    m = len(lengths)
    # Seed identity-like single-item patterns
    patterns = [np.eye(1, m, i, dtype=int).ravel() * int((eff_L + 1e-9) // lengths[i]) for i in range(m)]

    for _ in range(100):
        A = np.column_stack(patterns).astype(float)
        c = np.ones(len(patterns), dtype=float)
        lp = linprog(c, A_ub=-A, b_ub=-demands, bounds=(0, None), method="highs")
        duals = np.maximum(0.0, -lp.ineqlin.marginals)
        val, new_pat = _solve_knapsack_pricing(duals, lengths, eff_L)
        if val <= 1.0 + 1e-6 or any(np.array_equal(new_pat, p) for p in patterns):
            break
        patterns.append(new_pat)

    # Column generation keeps the patterns the LP needs. Whole bars can need others, so use
    # every pattern when they can be listed. Otherwise the plan may be above the lower bound.
    lower_bound = math.ceil(lp.fun - 1e-6)
    patterns = _all_full_patterns(lengths, eff_L) or patterns
    A = np.column_stack(patterns).astype(float)
    res = milp(
        c=np.ones(len(patterns)),
        integrality=np.ones(len(patterns), dtype=int),
        bounds=Bounds(0, np.inf),
        constraints=LinearConstraint(A, demands, np.inf),
        options={"time_limit": 15.0, "mip_rel_gap": 0.0},
    )
    if res.x is None:
        raise RuntimeError(f"CutOpt MILP failed: {res.message}")

    counts = np.round(res.x).astype(int)
    plan = []
    total_bars = int(counts.sum())
    used_material = float(sum(it.length * it.demand for it in req.items))
    for cnt, pat in zip(counts, patterns):
        if cnt > 0:
            cuts = {req.items[i].sku: int(pat[i]) for i in range(m) if pat[i] > 0}
            kerf_loss = max(0, int(pat.sum()) - 1) * req.kerf_width
            waste = round(req.stock_length - sum(req.items[i].length * pat[i] for i in range(m)) - kerf_loss, 3)
            plan.append({"bars": int(cnt), "cuts": cuts, "trim_waste": max(0.0, waste)})
    total_stock = total_bars * req.stock_length
    return {
        "total_bars": total_bars,
        "lower_bound": lower_bound,
        "scrap_pct": round(100.0 * (total_stock - used_material) / total_stock, 2),
        "patterns": plan,
    }

app = FastAPI(title="CutOpt Micro-SaaS")

@app.post("/v1/cutopt/solve")
def api_cutopt(req: CutOptRequest):
    try:
        return solve_cutopt(req)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
