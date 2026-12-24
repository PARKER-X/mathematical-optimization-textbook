import numpy as np
from scipy.optimize import linprog

rng = np.random.default_rng(3)
SITES, CUSTOMERS = 8, 14
site, customer = rng.uniform(0, 100, (SITES, 2)), rng.uniform(0, 100, (CUSTOMERS, 2))
way = np.linalg.norm(site[:, None] - customer[None], axis=2).round()
rent = np.full(SITES, 90.0)

# Variables: open or not for each site, then share[site, customer]
n = SITES * CUSTOMERS
cost = np.concatenate([rent, way.ravel()])
all_served = np.hstack([np.zeros((CUSTOMERS, SITES)),
                        np.tile(np.eye(CUSTOMERS), SITES)])
one_per_site = np.hstack([-CUSTOMERS * np.eye(SITES),
                          np.repeat(np.eye(SITES), CUSTOMERS, axis=1)])
one_per_pair = np.hstack([-np.repeat(np.eye(SITES), CUSTOMERS, axis=0),
                          np.eye(n)])


def relax(limits, low, high):
    found = linprog(cost, A_ub=limits, b_ub=np.zeros(len(limits)),
                    A_eq=all_served, b_eq=np.ones(CUSTOMERS),
                    bounds=[*zip(low, high), *[(0, 1)] * n])
    return (found.fun, found.x[:SITES]) if found.success else (np.inf, None)


def search(limits):
    """Split on the first site that is partly open, until all are whole."""
    best, count, todo = np.inf, 0, [(np.zeros(SITES), np.ones(SITES))]
    while todo:
        low, high = todo.pop()
        count += 1
        value, opened = relax(limits, low, high)
        if value >= best - 1e-6:
            continue
        partly = np.flatnonzero(np.abs(opened - opened.round()) > 1e-6)
        if len(partly) == 0:
            best = value
            continue
        closed, fixed = high.copy(), low.copy()
        closed[partly[0]], fixed[partly[0]] = 0, 1
        todo += [(low, closed), (fixed, high)]
    return best, count


for name, limits in [("one limit per site", one_per_site),
                     ("one limit per pair", one_per_pair)]:
    bound, _ = relax(limits, np.zeros(SITES), np.ones(SITES))
    best, count = search(limits)
    print(f"{name}: {len(limits):3} limits, bound {bound:6.1f},",
          f"best {best:.1f}, linear programs {count}")
