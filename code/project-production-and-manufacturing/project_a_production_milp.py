import pulp

products = ["Valves", "Pumps", "Manifolds"]
machines = ["CNC", "HeatTreat", "Assembly"]

margin = {"Valves": 40, "Pumps": 50, "Manifolds": 75}
fixed_setup = {"Valves": 200, "Pumps": 150, "Manifolds": 450}
d_min = {"Valves": 10, "Pumps": 10, "Manifolds": 5}
d_max = {"Valves": 45, "Pumps": 40, "Manifolds": 25}
cap = {"CNC": 120, "HeatTreat": 90, "Assembly": 100}

usage = {
    ("CNC", "Valves"): 2.0, ("CNC", "Pumps"): 1.0, ("CNC", "Manifolds"): 3.0,
    ("HeatTreat", "Valves"): 1.0, ("HeatTreat", "Pumps"): 1.5, ("HeatTreat", "Manifolds"): 2.0,
    ("Assembly", "Valves"): 1.0, ("Assembly", "Pumps"): 2.0, ("Assembly", "Manifolds"): 2.5,
}
setup_hrs = {
    ("CNC", "Valves"): 4.0, ("CNC", "Pumps"): 3.0, ("CNC", "Manifolds"): 6.0,
    ("HeatTreat", "Valves"): 1.0, ("HeatTreat", "Pumps"): 1.0, ("HeatTreat", "Manifolds"): 2.0,
    ("Assembly", "Valves"): 1.0, ("Assembly", "Pumps"): 1.0, ("Assembly", "Manifolds"): 2.0,
}


def solve_production_mix():
    m = pulp.LpProblem("Production_Mix_MILP", pulp.LpMaximize)
    x = pulp.LpVariable.dicts("qty", products, lowBound=0, cat="Integer")
    y = pulp.LpVariable.dicts("active", products, cat="Binary")

    m += pulp.lpSum(margin[p] * x[p] - fixed_setup[p] * y[p] for p in products)

    for mc in machines:
        m += (
            pulp.lpSum(usage[mc, p] * x[p] + setup_hrs[mc, p] * y[p] for p in products) <= cap[mc],
            f"Cap_{mc}",
        )

    for p in products:
        m += x[p] >= d_min[p] * y[p], f"Min_{p}"
        m += x[p] <= d_max[p] * y[p], f"Max_{p}"

    m.solve(pulp.PULP_CBC_CMD(msg=False, timeLimit=30, gapRel=0.01))
    if m.status != pulp.LpStatusOptimal:
        return {"status": pulp.LpStatus[m.status]}

    print("Status:", pulp.LpStatus[m.status], "| Net Profit:", pulp.value(m.objective))
    for p in products:
        print(f"  {p}: active={int(round(y[p].varValue))}, qty={int(round(x[p].varValue))}")
    return {"status": pulp.LpStatus[m.status], "profit": pulp.value(m.objective)}


solve_production_mix()
