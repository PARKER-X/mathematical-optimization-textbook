from itertools import combinations
from math import dist
from random import Random

import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp

dice = Random(11)
stops = [(dice.randint(2, 98), dice.randint(2, 58)) for _ in range(40)]
pairs = list(combinations(range(40), 2))
cost = [dist(stops[i], stops[j]) for i, j in pairs]


def rings(used):
    """The closed rings that a choice of pairs is made of."""
    left, found = set(range(40)), []
    while left:
        ring, todo = set(), [left.pop()]
        while todo:
            here = todo.pop()
            ring.add(here)
            todo += [i + j - here for i, j in used
                     if here in (i, j) and i + j - here not in ring]
        left -= ring
        found.append(ring)
    return found


# Every stop has two neighbors. Forbid small rings only when they appear.
rows = [[i in pair for pair in pairs] for i in range(40)]
low, high = [2] * 40, [2] * 40
for step in range(1, 100):
    model = LinearConstraint(np.array(rows, float), low, high)
    x = milp(cost, integrality=np.ones(len(pairs)), bounds=Bounds(0, 1),
             constraints=model)
    found = rings([pair for pair, on in zip(pairs, x.x) if on > 0.5])
    print(f"step {step}: {len(found)} rings, length {x.fun:.2f}")
    if len(found) == 1:
        break
    for ring in found:
        rows.append([i in ring and j in ring for i, j in pairs])
        low.append(0)
        high.append(len(ring) - 1)
