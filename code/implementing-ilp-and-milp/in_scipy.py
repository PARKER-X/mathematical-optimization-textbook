import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp

fixed, room = np.array([500, 400]), np.array([100, 80])
need = np.array([40, 50, 30])
cost = np.array([[4, 6, 9], [7, 5, 3]])

# Eight columns: two for "open", then the six routes, row by row
arrives = np.hstack([np.zeros((3, 2)), np.tile(np.eye(3), 2)])
leaves = np.hstack([-np.diag(room), np.kron(np.eye(2), np.ones(3))])
result = milp(
    np.concatenate([fixed, cost.ravel()]),
    constraints=[LinearConstraint(arrives, need, need),
                 LinearConstraint(leaves, -np.inf, 0)],
    bounds=Bounds(0, [1, 1] + [np.inf] * 6),
    integrality=[1, 1] + [0] * 6,
    options={"mip_rel_gap": 0.01, "time_limit": 30})
assert result.x is not None, result.message
print("cost ", result.fun, " bound", result.mip_dual_bound)
print("open ", result.x[:2].round().astype(int))
print(result.x[2:].reshape(2, 3).round(6))
