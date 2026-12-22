import pulp

T = [1, 2, 3, 4]
load = {1: 4, 2: 8, 3: 12, 4: 4}
price = {1: 40, 2: 60, 3: 120, 4: 50}
E_max, P_rate, pi_peak = 4.0, 4.0, 100.0

m = pulp.LpProblem("Battery_Peak_Shave", pulp.LpMinimize)
g = pulp.LpVariable.dicts("grid", T, lowBound=0)
c = pulp.LpVariable.dicts("chg", T, lowBound=0, upBound=P_rate)
d = pulp.LpVariable.dicts("dis", T, lowBound=0, upBound=P_rate)
E = pulp.LpVariable.dicts("soc", T, lowBound=0, upBound=E_max)
P_max = pulp.LpVariable("P_max", lowBound=0)

m += pulp.lpSum(price[t] * g[t] for t in T) + pi_peak * P_max
for t in T:
    m += g[t] + d[t] - c[t] == load[t], f"Load_{t}"
    m += g[t] <= P_max, f"Peak_{t}"
    m += E[t] == (0 if t == 1 else E[t - 1]) + c[t] - d[t], f"SoC_{t}"

m.solve(pulp.PULP_CBC_CMD(msg=False))
if m.status != pulp.LpStatusOptimal:
    raise RuntimeError(f"Dispatch failed: {pulp.LpStatus[m.status]}")
print("Total Bill (USD):", pulp.value(m.objective), "Peak MW:", P_max.varValue)
