import math
import pulp


def _default_solver():
    if hasattr(pulp, "HiGHS"):
        highs = pulp.HiGHS(msg=False)
        if highs.available():
            return highs
    return pulp.PULP_CBC_CMD(msg=False)


def _check_variable_bounds(model: pulp.LpProblem) -> None:
    for v in model.variables():
        lb, ub = v.lowBound, v.upBound
        if lb is not None and ub is not None and lb > ub + 1e-9:
            raise ValueError(f"Infeasible bounds on {v.name}: [{lb}, {ub}]")
        if v.cat in (pulp.LpInteger, pulp.LpBinary):
            lo = math.ceil(lb - 1e-9) if lb is not None else None
            hi = math.floor(ub + 1e-9) if ub is not None else None
            if lo is not None and hi is not None and lo > hi:
                raise ValueError(f"Empty integer interval on {v.name}: [{lb}, {ub}]")


def _build_bound_constraints(model: pulp.LpProblem):
    """Clone variables unconstrained so finite lowBound/upBound can be filtered like constraints."""
    var_map = {
        v.name: pulp.LpVariable(v.name, lowBound=None, upBound=None, cat=v.cat)
        for v in model.variables()
    }
    items = {}
    for cname, con in model.constraints.items():
        expr = pulp.LpAffineExpression(
            [(var_map[v.name], coeff) for v, coeff in con.items()],
            constant=con.constant,
        )
        items[cname] = pulp.LpConstraint(expr, sense=con.sense, name=cname, rhs=0)
    for v in model.variables():
        lb, ub = v.lowBound, v.upBound
        if v.cat == pulp.LpBinary:
            lb = 0 if lb is None else max(0, lb)
            ub = 1 if ub is None else min(1, ub)
        if lb is not None:
            items[f"bound:{v.name}>={lb}"] = var_map[v.name] >= lb
        if ub is not None:
            items[f"bound:{v.name}<={ub}"] = var_map[v.name] <= ub
    return items


def _is_feasible(items: dict[str, pulp.LpConstraint], keep_names: set[str], solver) -> bool:
    if not keep_names:
        return True
    sub = pulp.LpProblem("IIS_Check", pulp.LpMinimize)
    sub += pulp.LpAffineExpression(constant=0)  # Pure feasibility check
    for name in keep_names:
        sub += items[name]
    return sub.solve(solver) == pulp.LpStatusOptimal


def deletion_filter_iis(model: pulp.LpProblem, solver=None) -> list[str]:
    """Isolate a minimal infeasible subset of constraints and variable bounds using any PuLP solver."""
    _check_variable_bounds(model)
    solver = solver or _default_solver()
    items = _build_bound_constraints(model)

    candidate = list(items.keys())
    if _is_feasible(items, set(candidate), solver):
        return []  # Full model is already feasible

    for name in list(candidate):
        trial = [c for c in candidate if c != name]
        if not _is_feasible(items, set(trial), solver):
            candidate = trial  # Still infeasible without name -> drop name
    return candidate


# Demo: Cap_Y, Sum_Bound, and x >= 0 / y >= 0 bounds are non-essential; only Cap_X and Min_X conflict
m = pulp.LpProblem("Infeasible_Demo", pulp.LpMinimize)
x = pulp.LpVariable("x", lowBound=0)
y = pulp.LpVariable("y", lowBound=0)
m += x <= 4, "Cap_X"
m += y <= 10, "Cap_Y"
m += x >= 6, "Min_X"
m += x + y <= 20, "Sum_Bound"

print("Minimal IIS:", deletion_filter_iis(m))
