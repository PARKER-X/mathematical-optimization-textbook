from math import log

import numpy as np
from scipy.optimize import linprog

top, scale = np.array([90, 60, 40, 50]), np.array([2, 1, 4, 8])
BUDGET = 20


def customers(x):
    return (top * np.log(1 + x / scale)).sum()


BEST = 309.64  # from the program before
print("pieces   customers of its plan   loss")
for pieces in (1, 2, 4, 8, 16, 32):
    # Replace each curve by straight pieces between equally distant points
    points = np.linspace(0, BUDGET, pieces + 1)
    heights = top[:, None] * np.log(1 + points / scale[:, None])
    slopes = np.diff(heights) / (BUDGET / pieces)
    lp = linprog(-slopes.ravel(), A_ub=np.ones((1, 4 * pieces)), b_ub=[BUDGET],
                 bounds=(0, BUDGET / pieces))
    plan = lp.x.reshape(4, pieces).sum(axis=1)
    brings = customers(plan)
    print(f"{pieces:6} {brings:23.2f} {BEST - brings:6.2f}")
