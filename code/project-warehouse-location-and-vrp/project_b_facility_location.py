import pulp

warehouses = ["North", "South", "Central"]
customers = ["C1", "C2", "C3", "C4"]
fixed_cost = {"North": 50000, "South": 42000, "Central": 48000}
cap = {"North": 1200, "South": 1000, "Central": 1100}
demand = {"C1": 400, "C2": 550, "C3": 350, "C4": 450}
ship_cost = {
    ("North", "C1"): 4, ("North", "C2"): 6, ("North", "C3"): 9, ("North", "C4"): 7,
    ("South", "C1"): 8, ("South", "C2"): 5, ("South", "C3"): 3, ("South", "C4"): 6,
    ("Central", "C1"): 5, ("Central", "C2"): 4, ("Central", "C3"): 5, ("Central", "C4"): 4,
}


def solve_facility_location():
    m = pulp.LpProblem("Facility_Location_Strong", pulp.LpMinimize)
    y = pulp.LpVariable.dicts("open", warehouses, cat="Binary")
    x = pulp.LpVariable.dicts("ship", [(i, j) for i in warehouses for j in customers], lowBound=0)

    m += (
        pulp.lpSum(fixed_cost[i] * y[i] for i in warehouses)
        + pulp.lpSum(ship_cost[i, j] * x[i, j] for i in warehouses for j in customers)
    )

    for j in customers:
        m += pulp.lpSum(x[i, j] for i in warehouses) == demand[j], f"Demand_{j}"

    for i in warehouses:
        m += pulp.lpSum(x[i, j] for j in customers) <= cap[i] * y[i], f"Cap_{i}"
        for j in customers:
            m += x[i, j] <= demand[j] * y[i], f"TightCut_{i}_{j}"

    m.solve(pulp.PULP_CBC_CMD(msg=False, timeLimit=30, gapRel=0.01))
    if m.status != pulp.LpStatusOptimal:
        return {"status": pulp.LpStatus[m.status]}

    print("Optimal Network Cost:", pulp.value(m.objective))
    for i in warehouses:
        if y[i].varValue > 0.5:
            print(f"  OPEN {i}:", {j: x[i, j].varValue for j in customers if x[i, j].varValue > 0})
    return {"status": pulp.LpStatus[m.status], "cost": pulp.value(m.objective)}


solve_facility_location()
