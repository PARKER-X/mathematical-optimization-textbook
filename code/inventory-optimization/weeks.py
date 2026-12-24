import numpy as np
from scipy.optimize import milp


def plan(needs, order, hold):
    """Cheapest cost for weeks 1..t, for every t."""
    cost, start = [0], []
    for t in range(1, len(needs) + 1):
        tries = []
        for k in range(t):  # the last order comes in week k + 1
            kept = sum((r - k) * needs[r] for r in range(k, t))
            tries.append(cost[k] + order + hold * kept)
        cost.append(min(tries))
        start.append(int(np.argmin(tries)))
    amounts, t = [0] * len(needs), len(needs)
    while t > 0:
        k = start[t - 1]
        amounts[k], t = sum(needs[k:t]), k
    return cost, amounts


needs = [50, 80, 40, 120]
print("costs so far:", plan(needs, 200, 2)[0])
for weeks in (2, 3, 4):
    print(f"looking {weeks} weeks ahead:", plan(needs[:weeks], 200, 2)[1])


def with_limit(needs, order, hold, limit):
    """Order x, keep s, and pay for each order: y is 0 or 1."""
    n = len(needs)
    one, none = np.eye(n), np.zeros((n, n))
    keep = np.eye(n) - np.eye(n, k=-1)
    A = np.block([[one, -keep, none], [one, none, -limit * one]])
    low = np.r_[needs, -np.inf * np.ones(n)]
    high = np.r_[needs, np.zeros(n)]
    cost = np.r_[np.zeros(n), hold * np.ones(n), order * np.ones(n)]
    result = milp(cost, constraints=(A, low, high),
                  integrality=np.r_[np.zeros(2 * n), np.ones(n)],
                  bounds=(0, np.r_[np.inf * np.ones(2 * n), np.ones(n)]))
    return round(result.fun, 2), result.x[:n].round(2).tolist()


for limit in (1000, 100):
    print(f"at most {limit} per order:", with_limit(needs, 200, 2, limit))
