import pulp

fixed_cost = [400, 350, 450]
capacity = [60, 50, 70]
demand = [25, 30, 20, 25]
ship_cost = [
    [4, 6, 8, 5],  # Facility 0 -> Customers 0..3
    [7, 3, 5, 6],  # Facility 1 -> Customers 0..3
    [5, 4, 3, 4],  # Facility 2 -> Customers 0..3
]
F, C = range(len(fixed_cost)), range(len(demand))

prob = pulp.LpProblem("Capacitated_Facility_Location", pulp.LpMinimize)
y = [pulp.LpVariable(f"open_{i}", cat="Binary") for i in F]
x = {(i, j): pulp.LpVariable(f"ship_{i}_{j}", lowBound=0) for i in F for j in C}

prob += pulp.lpSum(fixed_cost[i] * y[i] for i in F) + pulp.lpSum(
    ship_cost[i][j] * x[i, j] for i in F for j in C
)

for j in C:
    prob += pulp.lpSum(x[i, j] for i in F) == demand[j], f"Demand_{j}"

for i in F:
    prob += pulp.lpSum(x[i, j] for j in C) <= capacity[i] * y[i], f"Cap_{i}"
    for j in C:
        # Disaggregated valid inequalities tighten the LP relaxation
        prob += x[i, j] <= min(capacity[i], demand[j]) * y[i], f"Link_{i}_{j}"

prob.solve(pulp.PULP_CBC_CMD(msg=False))
print("Status:", pulp.LpStatus[prob.status], "| Total Cost:", pulp.value(prob.objective))
print("Open facilities:", [int(pulp.value(y[i])) for i in F])
for i in F:
    flows = {j: pulp.value(x[i, j]) for j in C if pulp.value(x[i, j]) > 1e-6}
    if flows:
        print(f"  Facility {i} flows:", flows)
