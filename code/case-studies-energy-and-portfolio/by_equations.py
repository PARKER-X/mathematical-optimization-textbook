from itertools import product

import numpy as np

FUNDS = ["bonds", "value", "growth", "technology"]
MEAN = np.array([0.07, 0.11, 0.14, 0.18])
COVARIANCE = np.array([
    [0.015, 0.003, 0.002, 0.001],
    [0.003, 0.035, 0.010, 0.008],
    [0.002, 0.010, 0.060, 0.020],
    [0.001, 0.008, 0.020, 0.095],
])


def least_risk(target, mean=MEAN, covariance=COVARIANCE):
    """Tries every group of funds. Within a group, the best mix solves a few linear equations."""
    best, n = None, len(mean)
    for group in product([False, True], repeat=n):
        held = np.flatnonzero(group)
        for rows in ([np.ones(n)], [np.ones(n), mean]):
            k, m = len(held), len(rows)
            if k < m:
                continue
            A = np.array(rows)[:, held]
            system = np.block([[covariance[np.ix_(held, held)], -A.T], [A, np.zeros((m, m))]])
            weights = np.zeros(n)
            weights[held] = np.linalg.solve(system, [*[0] * k, *[1, target][:m]])[:k]
            if weights.min() < -1e-12 or mean @ weights < target - 1e-12:
                continue
            swing = np.sqrt(weights @ covariance @ weights)
            if best is None or swing < best[0]:
                best = swing, weights
    return best


if __name__ == "__main__":
    print("target   swing   " + "  ".join(f"{name:>10}" for name in FUNDS))
    for target in (0.07, 0.11, 0.14, 0.17):
        swing, weights = least_risk(target)
        print(f"{target:5.0%}  {swing:7.2%}   " + "  ".join(f"{w:10.1%}" for w in weights))
    print("alone:           " + "  ".join(f"{s:10.2%}" for s in np.sqrt(np.diag(COVARIANCE))))
