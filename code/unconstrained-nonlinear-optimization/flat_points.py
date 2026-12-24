import numpy as np


def f(x, y):
    return x**4 - 4 * x**2 + x + (y - x / 2) ** 2


def gradient(p):
    x, y = p
    return np.array([4 * x**3 - 8 * x + 1 - (y - x / 2), 2 * (y - x / 2)])


def hessian(p):
    return np.array([[12 * p[0] ** 2 - 7.5, -1], [-1, 2]])


# Newton's method from many starts finds every place with slope zero
found = set()
for start in np.random.default_rng(0).uniform(-3, 3, (40, 2)):
    p = start
    for _ in range(50):
        p = p - np.linalg.solve(hessian(p), gradient(p))
    if np.linalg.norm(gradient(p)) < 1e-9:
        found.add(tuple(np.round(p, 4) + 0.0))

for p in sorted(found):
    bends = np.linalg.eigvalsh(hessian(p))
    kind = ("lowest point nearby" if bends[0] > 0 else
            "highest point nearby" if bends[1] < 0 else "saddle")
    print(f"({p[0]:7.4f}, {p[1]:7.4f})  value {f(*p):7.4f}  "
          f"bends {bends[0]:6.2f} and {bends[1]:5.2f}  {kind}")
