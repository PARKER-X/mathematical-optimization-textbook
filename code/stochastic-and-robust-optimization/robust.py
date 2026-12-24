import numpy as np
from scipy.optimize import linprog

value = np.array([9, 8, 8, 7, 7, 6, 6, 5, 5, 4])
hours = np.array([10, 9, 10, 8, 9, 8, 9, 7, 8, 6])
more = np.array([6, 2, 5, 2, 4, 1, 4, 1, 3, 1])  # it may take so much longer
LIMIT, n = 60, 10
rng = np.random.default_rng(1)
real = hours + more * rng.uniform(-1, 1, (100_000, n))


def protect(budget):
    """At most `budget` tasks take longer. Variables: x, z, p."""
    cost = np.r_[-value, np.zeros(n + 1)]
    total = np.r_[hours, budget, np.ones(n)]
    each = np.c_[np.diag(more), -np.ones(n), -np.eye(n)]
    result = linprog(cost, np.vstack([total, each]), np.r_[LIMIT, np.zeros(n)],
                     bounds=[(0, 1)] * n + [(0, None)] * (n + 1))
    return result.x[:n], -result.fun


for budget in (0, 1, 2, 3, 5, 10):
    x, best = protect(budget)
    worst = hours @ x + np.sort(more * x)[::-1][:budget].sum()
    broken = np.mean(real @ x > LIMIT + 1e-9)
    print(f"{budget:2} longer: value {best:.1f}, worst case {worst:.1f} h, "
          f"too long in {broken:.1%}")
