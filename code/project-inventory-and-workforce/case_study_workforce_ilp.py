import pulp

shifts = {"Morning": 160, "Midday": 170, "Afternoon": 180}
req = {"B1": 2, "B2": 5, "B3": 4, "B4": 2}
cover = {
    ("B1", "Morning"): 1, ("B1", "Midday"): 0, ("B1", "Afternoon"): 0,
    ("B2", "Morning"): 1, ("B2", "Midday"): 1, ("B2", "Afternoon"): 0,
    ("B3", "Morning"): 0, ("B3", "Midday"): 1, ("B3", "Afternoon"): 1,
    ("B4", "Morning"): 0, ("B4", "Midday"): 0, ("B4", "Afternoon"): 1,
}

m = pulp.LpProblem("Workforce_Shifts", pulp.LpMinimize)
x = pulp.LpVariable.dicts("staff", shifts, lowBound=0, cat="Integer")
m += pulp.lpSum(shifts[s] * x[s] for s in shifts)
for t, need in req.items():
    m += pulp.lpSum(cover[t, s] * x[s] for s in shifts) >= need, f"Cover_{t}"

m.solve(pulp.PULP_CBC_CMD(msg=False, timeLimit=30))
if m.status != pulp.LpStatusOptimal:
    raise RuntimeError(f"Shift scheduling failed: {pulp.LpStatus[m.status]}")
print("Min Payroll:", pulp.value(m.objective), "Headcount:", {s: int(round(x[s].varValue)) for s in shifts})
