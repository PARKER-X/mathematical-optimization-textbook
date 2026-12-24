from scipy.optimize import NonlinearConstraint, minimize


def goal(x):
    return (x[0] - 3) ** 2 + 2 * (x[1] - 2) ** 2


def slope(x):
    return [2 * (x[0] - 3), 4 * (x[1] - 2)]


def room(x):  # SciPy's SLSQP wants limits as "at least 0"
    return 4 - x[0] ** 2 - x[1] ** 2


r = minimize(goal, [0, 0], jac=slope, method="SLSQP",
             constraints=[{"type": "ineq", "fun": room}])
print("SLSQP       ", r.x.round(4), "value", round(r.fun, 4))

circle = NonlinearConstraint(lambda x: x[0] ** 2 + x[1] ** 2, -float("inf"), 4,
                             jac=lambda x: [[2 * x[0], 2 * x[1]]],
                             hess=lambda x, v: [[2 * v[0], 0], [0, 2 * v[0]]])
r = minimize(goal, [0, 0], jac=slope, method="trust-constr",
             hess=lambda x: [[2, 0], [0, 4]], constraints=[circle],
             options={"gtol": 1e-9, "xtol": 1e-12})
print("trust-constr", r.x.round(4), "value", round(r.fun, 4))
print("  price of the limit", round(float(r.v[0][0]), 4))
print("  largest slope left below 1e-6:", bool(r.optimality < 1e-6))
print("  outside by less than 1e-6:", bool(r.constr_violation < 1e-6))

r = minimize(goal, [0, 0], jac=slope, method="SLSQP",
             constraints=[{"type": "ineq", "fun": lambda x: -room(x)}])
print("wrong sign  ", r.x.round(4), "value", round(r.fun, 4), "-", r.message)

r = minimize(goal, [0, 0], jac=slope, method="SLSQP",
             constraints=[{"type": "ineq", "fun": room},
                          {"type": "ineq", "fun": lambda x: x[0] - 2.5}])
print("no way out   success", r.success, "-", r.message)
