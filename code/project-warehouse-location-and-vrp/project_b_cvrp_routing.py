import pulp

nodes = [0, 1, 2, 3, 4]  # 0 = Depot, 1..4 = Customers
customers = [1, 2, 3, 4]
vehicles = [0, 1]
Q = 6
q = {1: 2, 2: 3, 3: 3, 4: 4}
dist = [
    [0, 3, 5, 6, 4],
    [3, 0, 2, 6, 4],
    [5, 2, 0, 4, 6],
    [6, 6, 4, 0, 8],
    [4, 4, 6, 8, 0],
]

m = pulp.LpProblem("CVRP_MTZ", pulp.LpMinimize)
arcs = [(i, j, k) for k in vehicles for i in nodes for j in nodes if i != j]
x = pulp.LpVariable.dicts("arc", arcs, cat="Binary")
u = pulp.LpVariable.dicts("load", [(i, k) for k in vehicles for i in customers], lowBound=0, upBound=Q)

m += pulp.lpSum(100.0 * x[0, j, k] for k in vehicles for j in customers) + pulp.lpSum(dist[i][j] * x[i, j, k] for (i, j, k) in arcs)  # $100 fixed truck dispatch + distance

for j in customers:
    m += pulp.lpSum(x[i, j, k] for k in vehicles for i in nodes if i != j) == 1
for k in vehicles:
    m += pulp.lpSum(x[0, j, k] for j in customers) <= 1
    for h in nodes:
        m += (
            pulp.lpSum(x[i, h, k] for i in nodes if i != h)
            == pulp.lpSum(x[h, j, k] for j in nodes if j != h)
        )
    for i in customers:
        m += u[i, k] >= q[i]
        for j in customers:
            if i != j:
                m += u[j, k] >= u[i, k] + q[j] - Q * (1 - x[i, j, k])

m.solve(pulp.PULP_CBC_CMD(msg=False, timeLimit=30))
if m.status != pulp.LpStatusOptimal:
    raise RuntimeError(f"CVRP failed: {pulp.LpStatus[m.status]}")
total_miles = sum(dist[i][j] * (x[i, j, k].varValue or 0) for (i, j, k) in arcs)
print("Total Dispatch + Distance Cost:", pulp.value(m.objective), "| Optimal Miles:", total_miles)
for k in vehicles:
    route = [(i, j) for i in nodes for j in nodes if i != j and (x[i, j, k].varValue or 0) > 0.5]
    print(f"  Truck {k}: {route}")
