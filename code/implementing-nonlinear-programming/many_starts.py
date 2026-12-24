import numpy as np
from scipy.optimize import minimize


def f(x):
    return 0.12 * x[0]**2 + 1.1 * np.cos(1.6 * x[0]) + 0.15 * x[0] + 1.5


def slope(x):
    return np.array([0.24 * x[0] - 1.76 * np.sin(1.6 * x[0]) + 0.15])


rng = np.random.default_rng(42)
found = {}
for start in rng.uniform(-3.5, 3.5, size=(12, 1)):
    result = minimize(f, start, jac=slope, method="SLSQP",
                      bounds=[(-3.5, 3.5)])
    if result.success:
        place = round(result.x[0], 2)
        found.setdefault(place, [round(result.fun, 3), 0])[1] += 1
for place, (value, times) in sorted(found.items(), key=lambda p: p[1]):
    print(f"x = {place:5}  value {value}  reached {times} times")
