import cvxpy as cp
import numpy as np

# Minimize portfolio variance w^T Sigma w subject to >= 11% return
mu = np.array([0.07, 0.14])
Sigma = np.diag([0.02, 0.08])
w = cp.Variable(2)

prob = cp.Problem(
    cp.Minimize(cp.quad_form(w, Sigma)),
    [mu @ w >= 0.11, cp.sum(w) == 1, w >= 0],
)
assert prob.is_dcp()
prob.solve()
print("Status:", prob.status, "| Weights:", np.round(w.value, 4), "| StdDev:", round(float(np.sqrt(prob.value)), 4))
