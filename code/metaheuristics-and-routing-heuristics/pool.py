from math import dist
from random import Random

import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp

dice = Random(5)
places = [(50, 30)] + [(dice.randint(0, 100), dice.randint(0, 60))
                       for _ in range(30)]
load = [0] + [dice.randint(2, 8) for _ in range(30)]
ROOM = 25


def d(i, j):
    return dist(places[i], places[j])


def savings(noise):
    """Clarke and Wright. With noise, each run gives other routes."""
    route = {i: [i] for i in range(1, 31)}
    pairs = [((d(0, i) + d(0, j) - d(i, j)) * dice.uniform(1 - noise, 1), i, j)
             for i in route for j in route if i < j]
    for saved, i, j in sorted(pairs, reverse=True):
        a, b = route[i], route[j]
        if saved <= 0 or a is b or sum(load[s] for s in a + b) > ROOM:
            continue
        if i in (a[0], a[-1]) and j in (b[0], b[-1]):
            a = a if a[-1] == i else a[::-1]
            b = b if b[0] == j else b[::-1]
            for s in a + b:
                route[s] = a + b
    return {tuple(min(r, r[::-1])) for r in route.values()}


def cost(route):
    way = [0, *route, 0]
    return sum(map(d, way, way[1:]))


plans = [savings(0)] + [savings(0.3) for _ in range(300)]
prices = [sum(map(cost, plan)) for plan in plans]
print(f"savings: {prices[0]:.1f} with {len(plans[0])} vans")
print(f"best of 300 with noise: {min(prices):.1f}")

pool = sorted(set().union(*plans))
visits = np.array([[i in route for route in pool] for i in range(1, 31)])
x = milp([cost(route) for route in pool], integrality=np.ones(len(pool)),
         bounds=Bounds(0, 1), constraints=LinearConstraint(visits, 1, 1))
print(f"best mix of the {len(pool)} routes seen: {x.fun:.1f}",
      f"with {round(sum(x.x))} vans")
