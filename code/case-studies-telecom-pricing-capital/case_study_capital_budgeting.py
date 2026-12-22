import pulp

cost = {"P1": 40, "P2": 35, "P3": 30, "P4": 50, "P5": 25}
npv = {"P1": 75, "P2": 65, "P3": 60, "P4": 95, "P5": 45}
m = pulp.LpProblem("Capex_ILP", pulp.LpMaximize)
z = pulp.LpVariable.dicts("select", cost, cat="Binary")

m += pulp.lpSum(npv[p] * z[p] for p in npv)
m += pulp.lpSum(cost[p] * z[p] for p in cost) <= 100, "Budget"
m += z["P3"] <= z["P1"], "Prereq_P3_requires_P1"
m += z["P2"] + z["P4"] <= 1, "MutuallyExclusive_P2_P4"

m.solve(pulp.PULP_CBC_CMD(msg=False))
if m.status != pulp.LpStatusOptimal:
    raise RuntimeError(f"Capital budgeting failed: {pulp.LpStatus[m.status]}")
print("Max NPV ($k):", pulp.value(m.objective), "Selected:", [p for p in z if (z[p].varValue or 0) > 0.5])
