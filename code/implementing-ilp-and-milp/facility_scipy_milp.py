import numpy as np
from scipy.optimize import milp, LinearConstraint, Bounds

# Variables: [y_N, y_S, x_N1, x_N2, x_N3, x_S1, x_S2, x_S3]
c = np.array([500, 400, 4, 6, 9, 7, 5, 3], dtype=float)
integrality = np.array([1, 1, 0, 0, 0, 0, 0, 0])
lb = np.zeros(8)
ub = np.array([1, 1, np.inf, np.inf, np.inf, np.inf, np.inf, np.inf])

A = np.array([
    [0, 0, 1, 0, 0, 1, 0, 0],     # C1 demand == 40
    [0, 0, 0, 1, 0, 0, 1, 0],     # C2 demand == 50
    [0, 0, 0, 0, 1, 0, 0, 1],     # C3 demand == 30
    [-100, 0, 1, 1, 1, 0, 0, 0],  # North cap <= 100 * y_N
    [0, -80, 0, 0, 0, 1, 1, 1],   # South cap <= 80 * y_S
], dtype=float)
bl = np.array([40, 50, 30, -np.inf, -np.inf])
bu = np.array([40, 50, 30, 0, 0])

res = milp(c=c, integrality=integrality, bounds=Bounds(lb, ub), constraints=LinearConstraint(A, bl, bu))
if not res.success or res.x is None:
    raise RuntimeError(f"MILP failed: {res.message}")
print("Status:", res.message, "Total Cost:", res.fun, "Open:", res.x[:2])
