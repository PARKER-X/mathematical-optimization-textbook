import numpy as np
from scipy.optimize import minimize

# Advertising in three channels: visitors = size * (1 - exp(-money/speed))
size = np.array([900.0, 600.0, 400.0])
speed = np.array([40.0, 20.0, 10.0])
BUDGET = 60.0


def loss(x):
    return -np.sum(size * (1 - np.exp(-x / speed)))


def slope(x):
    return -size / speed * np.exp(-x / speed)


result = minimize(
    loss, np.full(3, BUDGET / 3), jac=slope, method="SLSQP",
    bounds=[(0, None)] * 3,
    constraints={"type": "ineq", "fun": lambda x: BUDGET - x.sum(),
                 "jac": lambda x: -np.ones(3)},
    options={"ftol": 1e-10})
assert result.success, result.message
x = result.x
print("money    ", x.round(2), " visitors", round(-result.fun, 1))
print("the next 1,000 USD brings, in each channel:", -slope(x).round(2))
print(f"budget left: {abs(BUDGET - x.sum()):.4f}")
