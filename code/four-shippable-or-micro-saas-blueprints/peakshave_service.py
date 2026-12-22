from typing import Annotated, List
import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from scipy.optimize import linprog

class PeakShaveRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    load_kw: List[Annotated[float, Field(ge=0)]] = Field(min_length=1, max_length=2880)
    tou_price_usd_kwh: List[Annotated[float, Field(ge=0)]] = Field(min_length=1, max_length=2880)
    dt_hours: float = Field(default=1.0, gt=0, le=24)
    demand_charge_usd_kw: float = Field(default=15.0, ge=0)
    battery_kwh: float = Field(gt=0)
    max_power_kw: float = Field(gt=0)
    eta_charge: float = Field(default=0.95, gt=0, le=1.0)
    eta_discharge: float = Field(default=0.95, gt=0, le=1.0)
    soc_init_kwh: float = Field(default=0.0, ge=0)
    soc_end_kwh: float = Field(default=0.0, ge=0)

def solve_peakshave(req: PeakShaveRequest) -> dict:
    T = len(req.load_kw)
    if len(req.tou_price_usd_kwh) != T:
        raise ValueError("load_kw and tou_price_usd_kwh must have equal length")
    if req.soc_init_kwh > req.battery_kwh or req.soc_end_kwh > req.battery_kwh:
        raise ValueError("Initial/end SoC cannot exceed battery_kwh")

    # Variables: [g_0..g_{T-1}, c_0..c_{T-1}, d_0..d_{T-1}, E_1..E_T, P_peak]
    n_vars = 4 * T + 1
    c_vec = np.zeros(n_vars)
    c_vec[:T] = np.array(req.tou_price_usd_kwh) * req.dt_hours
    c_vec[-1] = req.demand_charge_usd_kw

    A_eq = np.zeros((2 * T, n_vars))
    b_eq = np.zeros(2 * T)
    for t in range(T):
        # Load balance: g_t - c_t + d_t = L_t
        A_eq[t, t] = 1.0
        A_eq[t, T + t] = -1.0
        A_eq[t, 2 * T + t] = 1.0
        b_eq[t] = req.load_kw[t]
        # SoC transition: E_{t+1} - E_t - eta_c*dt*c_t + (dt/eta_d)*d_t = 0
        row = T + t
        A_eq[row, 3 * T + t] = 1.0
        if t > 0:
            A_eq[row, 3 * T + t - 1] = -1.0
        else:
            b_eq[row] = req.soc_init_kwh
        A_eq[row, T + t] = -req.eta_charge * req.dt_hours
        A_eq[row, 2 * T + t] = req.dt_hours / req.eta_discharge

    # Demand ratchet: g_t - P_peak <= 0
    A_ub = np.zeros((T, n_vars))
    b_ub = np.zeros(T)
    for t in range(T):
        A_ub[t, t] = 1.0
        A_ub[t, -1] = -1.0

    bounds = (
        [(0.0, None)] * T
        + [(0.0, req.max_power_kw)] * T
        + [(0.0, req.max_power_kw)] * T
        + [(0.0, req.battery_kwh)] * (T - 1)
        + [(req.soc_end_kwh, req.battery_kwh)]
        + [(0.0, None)]
    )

    res = linprog(c_vec, A_ub=A_ub, b_ub=b_ub, A_eq=A_eq, b_eq=b_eq, bounds=bounds, method="highs")
    if not res.success or res.x is None:
        raise ValueError(f"PeakShave LP failed: {res.message}")

    baseline = float(sum(l * p * req.dt_hours for l, p in zip(req.load_kw, req.tou_price_usd_kwh))) + max(req.load_kw) * req.demand_charge_usd_kw
    return {
        "baseline_cost_usd": round(baseline, 2),
        "optimized_cost_usd": round(float(res.fun), 2),
        "savings_usd": round(baseline - float(res.fun), 2),
        "peak_grid_kw": round(float(res.x[-1]), 2),
        "grid_kw": [round(float(v), 2) for v in res.x[:T]],
    }

app = FastAPI(title="PeakShave Micro-SaaS")

@app.post("/v1/peakshave/optimize")
def api_peakshave(req: PeakShaveRequest):
    try:
        return solve_peakshave(req)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
