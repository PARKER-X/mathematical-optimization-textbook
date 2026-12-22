import numpy as np
from scipy.optimize import LinearConstraint, linprog, milp

# max x1 + 2*x2 s.t. 2*x1 + 2*x2 <= 7, -x1 + 2*x2 <= 2, x in Z_>=0
c_max = np.array([1.0, 2.0])
A0 = np.array([[2.0, 2.0], [-1.0, 2.0]])
b0 = np.array([7.0, 2.0])

# Exact ILP optimum
ilp = milp(-c_max, integrality=np.ones(2), constraints=LinearConstraint(A0, -np.inf, b0))
z_ilp = -ilp.fun
print(f"Exact ILP: x*={ilp.x.astype(int)}, Z_ILP*={z_ilp:.4f}")

# Progressive tightening with Chvatal-Gomory cuts
stages = [
    ("0. Raw LP relaxation", A0, b0),
    ("1. + CG Cut 1 (x2 <= 1)", np.vstack([A0, [0.0, 1.0]]), np.append(b0, 1.0)),
    ("2. + CG Cut 2 (x1+x2 <= 3)", np.vstack([A0, [0.0, 1.0], [1.0, 1.0]]), np.append(b0, [1.0, 3.0])),
]
for label, A_s, b_s in stages:
    res = linprog(-c_max, A_ub=A_s, b_ub=b_s, bounds=(0, None), method="highs")
    z_lp = -res.fun
    gap_pct = (z_lp - z_ilp) / z_ilp * 100.0
    print(f"{label:28s} -> x={np.round(res.x, 4)}, Z_LP={z_lp:.4f}, gap={gap_pct:.2f}%")
