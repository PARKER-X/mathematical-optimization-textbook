import heapq
from itertools import count
from math import inf

import numpy as np
from scipy.optimize import linprog

# 14 projects, three limits: money, people and machines
rng = np.random.default_rng(31)
use = rng.integers(5, 40, (3, 14))
value = use.sum(axis=0) // 3 + rng.integers(0, 25, 14)
have = use.sum(axis=1) // 2


def relax(limits):
    lp = linprog(-value, A_ub=use, b_ub=have, bounds=limits)
    return (-inf, None) if lp.status == 2 else (-lp.fun, lp.x)


def fixed(limits, j, to):
    return limits[:j] + [(to, to)] + limits[j + 1:]


def first(x, limits, bound):
    return next(j for j, v in enumerate(x) if 1e-6 < v < 1 - 1e-6)


def half(x, limits, bound):
    return int(np.argmin(abs(x - 0.5)))


def strong(x, limits, bound):  # try both sides of each candidate
    def score(j):
        down, up = (bound - relax(fixed(limits, j, to))[0] for to in (0, 1))
        return max(down, 1e-6) * max(up, 1e-6)
    return max((j for j, v in enumerate(x) if 1e-6 < v < 1 - 1e-6), key=score)


def search(order, choose):
    best, plans, nodes, number = -inf, [], 0, count()
    start = [(0, 1)] * len(value)
    waiting = [(0, 0, *relax(start), start)]
    while waiting:
        _, _, bound, x, limits = heapq.heappop(waiting)
        nodes += 1
        if bound < best + 1 - 1e-6:  # all values are whole
            continue
        if max(np.minimum(x, 1 - x)) < 1e-6:
            best = round(bound)
            plans.append(nodes)
            continue
        j = choose(x, limits, bound)
        for to in (0, 1):
            new = fixed(limits, j, to)
            b, plan = relax(new)
            if b > -inf:
                k = -next(number)
                first_out = -b if order == "best bound" else k
                heapq.heappush(waiting, (first_out, k, b, plan, new))
    return best, plans[0], plans[-1], nodes


print("Take next    split on   best  first plan  best plan  all nodes")
for order in ("deepest", "best bound"):
    for rule in (first, half, strong):
        best, at, found, nodes = search(order, rule)
        print(f"{order:12} {rule.__name__:9} {best} {at:11} {found:10} {nodes:10}")
