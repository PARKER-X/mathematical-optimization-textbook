import cvxpy as cp
import numpy as np

depots, shops = ["north", "south"], ["Ada", "Bo", "Cy"]
stock = np.array([60, 50])
need = np.array([40, 30, 30])
cost = np.array([[4, 6, 9], [5, 3, 8]])

ship = cp.Variable((2, 3), nonneg=True)
total = cp.sum(cp.multiply(cost, ship))
out = cp.sum(ship, axis=1) <= stock
into = cp.sum(ship, axis=0) >= need

model = cp.Problem(cp.Minimize(total), [out, into])
model.solve(solver=cp.CLARABEL)
assert model.status == cp.OPTIMAL, model.status
print("cost", round(model.value, 6))
print(ship.value.round(6))
print("prices", out.dual_value.round(6), into.dual_value.round(6))
