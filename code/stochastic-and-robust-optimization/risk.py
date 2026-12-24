import numpy as np
from scipy.optimize import linprog


def tail(losses, share):
    """The average of the worst share: once by sorting, once as an LP."""
    n, k = len(losses), round(share * len(losses))
    by_hand = np.mean(sorted(losses)[-k:])
    cost = np.r_[1, np.full(n, 1 / (share * n))]
    A = np.c_[-np.ones(n), -np.eye(n)]
    lp = linprog(cost, A, -np.array(losses, dtype=float),
                 bounds=[(None, None)] + [(0, None)] * n)
    return f"{by_hand:.2f} = {lp.fun:.2f}"


calm = [0, 1, 1, 2, 2, 3, 3, 4, 10, 11]
wild = [-3, -3, -2, -2, -1, -1, 0, 0, 10, 40]
for name, losses in (("calm", calm), ("wild", wild)):
    print(f"{name}: average {np.mean(losses):.1f}, ninth of ten "
          f"{sorted(losses)[-2]}, worst fifth {tail(losses, 0.2)}")

# Mix three offers: x is the share of each, s = 1000 futures
rng = np.random.default_rng(3)
n = 1000
bad = rng.random(n) < 0.05
gain = np.c_[np.full(n, 2.0), rng.normal(6, 5, n),
             np.where(bad, -60, rng.normal(13, 3, n))]
for care in (0, 0.5, 1):
    # minimize -(average) + care * (average of the worst twentieth)
    cost = np.r_[-gain.mean(axis=0), care, np.full(n, care / (0.05 * n))]
    A = np.c_[-gain, -np.ones(n), -np.eye(n)]
    result = linprog(cost, A, np.zeros(n), [[1, 1, 1] + [0] * (n + 1)], [1],
                     bounds=[(0, 1)] * 3 + [(None, None)] + [(0, None)] * n)
    x = result.x[:3]
    result = np.sort(gain @ x)
    print(f"care {care}: shares {abs(x.round(2))}, average {result.mean():.1f}, "
          f"worst twentieth {result[:50].mean():.1f}")
