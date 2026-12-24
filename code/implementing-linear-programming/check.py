import pulp

STOCK = {"north": 60, "south": 50}
NEED = {"Ada": 40, "Bo": 30, "Cy": 30}
COST = {("north", "Ada"): 4, ("north", "Bo"): 6, ("north", "Cy"): 9,
        ("south", "Ada"): 5, ("south", "Bo"): 3, ("south", "Cy"): 8}


def plan(stock, need, cost):
    """The cheapest deliveries as {(depot, shop): amount}, or an error."""
    for d, s in cost:
        if d not in stock or s not in need:
            raise ValueError(f"unknown route {d} to {s}")
    if sum(stock.values()) < sum(need.values()):
        missing = sum(need.values()) - sum(stock.values())
        raise ValueError(f"{missing} units are missing in the depots")
    model = pulp.LpProblem("deliveries", pulp.LpMinimize)
    ship = pulp.LpVariable.dicts("ship", cost, lowBound=0)
    model += pulp.lpSum(cost[r] * ship[r] for r in cost)
    for d in stock:
        model += pulp.lpSum(ship[r] for r in cost if r[0] == d) <= stock[d]
    for s in need:
        model += pulp.lpSum(ship[r] for r in cost if r[1] == s) >= need[s]
    model.solve(pulp.PULP_CBC_CMD(msg=False))
    if model.status != pulp.LpStatusOptimal:
        raise ValueError(f"no plan: {pulp.LpStatus[model.status]}")
    return {r: x.value() for r, x in ship.items() if x.value() > 1e-6}


def problems(ship, stock, need):
    """Checks a plan with plain Python. It knows nothing of the model."""
    for d in stock:
        out = sum(x for r, x in ship.items() if r[0] == d)
        if out > stock[d] + 1e-6:
            yield f"{d} sends {out}, but has {stock[d]}"
    for s in need:
        got = sum(x for r, x in ship.items() if r[1] == s)
        if got < need[s] - 1e-6:
            yield f"{s} gets {got}, but needs {need[s]}"


good = plan(STOCK, NEED, COST)
print("cost", sum(COST[r] * x for r, x in good.items()),
      "problems", list(problems(good, STOCK, NEED)))

closed = {r: c for r, c in COST.items() if r != ("south", "Bo")}
print("without south to Bo:", plan(STOCK, NEED, closed))

for stock, need in ((STOCK, NEED | {"Cy": 45}), ({"north": 110}, NEED)):
    try:
        print(plan(stock, need, COST))
    except ValueError as error:
        print("error:", error)
