import numpy as np

# Minimize (x - 3)^2 + 2 (y - 2)^2 inside the circle x^2 + y^2 <= 4
WISH, WEIGHT = np.array([3.0, 2.0]), np.array([1.0, 2.0])
BEND = np.diag(2 * WEIGHT)


def goal(x):
    return WEIGHT @ (x - WISH) ** 2


def limit(x):
    return x @ x - 4


def descend(extra, x):
    """Newton's method for the goal plus a function of the limit."""
    def value(x):
        return goal(x) + extra(limit(x))[0]
    for steps in range(100):
        _, first, second = extra(limit(x))
        out = 2 * x
        slope = 2 * WEIGHT * (x - WISH) + first * out
        bend = BEND + 2 * first * np.eye(2) + second * np.outer(out, out)
        step, share = np.linalg.solve(bend, -slope), 1.0
        if -slope @ step < 1e-12:
            break
        while value(x + share * step) > value(x) + 1e-4 * share * slope @ step:
            share /= 2
        x = x + share * step
    return x, steps


def spring(price, rho):
    def extra(g):
        push = price + rho * g
        if push <= 0:
            return -price**2 / (2 * rho), 0, 0
        return (push**2 - price**2) / (2 * rho), push, rho
    return extra


def fence(mu):
    def extra(g):
        if g >= 0:
            return np.inf, 0, 0
        return -mu * np.log(-g), -mu / g, mu / g**2
    return extra


def show(name, k, x, price, work):
    print(f"{name:8} {k}  ({x[0]:.4f}, {x[1]:.4f})  outside by "
          f"{max(0, limit(x)):.5f}  price {price:.4f}  steps {work}")


for name in ("penalty", "price", "barrier"):
    x, price, work = np.zeros(2), 0.0, 0
    for k in range(1, 6):
        if name == "barrier":
            mu = 10.0 ** (2 - k)
            x, steps = descend(fence(mu), x)
            price = -mu / limit(x)
        else:
            rho = 10.0 ** (k - 2) if name == "penalty" else 1.0
            old = 0.0 if name == "penalty" else price
            x, steps = descend(spring(old, rho), x)
            price = max(0, old + rho * limit(x))
        work += steps
        show(name, k, x, price, work)

x, price = np.zeros(2), 0.0
for k in range(1, 6):  # straight limit, bowl for goal and limit together
    inverse = np.linalg.inv(BEND + 2 * price * np.eye(2))
    slope, out = 2 * WEIGHT * (x - WISH), 2 * x
    pull = limit(x) - out @ inverse @ slope
    price = pull / (out @ inverse @ out) if pull > 0 else 0.0
    x = x - inverse @ (slope + price * out)
    show("models", k, x, price, k)
