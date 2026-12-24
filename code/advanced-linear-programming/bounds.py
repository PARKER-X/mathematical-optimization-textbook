import numpy as np
from scipy.optimize import linprog


def bounded_simplex(c, A, b, upper, show=False):
    """maximize c x with A x <= b and 0 <= x <= upper, where b >= 0.

    The upper bounds get no rows. A nonbasic variable is at zero or at its
    upper bound. Returns the plan and the number of steps and of flips.
    """
    m, n = A.shape
    full = np.hstack([A, np.eye(m)])
    cost = np.concatenate([c, np.zeros(m)])
    upper = np.concatenate([upper, np.full(m, np.inf)])
    basic, at_upper = list(range(n, n + m)), np.zeros(n + m, bool)
    x = np.concatenate([np.zeros(n), b]).astype(float)
    steps = flips = 0
    while True:
        B = full[:, basic]
        reduced = cost - np.linalg.solve(B.T, cost[basic]) @ full
        reduced[basic] = 0
        # At zero a variable can only grow, at its upper bound it can only fall
        gain = np.where(at_upper, -reduced, reduced)
        q = int(gain.argmax())
        if gain[q] < 1e-9:
            return x[:n], steps, flips
        way = -1 if at_upper[q] else 1
        d = way * np.linalg.solve(B, full[:, q])

        room = np.full(m, np.inf)
        falls, rises = d > 1e-9, d < -1e-9
        room[falls] = x[basic][falls] / d[falls]                       # event 1
        room[rises] = (upper[basic] - x[basic])[rises] / -d[rises]     # event 2
        r = int(room.argmin())
        step = min(room[r], upper[q])                                  # event 3
        if step == np.inf:
            raise ValueError("unbounded")

        x[basic] -= step * d
        x[q] += way * step
        steps += 1
        if upper[q] <= room[r]:
            at_upper[q] = not at_upper[q]  # a flip: the basis stays the same
            flips += 1
        else:
            leaves = basic[r]
            at_upper[leaves] = rises[r]
            x[leaves] = upper[leaves] if rises[r] else 0
            basic[r], at_upper[q] = q, False
        if show:
            what = "flips" if basic.count(q) == 0 else "enters the basis"
            print(f"  column {q + 1} {what}: plan {x[:n]}, profit {cost @ x:g}")


apex = np.array([[2.0, 1], [1, 2]])
print("Apex with at most 10 pumps, in a basis with 2 rows:")
bounded_simplex([40, 50], apex, [100, 80], [np.inf, 10], show=True)

rng = np.random.default_rng(2)
m, n = 30, 200
A = rng.integers(1, 10, (m, n)) * (rng.random((m, n)) < 0.3)
b, c = rng.integers(500, 900, m), rng.integers(5, 40, n)
most = rng.integers(1, 10, n)
x, steps, flips = bounded_simplex(c, A, b, most)
best = -linprog(-c, A_ub=A, b_ub=b, bounds=[(0, u) for u in most]).fun
assert abs(c @ x - best) < 1e-6
print(f"{n} products with an upper bound each: "
      f"{steps} steps, {flips} of them flips")
print(f"the basis has {m} rows, "
      f"and with a row for each bound it would have {m + n}")
