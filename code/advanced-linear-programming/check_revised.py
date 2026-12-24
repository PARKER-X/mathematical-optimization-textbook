import numpy as np
from revised_simplex import largest, revised_simplex
from scipy.optimize import linprog


def steepest(reduced, basic, full):
    """The largest gain per unit of distance. The lengths are computed anew each time, which real solvers avoid."""
    d = np.linalg.solve(full[:, basic].toarray(), full.toarray())
    return int((np.maximum(reduced, 0) ** 2 / (1 + (d**2).sum(axis=0))).argmax())


rng = np.random.default_rng(15)
for m, n in [(20, 40), (60, 200), (150, 400)]:
    A = rng.integers(1, 10, (m, n)) * (rng.random((m, n)) < 0.1)  # nine entries of ten are zero
    A[rng.integers(0, m, n), np.arange(n)] = 5  # so that every product needs something
    b, c = rng.integers(50, 200, m), rng.integers(5, 40, n)
    best = -linprog(-c, A_ub=A, b_ub=b, method="highs").fun
    steps = []
    for rule in (largest, steepest):
        x, y, count = revised_simplex(c.astype(float), A.astype(float), b.astype(float), rule)
        assert abs(c @ x - best) < 1e-6 and abs(b @ y - best) < 1e-6
        steps.append(count)
    print(f"{m:3} rows, {n:3} columns: value {best:9.2f} as in HiGHS, {steps[0]:3} steps with the largest reduced cost, {steps[1]:3} with the steepest edge")
