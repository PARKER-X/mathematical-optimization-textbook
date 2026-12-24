import numpy as np
from scipy.optimize import LinearConstraint, linprog, milp

# 14 projects, three limits, as in the chapter before
rng = np.random.default_rng(31)
use = rng.integers(5, 40, (3, 14))
value = use.sum(axis=0) // 3 + rng.integers(0, 25, 14)
have = use.sum(axis=1) // 2


def solve(rows, limits, bounds):
    lp = linprog(-value, A_ub=rows, b_ub=limits, bounds=bounds)
    return (-np.inf, None) if lp.status == 2 else (-lp.fun, lp.x)


def cover(row, room, z):
    """The cover that z breaks most: sizes above the room, least missing."""
    pick = milp(1 - z, integrality=np.ones(14), bounds=(0, 1),
                constraints=LinearConstraint(row, lb=room + 1))
    return np.round(pick.x), pick.fun


def boxes(rows, limits):
    best, count, waiting = -np.inf, 0, [[(0, 1)] * 14]
    while waiting:
        bounds = waiting.pop()
        count += 1
        bound, z = solve(rows, limits, bounds)
        if z is None or bound < best + 1 - 1e-6:
            continue
        if max(np.minimum(z, 1 - z)) < 1e-6:
            best = round(bound)
            continue
        j = int(np.argmin(abs(z - 0.5)))
        waiting += [bounds[:j] + [(v, v)] + bounds[j + 1:] for v in (0, 1)]
    return best, count


rows, limits = use.copy(), have.copy()
print("Without cuts:", *boxes(rows, limits))
for step in range(12):
    bound, z = solve(rows, limits, (0, 1))
    new = [cover(row, room, z) for row, room in zip(use, have)]
    new = [items for items, missing in new if missing < 1 - 1e-6]
    print(f"round {step:2}  bound {bound:7.3f}  new cuts {len(new)}")
    if not new:
        break
    rows = np.vstack([rows, *new])
    limits = np.append(limits, [items.sum() - 1 for items in new])
print("With cuts:", *boxes(rows, limits))
