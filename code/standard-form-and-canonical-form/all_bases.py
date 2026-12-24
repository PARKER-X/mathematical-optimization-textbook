from itertools import combinations

import numpy as np
from standard_form import c, lowest, rows, standard_form

costs, A, b, constant, back = standard_form(c, rows, lowest)
names = ["valves", "pumps over 10", "hours in", "hours out", "idle assembly"]
m, n = A.shape

best = None
for basis in combinations(range(n), m):
    label = " and ".join(names[j] for j in basis)
    B = A[:, basis]
    if abs(np.linalg.det(B)) < 1e-9:
        print(f"{label:32} no basis, the columns depend on each other")
        continue
    x = np.zeros(n)
    x[list(basis)] = np.linalg.solve(B, b)
    if x.min() < -1e-9:
        print(f"{label:32} {x[list(basis)] + 0.0}  not possible")
        continue
    value = constant + costs @ x
    print(f"{label:32} {x[list(basis)] + 0.0}  worth {value:,.0f}")
    if best is None or value > best[0]:
        best = value, back(x)

print("best:", best[1], "for", best[0])
