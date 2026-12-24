import random
from collections import Counter

from scipy.optimize import linprog

from corners import solve

NAMES = {0: "optimal", 2: "infeasible", 3: "unbounded"}
random.seed(9)
seen = Counter()
for _ in range(500):
    profit = [random.randint(-9, 9) for _ in range(2)]
    limits = [
        (random.randint(-5, 9), random.randint(-5, 9), random.randint(-9, 40))
        for _ in range(random.randint(1, 5))
    ]
    ours, plan, value = solve(profit, limits)
    library = linprog(
        [-p for p in profit],
        A_ub=[limit[:2] for limit in limits],
        b_ub=[limit[2] for limit in limits],
        method="highs",
    )
    assert ours == NAMES[library.status], (profit, limits)
    if ours == "optimal":
        assert abs(float(value) + library.fun) < 1e-6, (profit, limits)
    seen[ours] += 1

print("500 random problems, no disagreement:", dict(seen))
