from scipy.optimize import minimize


def cost(p):
    x, y = p
    return (x - 0.5) ** 2 + 4 * y**2


# The place must be at least 2 km away from the village at (0, 0).
far_away = {"type": "ineq", "fun": lambda p: p[0] ** 2 + p[1] ** 2 - 4}
# Or, instead: at least 2 km east of it.
east = {"type": "ineq", "fun": lambda p: p[0] - 2}

for name, limit in [("away", far_away), ("east", east)]:
    for start in [(3, 1), (-3, 1)]:
        found = minimize(cost, start, constraints=limit, method="SLSQP")
        x, y = found.x.round(3) + 0.0
        print(f"{name}, start {start}: ({x:.2f}, {y:.2f})",
              f"cost {found.fun:.2f}, success {found.success}")
