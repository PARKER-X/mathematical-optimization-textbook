# 1. Matrix-form via SciPy + HiGHS
from scipy.optimize import linprog
res = linprog([-40, -50], A_ub=[[2, 1], [1, 2]], b_ub=[100, 80], method="highs")
print("SciPy HiGHS:", res.x, -res.fun)

# 2. Algebraic-form via PuLP
import pulp
m = pulp.LpProblem("Workshop", pulp.LpMaximize)
x1, x2 = pulp.LpVariable("Valves", 0), pulp.LpVariable("Pumps", 0)
m += 40 * x1 + 50 * x2
m += 2 * x1 + x2 <= 100
m += x1 + 2 * x2 <= 80
m.solve(pulp.PULP_CBC_CMD(msg=False))
print("PuLP CBC:", x1.varValue, x2.varValue, pulp.value(m.objective))
