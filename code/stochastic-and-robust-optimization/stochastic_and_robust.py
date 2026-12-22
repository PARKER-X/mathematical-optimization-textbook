import pulp

# 1. Two-Stage Stochastic Newsvendor
demands = {"Low": (0.5, 100), "High": (0.5, 200)}
m = pulp.LpProblem("Two_Stage_Newsvendor", pulp.LpMaximize)
x = pulp.LpVariable("bake_x", lowBound=0, upBound=250)
y = {w: pulp.LpVariable(f"sold_{w}", lowBound=0) for w in demands}
m += -2.0 * x + pulp.lpSum(prob * 5.0 * y[w] for w, (prob, _) in demands.items())
for w, (_, D_w) in demands.items():
    m += y[w] <= x
    m += y[w] <= D_w
m.solve(pulp.PULP_CBC_CMD(msg=False))
print("Newsvendor x*:", x.varValue, "| Expected Profit:", pulp.value(m.objective))

# 2. Bertsimas-Sim Budgeted Robust LP (Gamma = 1 of 2 uncertain coefficients)
rm = pulp.LpProblem("Budgeted_Robust_LP", pulp.LpMaximize)
r_x = [pulp.LpVariable(f"x_{j}", lowBound=0) for j in range(2)]
z_rob = pulp.LpVariable("z_rob", lowBound=0)
p_rob = [pulp.LpVariable(f"p_{j}", lowBound=0) for j in range(2)]
a_bar, a_hat, Gamma = [4.0, 3.0], [1.0, 1.0], 1.0
rm += 40 * r_x[0] + 50 * r_x[1]
rm += pulp.lpSum(a_bar[j] * r_x[j] for j in range(2)) + Gamma * z_rob + pulp.lpSum(p_rob) <= 50
for j in range(2):
    rm += z_rob + p_rob[j] >= a_hat[j] * r_x[j]
rm.solve(pulp.PULP_CBC_CMD(msg=False))
print("Budgeted Robust x*:", [v.varValue for v in r_x], "| Profit:", pulp.value(rm.objective))
