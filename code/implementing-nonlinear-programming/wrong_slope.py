import numpy as np
from scipy.optimize import check_grad, minimize


def f(x):
    return 3 * x[0]**2 + 2 * x[0] * x[1] + 5 * x[1]**2 - 4 * x[0]


def right(x):
    return np.array([6 * x[0] + 2 * x[1] - 4, 2 * x[0] + 10 * x[1]])


def wrong(x):  # one sign is wrong
    return np.array([6 * x[0] + 2 * x[1] - 4, -2 * x[0] + 10 * x[1]])


start = np.array([2.0, -1.0])
for name, slope in (("right", right), ("wrong", wrong)):
    result = minimize(f, start, jac=slope, method="L-BFGS-B")
    print(f"{name}: success {result.success}, x {result.x.round(3)},"
          f" value {result.fun:.4f}")
    print(f"       check_grad says {check_grad(f, slope, start):.6f}")
