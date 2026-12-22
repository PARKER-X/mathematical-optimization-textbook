import pulp

values = [60, 100, 120]
weights = [10, 20, 30]
cap = 50

m = pulp.LpProblem("Knapsack", pulp.LpMaximize)
z = [pulp.LpVariable(f"z_{i}", cat="Binary") for i in range(3)]
m += pulp.lpSum(values[i] * z[i] for i in range(3))
m += pulp.lpSum(weights[i] * z[i] for i in range(3)) <= cap
m.solve(pulp.PULP_CBC_CMD(msg=False))
print("Selected:", [pulp.value(v) for v in z], "Value:", pulp.value(m.objective))
