import pulp

stock = {"north": 60, "south": 50}
need = {"Ada": 40, "Bo": 30, "Cy": 30}
cost = {("north", "Ada"): 4, ("north", "Bo"): 6, ("north", "Cy"): 9,
        ("south", "Ada"): 5, ("south", "Bo"): 3, ("south", "Cy"): 8}

model = pulp.LpProblem("deliveries", pulp.LpMinimize)
ship = pulp.LpVariable.dicts("ship", cost, lowBound=0)
model += pulp.lpSum(cost[d, s] * ship[d, s] for d, s in cost)
for d in stock:
    model += pulp.lpSum(ship[d, s] for s in need) <= stock[d], f"out_{d}"
for s in need:
    model += pulp.lpSum(ship[d, s] for d in stock) >= need[s], f"in_{s}"

model.solve(pulp.PULP_CBC_CMD(msg=False))
assert model.status == pulp.LpStatusOptimal, pulp.LpStatus[model.status]
print("cost", model.objective.value())
print({route: x.value() for route, x in ship.items() if x.value() > 1e-6})
print({name: row.pi for name, row in model.constraints.items()})
