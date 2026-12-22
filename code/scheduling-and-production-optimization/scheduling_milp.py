import pulp

p = {1: 3, 2: 4, 3: 2}
r = {1: 0, 2: 1, 3: 3}
d = {1: 4, 2: 7, 3: 6}
M = sum(p.values()) + max(r.values())

m = pulp.LpProblem("Single_Machine_Tardiness", pulp.LpMinimize)
s = {j: pulp.LpVariable(f"s_{j}", lowBound=r[j]) for j in p}
T = {j: pulp.LpVariable(f"T_{j}", lowBound=0) for j in p}
z = {(j, k): pulp.LpVariable(f"z_{j}_{k}", cat="Binary") for j in p for k in p if j < k}

m += pulp.lpSum(T[j] for j in p)
for j in p:
    m += T[j] >= (s[j] + p[j]) - d[j], f"Tard_{j}"
for (j, k), zjk in z.items():
    m += s[k] >= s[j] + p[j] - M * (1 - zjk), f"Bef_{j}_{k}"
    m += s[j] >= s[k] + p[k] - M * zjk, f"Aft_{j}_{k}"

m.solve(pulp.PULP_CBC_CMD(msg=False))
if m.status != pulp.LpStatusOptimal:
    raise RuntimeError(f"Schedule failed: {pulp.LpStatus[m.status]}")
print("Min Tardiness:", pulp.value(m.objective), "Starts:", {j: s[j].varValue for j in p})
