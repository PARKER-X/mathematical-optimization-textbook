import cvxpy as cp
import numpy as np

rng = np.random.default_rng(4)
km = np.linspace(2, 30, 15)
minutes = 10 + 2.5 * km + rng.normal(0, 2, 15)
minutes[12] = 1.2  # somebody typed hours instead of minutes

start, per_km = cp.Variable(), cp.Variable()
errors = start + per_km * km - minutes
for name, size in (("squares", cp.sum_squares(errors)),
                   ("absolute", cp.norm(errors, 1)),
                   ("largest", cp.norm(errors, "inf")),
                   ("Huber", cp.sum(cp.huber(errors, 4)))):
    cp.Problem(cp.Minimize(size)).solve()
    off = np.abs(errors.value)
    print(f"{name:9} {start.value:6.2f} + {per_km.value:.2f} per km   "
          f"typical error {np.median(off):5.2f}   largest {off.max():5.2f}")
