import cvxpy as cp
import pulp
from scipy.optimize import linprog

# SciPy: a table of numbers. It always minimizes, so the signs are turned.
result = linprog([-40, -50], A_ub=[[2, 1], [1, 2]], b_ub=[100, 80])
print("SciPy: ", result.x, -result.fun)

# PuLP: names and formulas
shop = pulp.LpProblem("workshop", pulp.LpMaximize)
valves = pulp.LpVariable("valves", lowBound=0)
pumps = pulp.LpVariable("pumps", lowBound=0)
shop += 40 * valves + 50 * pumps
shop += 2 * valves + pumps <= 100, "machine"
shop += valves + 2 * pumps <= 80, "assembly"
shop.solve(pulp.PULP_CBC_CMD(msg=False))
print("PuLP:  ", [valves.value(), pumps.value()], shop.objective.value())

# CVXPY: vectors and matrices
x = cp.Variable(2, nonneg=True)
limits = [2 * x[0] + x[1] <= 100, x[0] + 2 * x[1] <= 80]
plan = cp.Problem(cp.Maximize(40 * x[0] + 50 * x[1]), limits)
plan.solve(solver=cp.CLARABEL)
print("CVXPY: ", x.value.round(3), round(plan.value, 3))
