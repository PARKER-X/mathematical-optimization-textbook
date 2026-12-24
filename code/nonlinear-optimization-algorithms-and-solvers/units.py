from scipy.optimize import minimize


def cost(x):
    """In USD. The best plan in the circle is (1.494, 1.330)."""
    return 1000 * ((x[0] - 3) ** 2 + 2 * (x[1] - 2) ** 2)


def room(x):
    return 4 - x[0] ** 2 - x[1] ** 2


for money, name in ((1, "USD"), (1e6, "millions"), (1e9, "billions")):
    r = minimize(lambda x: cost(x) / money, [0.1, 0.1], method="SLSQP",
                 constraints=[{"type": "ineq", "fun": room}])
    print(f"cost counted in {name}: plan ({r.x[0]:.3f}, {r.x[1]:.3f}), "
          f"{cost(r.x):.0f} USD\n   {r.message}")
