import numpy as np


def room(v, dv):
    """The part of a step after which every number is still above zero."""
    falls = dv < 0
    return min(1.0, 0.95 * min(-v[falls] / dv[falls], default=2.0))


def interior_point(A, b, c, shrink=0.2, tolerance=1e-8):
    """minimize c x with A x = b and x >= 0, by Newton steps to the path."""
    m, n = A.shape
    x, y, s = np.ones(n) * b.max(), np.zeros(m), np.ones(n) * abs(c).max()
    history = []
    while True:
        gap = x @ s
        history.append((x.copy(), gap))
        missing, wrong = b - A @ x, c - A.T @ y - s
        errors = [gap, abs(missing).max(), abs(wrong).max()]
        if max(errors) < tolerance:
            return x, y, history
        target = shrink * gap / n - x * s
        # The three groups of Newton equations, reduced to one for dy
        weights = x / s
        right = missing + A @ (weights * wrong - target / s)
        dy = np.linalg.solve((A * weights) @ A.T, right)
        ds = wrong - A.T @ dy
        dx = target / s - weights * ds
        p, d = room(x, dx), room(s, ds)
        x, y, s = x + p * dx, y + d * dy, s + d * ds


A = np.array([[2.0, 1, 1, 0], [1, 2, 0, 1]])
b, c = np.array([100.0, 80]), np.array([-40.0, -50, 0, 0])
x, y, history = interior_point(A, b, c)
print("step   valves     pumps        gap")
for step, (point, gap) in enumerate(history):
    print(f"{step:4} {point[0]:8.4f}  {point[1]:8.4f}  {gap:9.2e}")
print("prices", (-y).round(4))

rng = np.random.default_rng(3)
for m in (20, 80, 320):
    A = rng.integers(0, 5, (m, 2 * m)) + np.eye(m, 2 * m)
    A = np.hstack([A, np.eye(m)])
    c = np.concatenate([-rng.integers(5, 40, 2 * m), np.zeros(m)]).astype(float)
    b = rng.integers(50, 200, m).astype(float)
    steps = len(interior_point(A, b, c)[2]) - 1
    print(f"{m:3} rows, {3 * m:3} columns: {steps} steps")
