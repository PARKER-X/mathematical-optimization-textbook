"""A day in a bakery: products, profits, and limits as rows of a table."""
import pulp

PROFIT = {"bread": 3, "cakes": 8, "pies": 5}
LIMITS = {
    "oven minutes": ({"bread": 2, "cakes": 4, "pies": 3}, "<=", 240),
    "kilos of flour": ({"bread": 1, "cakes": 2, "pies": 1}, "<=", 150),
    "staff minutes": ({"bread": 1, "cakes": 3, "pies": 2}, "<=", 200),
    "places on the shelf": ({"bread": 1, "cakes": 1, "pies": 1}, "<=", 120),
    "order for bread": ({"bread": 1}, ">=", 50),
    "order for cakes": ({"cakes": 1}, ">=", 40),
    "demand for pies": ({"pies": 1}, "<=", 30),
}


def solve(limits, profit=PROFIT, soft=False, box=None):
    """Returns (status, amounts, broken). Soft limits may break."""
    model = pulp.LpProblem("day", pulp.LpMaximize)
    x = {p: pulp.LpVariable(p, 0, box) for p in profit}
    gives = {}
    for i, (name, (row, sense, rhs)) in enumerate(limits.items()):
        load = pulp.lpSum(a * x[p] for p, a in row.items())
        if soft:
            gives[name] = pulp.LpVariable(f"give{i}", 0)
            load += -gives[name] if sense == "<=" else gives[name]
        model += load <= rhs if sense == "<=" else load >= rhs
    model += (-pulp.lpSum(gives.values()) if soft
              else pulp.lpSum(c * x[p] for p, c in profit.items()))
    model.solve(pulp.PULP_CBC_CMD(msg=False))
    status = pulp.LpStatus[model.status]
    if status != "Optimal":
        return status, None, None
    broken = {n: v.value() for n, v in gives.items() if v.value() > 1e-6}
    return status, {p: v.value() for p, v in x.items()}, broken
