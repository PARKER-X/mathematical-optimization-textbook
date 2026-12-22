import pulp

m = pulp.LpProblem("Workshop_LP", pulp.LpMaximize)
x1 = pulp.LpVariable("Valves", lowBound=0)
x2 = pulp.LpVariable("Pumps", lowBound=0)

m += 40 * x1 + 50 * x2, "Total_Profit"
m += 2 * x1 + x2 <= 100, "Machining"
m += x1 + 2 * x2 <= 80, "Assembly"

status = m.solve(pulp.PULP_CBC_CMD(msg=False))
print("Status:", pulp.LpStatus[m.status])
if status != pulp.LpStatusOptimal:
    raise RuntimeError(f"Optimization failed: {pulp.LpStatus[m.status]}")

print("Valves:", x1.varValue, "Pumps:", x2.varValue)
for name, c in m.constraints.items():
    print(f"{name}: shadow_price={c.pi}, slack={c.slack}")
