from math import comb, log10

import numpy as np


def count_pivots(c, A, b):
    """Pivots of the simplex method, largest reduced cost first.

    All data are above zero.
    """
    m, n = A.shape
    rows = np.hstack([A, np.eye(m), b[:, None]])
    costs = np.concatenate([c, np.zeros(m + 1)])
    for count in range(10_000):
        enter = int(np.argmax(costs))
        if costs[enter] < 1e-9:
            return count
        column = rows[:, enter]
        ratios = np.full(m, np.inf)
        np.divide(rows[:, -1], column, out=ratios, where=column > 1e-9)
        leave = int(np.argmin(ratios))
        rows[leave] /= rows[leave, enter]
        others = np.arange(m) != leave
        rows[others] -= np.outer(rows[others, enter], rows[leave])
        costs -= costs[enter] * rows[leave]
    raise RuntimeError("too many pivots")


random = np.random.default_rng(2024)
SAMPLES = 100
print("limits = products   average pivots   longest run   possible bases")
for size in (5, 10, 20, 40, 80):
    counts = []
    for _ in range(SAMPLES):
        A = random.uniform(1, 10, (size, size))
        c = random.uniform(1, 10, size)
        b = random.uniform(1, 10, size) * size
        counts.append(count_pivots(c, A, b))
    mean, error = np.mean(counts), 1.96 * np.std(counts, ddof=1) / SAMPLES**0.5
    bases = f"10^{log10(comb(2 * size, size)):.0f}"
    print(f"{size:17}   {mean:6.1f} ± {error:3.1f}   {max(counts):11}   "
          f"about {bases}")
