import numpy as np
from scipy.optimize import LinearConstraint, linprog, milp

# The example where rounding fails: max 5*x1 + 4*x2 s.t. x1 + x2 <= 4.5, 2*x1 + x2 <= 7.2
c_max = np.array([5.0, 4.0])
A = np.array([[1.0, 1.0], [2.0, 1.0]])
b = np.array([4.5, 7.2])

# 1. Continuous LP relaxation
lp_res = linprog(-c_max, A_ub=A, b_ub=b, bounds=(0, None), method="highs")
x_lp = lp_res.x
print(f"LP Relaxation: x_LP = {x_lp}, Z_LP = {-lp_res.fun:.2f}")

# 2. Naive rounding candidates
for label, cand in [("Round nearest", np.round(x_lp)), ("Round down", np.floor(x_lp))]:
    feasible = bool(np.all(A @ cand <= b + 1e-9))
    val = float(c_max @ cand)
    print(f"{label:14s} {cand.astype(int)}: feasible={feasible}, Z={val:.1f}")

# 3. Exact Integer Linear Program (HiGHS MILP solver)
milp_res = milp(
    c=-c_max,
    integrality=np.ones(2),
    constraints=LinearConstraint(A, -np.inf, b),
)
print(f"Exact ILP:     x* = {milp_res.x.astype(int)}, Z_ILP* = {-milp_res.fun:.1f}")
