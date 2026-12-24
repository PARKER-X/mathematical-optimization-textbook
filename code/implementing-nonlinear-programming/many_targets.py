import cvxpy as cp
import numpy as np

gain = np.array([0.08, 0.12, 0.15])
swing = np.array([[0.020, 0.005, 0.002],
                  [0.005, 0.040, 0.010],
                  [0.002, 0.010, 0.070]])
share = cp.Variable(3, nonneg=True)
target = cp.Parameter()          # a number that comes later
risk = cp.quad_form(share, swing)
model = cp.Problem(cp.Minimize(risk),
                   [gain @ share >= target, cp.sum(share) == 1])
print("follows the rules:", model.is_dcp(),
      "| the translation can be reused:", model.is_dcp(dpp=True))

for value in (0.09, 0.11, 0.13, 0.15, 0.25):
    target.value = value
    model.solve(solver=cp.CLARABEL)
    if model.status != cp.OPTIMAL:
        print(f"target {value:.0%}: {model.status}, shares {share.value}")
        continue
    print(f"target {value:.0%}: risk {np.sqrt(risk.value):.1%},"
          f" shares {(share.value.round(3) + 0).tolist()}")
