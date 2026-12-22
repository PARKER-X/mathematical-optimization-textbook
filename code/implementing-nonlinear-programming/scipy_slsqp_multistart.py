import numpy as np
from scipy.optimize import minimize, check_grad

f = lambda x: 0.12 * x[0]**2 + 1.1 * np.cos(1.6 * x[0]) + 0.15 * x[0] + 1.5
grad_f = lambda x: np.array([0.24 * x[0] - 1.76 * np.sin(1.6 * x[0]) + 0.15])
assert check_grad(f, grad_f, np.array([-0.5])) < 1e-5

rng = np.random.default_rng(42)
best = None
for seed_x0 in rng.uniform(-3.5, 3.5, size=(12, 1)):
    res = minimize(f, seed_x0, jac=grad_f, method="L-BFGS-B", bounds=[(-3.5, 3.5)])
    if res.success and (best is None or res.fun < best.fun):
        best = res
if best is None:
    raise RuntimeError("No multi-start trajectory converged")
print("Best local optimum:", np.round(best.x, 4), "f*:", round(best.fun, 4))
