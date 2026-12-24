import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp


def choose(cost, gain, budget):
    """The same question answered by a rule, a bound and a search."""
    left, rule = budget, 0
    for i in np.argsort(-gain / cost):  # most gain per USD first
        if cost[i] <= left:
            left -= cost[i]
            rule += gain[i]
    room, limits = LinearConstraint(cost[None, :], ub=budget), Bounds(0, 1)
    bound = -milp(-gain, constraints=room, bounds=limits).fun
    best = -milp(-gain, constraints=room, bounds=limits,
                 integrality=np.ones(len(cost))).fun
    return rule, bound, best


rng = np.random.default_rng(6)
cost = rng.integers(5, 40, 60)
gain = np.round(cost * rng.uniform(1.0, 2.0, 60))
few = np.array([60, 50, 50]), np.array([90, 70, 70])
for name, (c, g, budget) in {"60 small projects": (cost, gain, 500),
                             "3 large projects": (*few, 100)}.items():
    rule, bound, best = choose(c, g, budget)
    print(f"{name}: rule {rule:.0f}, nothing above {bound:.1f}, "
          f"best {best:.0f}")
    print(f"   known without a search: the rule loses at most "
          f"{100 * (bound - rule) / bound:.1f} %")
