import numpy as np
from scipy.optimize import check_grad, minimize


def steel(p):
    x, y = p
    return x * y + 64 / x + 64 / y


def slopes(p):
    x, y = p
    return np.array([y - 64 / x**2, x - 64 / y**2])


def wrong(p):  # a sign is wrong in the second entry
    x, y = p
    return np.array([y - 64 / x**2, x + 64 / y**2])


print("check of the right one: %.0e" % check_grad(steel, slopes, [2, 3]))
print("check of the wrong one: %.0e" % check_grad(steel, wrong, [2, 3]))

best = minimize(steel, x0=[1, 8], jac=slopes, method="BFGS")
print("sides", best.x.round(4), "steel", round(best.fun, 4))
