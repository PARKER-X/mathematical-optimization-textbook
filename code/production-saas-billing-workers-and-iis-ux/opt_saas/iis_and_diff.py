# Not run: needs schemas.py and engine.py from an earlier version of the opt_saas project.
import numpy as np
from scipy.optimize import linprog
from schemas import ProductionRequest
from engine import execute_pipeline

def build_iis_action_cards(req: ProductionRequest, min_valves: float = 0.0, min_pumps: float = 0.0) -> dict:
    c = np.array([0.0, 0.0, 1.0, 1.0], dtype=float)
    A_ub = np.array([[2.0, 1.0, -1.0, 0.0], [1.0, 2.0, 0.0, -1.0]], dtype=float)
    b_ub = np.array([req.machining_hours, req.assembly_hours], dtype=float)
    bounds = [(min_valves, None), (min_pumps, None), (0.0, None), (0.0, None)]
    res = linprog(c, A_ub=A_ub, b_ub=b_ub, bounds=bounds, method="highs")

    conflicts = []
    if res.success and res.x is not None:
        u_mach, u_asm = float(max(0.0, res.x[2])), float(max(0.0, res.x[3]))
        if u_mach > 1e-6:
            conflicts.append({
                "constraint": "machining_hours",
                "shortfall": round(u_mach, 2),
                "unit": "hours",
                "remediation": f"Add {u_mach:.2f} hr Machining capacity or reduce min valve/pump contracts.",
            })
        if u_asm > 1e-6:
            conflicts.append({
                "constraint": "assembly_hours",
                "shortfall": round(u_asm, 2),
                "unit": "hours",
                "remediation": f"Add {u_asm:.2f} hr Assembly capacity or reduce min valve/pump contracts.",
            })
    return {"infeasible": True, "conflicts": conflicts}

def diff_scenarios(base_req: ProductionRequest, override_patch: dict) -> dict:
    base_res = execute_pipeline(base_req)
    scen_req = ProductionRequest.model_validate({**base_req.model_dump(), **override_patch})
    scen_res = execute_pipeline(scen_req)

    if base_res.get("x") is None or scen_res.get("x") is None:
        return {
            "infeasible": True,
            "base_status": base_res.get("status"),
            "scenario_status": scen_res.get("status"),
            "diagnosis": scen_res.get("diagnosis") or base_res.get("diagnosis"),
            "delta_objective": None,
            "delta_x": None,
            "bottleneck_shift": None,
            "allowable_rhs": None,
        }

    base_bind = {k for k, v in base_res["slack"].items() if abs(v) <= 1e-6}
    scen_bind = {k for k, v in scen_res["slack"].items() if abs(v) <= 1e-6}
    return {
        "infeasible": False,
        "delta_objective": round(scen_res["objective"] - base_res["objective"], 2),
        "delta_x": {k: round(scen_res["x"][k] - base_res["x"][k], 4) for k in base_res["x"]},
        "bottleneck_shift": {
            "added": sorted(scen_bind - base_bind),
            "released": sorted(base_bind - scen_bind),
        },
        "allowable_rhs": scen_res["shadow_prices"]["allowable_rhs"] if scen_res["shadow_prices"] else None,
    }
