import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp

# Variables: [lam1, lam2, lam3, lam4, z1, z2, z3, x_B, y_B] (9 vars)
a = np.array([0.0, 100.0, 250.0, 400.0])
fa = np.array([0.0, 600.0, 1200.0, 1575.0])
c = np.array([fa[0], fa[1], fa[2], fa[3], 0.0, 0.0, 0.0, 3.5, 80.0])

# Integrality: z1..z3 (4..6) and y_B (8) are binary; lam1..lam4 and x_B are continuous
integrality = np.array([0, 0, 0, 0, 1, 1, 1, 0, 1])
lb = np.zeros(9)
ub = np.array([1, 1, 1, 1, 1, 1, 1, 120.0, 1])

# Constraints (row-by-row):
# 1. sum(lam) = 1
# 2. sum(z) = 1
# 3. Demand: sum(a_k * lam_k) + x_B = 200
# 4-7. SOS2 adjacency: lam1<=z1, lam2<=z1+z2, lam3<=z2+z3, lam4<=z3
# 8-9. Indicator bounds: 80*y_B - x_B <= 0  and  x_B - 120*y_B <= 0
A = np.array([
    [1, 1, 1, 1, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 1, 1, 1, 0, 0],
    [a[0], a[1], a[2], a[3], 0, 0, 0, 1, 0],
    [1, 0, 0, 0, -1, 0, 0, 0, 0],
    [0, 1, 0, 0, -1, -1, 0, 0, 0],
    [0, 0, 1, 0, 0, -1, -1, 0, 0],
    [0, 0, 0, 1, 0, 0, -1, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, -1, 80],
    [0, 0, 0, 0, 0, 0, 0, 1, -120],
], dtype=float)
l_bound = np.array([1, 1, 200, -np.inf, -np.inf, -np.inf, -np.inf, -np.inf, -np.inf])
u_bound = np.array([1, 1, 200, 0, 0, 0, 0, 0, 0])

res = milp(c, integrality=integrality, bounds=Bounds(lb, ub), constraints=LinearConstraint(A, l_bound, u_bound))
lam = res.x[:4]
x_A = float(a @ lam)
x_B, y_B = res.x[7], res.x[8]
print(f"Optimal cost: {res.fun:.2f} USD | x_A={x_A:.1f} t, x_B={x_B:.1f} t, y_B={int(round(y_B))}")
print("SOS2 weights lam:", np.round(lam, 4), "| active segment z:", res.x[4:7].astype(int))
