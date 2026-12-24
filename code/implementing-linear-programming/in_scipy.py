import numpy as np
from scipy.optimize import linprog

depots, shops = ["north", "south"], ["Ada", "Bo", "Cy"]
stock = np.array([60, 50])
need = np.array([40, 30, 30])
cost = np.array([[4, 6, 9], [5, 3, 8]])

# Six columns: north to Ada, Bo, Cy, then south to Ada, Bo, Cy
out = np.kron(np.eye(2), np.ones(3))   # one row for each depot
into = np.kron(np.ones(2), np.eye(3))  # one row for each shop

result = linprog(cost.ravel(), bounds=(0, None),
                 A_ub=np.vstack([out, -into]),
                 b_ub=np.concatenate([stock, -need]))
assert result.success, result.message
print("cost", result.fun)
for i, j in np.argwhere(result.x.reshape(2, 3) > 1e-6):
    print(" ", depots[i], shops[j], result.x.reshape(2, 3)[i, j])
print("prices", result.ineqlin.marginals)
