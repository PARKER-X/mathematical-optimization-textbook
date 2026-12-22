import cvxpy as cp
import numpy as np

mu = np.array([0.08, 0.12, 0.15])
Sigma = np.array([[0.02, 0.005, 0.002], [0.005, 0.04, 0.01], [0.002, 0.01, 0.07]])
w = cp.Variable(3)

prob = cp.Problem(
    cp.Minimize(cp.quad_form(w, Sigma)),
    [mu @ w >= 0.11, cp.sum(w) == 1, w >= 0],
)
prob.solve()
if prob.status not in (cp.OPTIMAL, cp.OPTIMAL_INACCURATE):
    raise RuntimeError(f"CVXPY solve failed with status: {prob.status}")

print("Weights:", np.round(w.value, 4), "Min Std:", np.sqrt(prob.value).round(4))
