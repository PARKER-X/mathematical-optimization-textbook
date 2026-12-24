from itertools import product

import numpy as np
from scipy.optimize import linprog, milp

# Six jobs, two machines: costs, hours, and hours that each machine has
cost = np.array([[9, 7, 8, 6, 9, 5], [6, 9, 5, 8, 7, 8]])
hours = np.array([[6, 5, 7, 4, 8, 5], [5, 6, 6, 5, 7, 4]])
room = [16, 16]
n = 6
sets = [np.array(s) for s in product((0, 1), repeat=n)]


def relaxed(price):
    """Each machine picks alone. Job j pays price[j] to be picked."""
    total, picked = price.sum(), np.zeros(n)
    for m in range(2):
        fits = [s for s in sets if hours[m] @ s <= room[m]]
        best = min(fits, key=lambda s: (cost[m] - price) @ s)
        total += (cost[m] - price) @ best
        picked += best
    return total, picked


price, bounds = np.zeros(n), []
for k in range(300):
    bound, picked = relaxed(price)
    bounds.append(bound)
    # Nobody took the job: pay more. Two took it: pay less.
    price = price + 4 / (1 + k) ** 0.7 * (1 - picked)

A = np.vstack([np.r_[hours[0], np.zeros(n)], np.r_[np.zeros(n), hours[1]]])
once = np.hstack([np.eye(n), np.eye(n)])
lp = linprog(cost.ravel(), A, room, once, np.ones(n), bounds=(0, 1))
ip = milp(cost.ravel(), integrality=1, bounds=(0, 1), constraints=[
    (A, -np.inf, room), (once, 1, 1)])
print("first bounds:", [round(float(b), 1) for b in bounds[:7]])
print(f"plain relaxation {lp.fun:.2f}, with prices {max(bounds):.2f}, "
      f"true cost {ip.fun:.0f}")
