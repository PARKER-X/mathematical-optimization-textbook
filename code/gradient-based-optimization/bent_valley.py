import numpy as np
from scipy.optimize import minimize

START, count = np.array([-1.2, 1.0]), {"values": 0, "slopes": 0}


def f(p):  # Rosenbrock's valley: a bent one with a flat floor
    count["values"] += 1
    return (1 - p[0]) ** 2 + 100 * (p[1] - p[0] ** 2) ** 2


def slope(p):
    count["slopes"] += 1
    across = p[1] - p[0] ** 2
    return np.array([-2 * (1 - p[0]) - 400 * p[0] * across, 200 * across])


def bends(p):
    return np.array([[2 - 400 * (p[1] - 3 * p[0] ** 2), -400 * p[0]],
                     [-400 * p[0], 200]])


def walk(direction, learn=lambda move, change: None):
    p, g, k = START, slope(START), 0
    while np.linalg.norm(g) > 1e-6 and k < 50_000:
        d, t, here = direction(p, g), 1.0, f(p)
        if g @ d >= 0:  # not downhill: use the slope instead
            d = -g
        while f(p + t * d) > here + 1e-4 * t * (g @ d):
            t /= 2  # the step was too long
        old, p = g, p + t * d
        g, k = slope(p), k + 1
        learn(t * d, g - old)
    return p, k


inverse = np.eye(2)  # what BFGS believes about the bends, inverted


def learn(s, y):
    global inverse
    if s @ y > 1e-12:
        turn = np.eye(2) - np.outer(s, y) / (s @ y)
        inverse = turn @ inverse @ turn.T + np.outer(s, s) / (s @ y)


ways = {"slope": (lambda p, g: -g,),
        "Newton": (lambda p, g: -np.linalg.solve(bends(p), g),),
        "BFGS": (lambda p, g: -inverse @ g, learn)}
for name, way in ways.items():
    count.update(values=0, slopes=0)
    p, k = walk(*way)
    print(f"{name:14} {k:6} steps {count['values']:7} values "
          f"{count['slopes']:6} slopes  ({p[0]:.4f}, {p[1]:.4f})")
for name in ("BFGS", "L-BFGS-B"):
    r = minimize(f, START, jac=slope, method=name)
    print(f"SciPy {name:8} {r.nit:6} steps {r.nfev:7} values "
          f"{r.njev:6} slopes  ({r.x[0]:.4f}, {r.x[1]:.4f})")
