import pulp

T = [1, 2, 3, 4]
demand = {1: 120, 2: 180, 3: 150, 4: 200}
I0 = 160
safety_stock = 30
lead_time = 1
fixed_order_cost = 250
unit_cost = 12
holding_cost = 1.5
moq = 80
max_order = 400


def solve_inventory_plan():
    m = pulp.LpProblem("Inventory_Replenishment", pulp.LpMinimize)
    q = pulp.LpVariable.dicts("order_qty", T, lowBound=0)
    z = pulp.LpVariable.dicts("place_order", T, cat="Binary")
    inv = pulp.LpVariable.dicts("inventory", T, lowBound=safety_stock)

    m += pulp.lpSum(
        fixed_order_cost * z[t] + unit_cost * q[t] + holding_cost * inv[t]
        for t in T
    )

    for t in T:
        prev_inv = I0 if t == 1 else inv[t - 1]
        arriving = q[t - lead_time] if t - lead_time >= 1 else 0
        m += inv[t] == prev_inv + arriving - demand[t], f"Balance_{t}"
        m += q[t] >= moq * z[t], f"MOQ_{t}"
        m += q[t] <= max_order * z[t], f"MaxOrd_{t}"

    m.solve(pulp.PULP_CBC_CMD(msg=False, timeLimit=30, gapRel=0.01))
    if m.status != pulp.LpStatusOptimal:
        return {"status": pulp.LpStatus[m.status]}

    print("Status:", pulp.LpStatus[m.status], "| Total Cost:", pulp.value(m.objective))
    for t in T:
        print(f"  Week {t}: order={q[t].varValue:.0f}, end_inv={inv[t].varValue:.0f}")
    return {"status": pulp.LpStatus[m.status], "cost": pulp.value(m.objective)}


solve_inventory_plan()
