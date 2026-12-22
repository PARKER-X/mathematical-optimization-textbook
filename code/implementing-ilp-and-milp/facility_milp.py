import pulp

warehouses = ["North", "South"]
customers = ["C1", "C2", "C3"]
fixed = {"North": 500, "South": 400}
cap = {"North": 100, "South": 80}
demand = {"C1": 40, "C2": 50, "C3": 30}
cost = {
    ("North", "C1"): 4, ("North", "C2"): 6, ("North", "C3"): 9,
    ("South", "C1"): 7, ("South", "C2"): 5, ("South", "C3"): 3,
}

m = pulp.LpProblem("Facility", pulp.LpMinimize)
y = pulp.LpVariable.dicts("open", warehouses, cat="Binary")
x = pulp.LpVariable.dicts("ship", [(i, j) for i in warehouses for j in customers], lowBound=0)

m += pulp.lpSum(fixed[i] * y[i] for i in warehouses) + pulp.lpSum(cost[i, j] * x[i, j] for i in warehouses for j in customers)
for j in customers:
    m += pulp.lpSum(x[i, j] for i in warehouses) == demand[j]
for i in warehouses:
    m += pulp.lpSum(x[i, j] for j in customers) <= cap[i] * y[i]
    for j in customers:
        m += x[i, j] <= demand[j] * y[i]  # Disaggregate tightening cut

m.solve(pulp.PULP_CBC_CMD(msg=False, gapRel=0.01, timeLimit=30))
if m.status != pulp.LpStatusOptimal:
    raise RuntimeError(f"Optimization failed: {pulp.LpStatus[m.status]}")
print("Total Cost:", pulp.value(m.objective))
