from itertools import product
from math import ceil

import numpy as np
from scipy.optimize import linprog, milp

ROLL = 100
widths, needs = [45, 36, 31, 14], [97, 610, 395, 211]


def best_pattern(prices):
    """The pieces with the highest value that fit on one roll."""
    best = [(0.0, [0] * len(widths))]  # for a roll of length 0, 1, 2, ...
    for length in range(1, ROLL + 1):
        choice = best[length - 1]
        for i, width in enumerate(widths):
            if width <= length:
                value, pieces = best[length - width]
                if value + prices[i] > choice[0] + 1e-12:
                    more = [n + (k == i) for k, n in enumerate(pieces)]
                    choice = (value + prices[i], more)
        best.append(choice)
    return best[ROLL]


patterns = [[ROLL // w if k == i else 0 for k in range(len(widths))]
            for i, w in enumerate(widths)]
while True:
    A = np.array(patterns).T
    plan = linprog(np.ones(len(patterns)), -A, -np.array(needs))
    prices = -plan.ineqlin.marginals
    value, pattern = best_pattern(prices)
    print(f"{plan.fun:.2f} rolls, prices {abs(prices.round(3))}, "
          f"new {pattern} is worth {value:.3f}")
    if value < 1 + 1e-9:
        break
    patterns.append(pattern)

rounded = [ceil(x - 1e-9) for x in plan.x]
print("rounded up:", sum(rounded), "rolls, never below", ceil(plan.fun - 1e-9))


# This case is small enough to write down everything
every = [p for p in product(*(range(ROLL // w + 1) for w in widths))
         if 0 < np.dot(p, widths) <= ROLL]
whole = milp(np.ones(len(every)), integrality=1,
             constraints=(np.array(every).T, needs, np.inf))
print(f"all {len(every)} patterns, whole rolls: {whole.fun:.0f}, "
      f"we used {len(patterns)} patterns")
