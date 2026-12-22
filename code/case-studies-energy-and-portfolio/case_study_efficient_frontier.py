import cvxpy as cp
import numpy as np

mu = np.array([0.07, 0.11, 0.14, 0.18])
Sigma = np.array([
    [0.015, 0.003, 0.002, 0.001],
    [0.003, 0.035, 0.010, 0.008],
    [0.002, 0.010, 0.060, 0.020],
    [0.001, 0.008, 0.020, 0.095],
])

w = cp.Variable(4)
target = cp.Parameter()
risk = cp.quad_form(w, Sigma)

prob = cp.Problem(
    cp.Minimize(risk),
    [mu @ w >= target, cp.sum(w) == 1, w >= 0],
)

for r in [0.08, 0.11, 0.14, 0.16]:
    target.value = r
    prob.solve()
    if prob.status not in (cp.OPTIMAL, cp.OPTIMAL_INACCURATE) or w.value is None:
        print(f"Target={r:.2f} -> Solver failed: {prob.status}")
        continue
    std = np.sqrt(max(0.0, float(prob.value)))
    print(f"Target={r:.2f} -> Std={std:.4f}, Weights={np.round(w.value, 3)}")
