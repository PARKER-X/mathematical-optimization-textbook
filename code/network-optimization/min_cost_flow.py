import pulp

nodes = {"S": 10, "A": 0, "B": 0, "T": -10}
arcs = {("S", "A"): (2, 6), ("S", "B"): (4, 8), ("A", "B"): (1, 3), ("A", "T"): (5, 4), ("B", "T"): (3, 7)}

m = pulp.LpProblem("Min_Cost_Flow", pulp.LpMinimize)
x = {e: pulp.LpVariable(f"x_{e[0]}_{e[1]}", lowBound=0, upBound=cap) for e, (_, cap) in arcs.items()}
m += pulp.lpSum(cost * x[e] for e, (cost, _) in arcs.items())

for i, b_i in nodes.items():
    out_flow = pulp.lpSum(x[i, j] for (u, j) in arcs if u == i)
    in_flow = pulp.lpSum(x[k, i] for (k, v) in arcs if v == i)
    m += out_flow - in_flow == b_i, f"Node_{i}"

m.solve(pulp.PULP_CBC_CMD(msg=False))
if m.status != pulp.LpStatusOptimal:
    raise RuntimeError(f"Flow solve failed: {pulp.LpStatus[m.status]}")
print("Min Cost:", pulp.value(m.objective), "Flows:", {e: var.varValue for e, var in x.items()})
