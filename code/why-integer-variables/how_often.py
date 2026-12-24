import numpy as np
from scipy.optimize import LinearConstraint, milp

rng = np.random.default_rng(7)
CASES = 200

print("choices  nearest allowed  best found  average loss")
for n in (2, 5, 10, 20):
    allowed = found = loss = 0
    for _ in range(CASES):
        value = rng.integers(10, 100, n)
        use = rng.integers(10, 100, (3, n))
        limit = use.sum(axis=1) * 1.5
        rows = LinearConstraint(use, ub=limit)
        fractions = milp(-value, constraints=rows).x
        whole = milp(-value, constraints=rows, integrality=np.ones(n))
        nearest, down = np.round(fractions), np.floor(fractions + 1e-9)
        allowed += np.all(use @ nearest <= limit + 1e-9)
        found += value @ down > -whole.fun - 1e-6
        loss += 1 - (value @ down) / -whole.fun
    print(f"{n:7}  {allowed / CASES:15.0%}  {found / CASES:10.0%}"
          f"  {loss / CASES:12.1%}")
