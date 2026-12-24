from itertools import combinations

import numpy as np
from scipy.optimize import linprog


def largest_determinant(matrix):
    """Over all square pieces of the matrix."""
    rows, columns = matrix.shape
    return max(abs(round(np.linalg.det(matrix[np.ix_(r, c)])))
               for k in range(1, min(rows, columns) + 1)
               for r in combinations(range(rows), k)
               for c in combinations(range(columns), k))


ARCS = ["SA", "SB", "AB", "AT", "BT"]
balance = np.array([[(n == a[0]) - (n == a[1]) for a in ARCS]
                    for n in "SABT"], dtype=int)
budget = np.array([[10, 25, 0, 0, 0]])
print("network alone:", largest_determinant(balance))
print("with a budget:", largest_determinant(np.vstack([balance, budget])))

# As much as possible over B, with 5 units and a budget of 100
r = linprog([0, -1, 1, 0, 0], A_eq=balance, b_eq=[5, 0, 0, -5],
            A_ub=budget, b_ub=[100])
print("plan with the budget:", r.x.round(3))

# Three trains on a ring. Each needs two of the three tracks.
tracks = [[1, 0, 1], [1, 1, 0], [0, 1, 1]]
r = linprog([-1, -1, -1], A_ub=tracks, b_ub=[1, 1, 1], bounds=(0, 1))
print("ring: determinant", largest_determinant(np.array(tracks)),
      " trains", -r.fun, r.x)
