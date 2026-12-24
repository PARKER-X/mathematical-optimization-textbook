import numpy as np


def interior_point(A, b, c, shrink=0.2, tolerance=1e-8):
    """minimize c x with A x = b and x >= 0, by Newton steps toward the central path."""
    m, n = A.shape
    x, y, s = np.ones(n) * b.max(), np.zeros(m), np.ones(n) * abs(c).max()
    history = []
    while True:
        gap = x @ s
        history.append((x.copy(), gap))
        missing, wrong = b - A @ x, c - A.T @ y - s
        if gap < tolerance and abs(missing).max() < tolerance and abs(wrong).max() < tolerance:
            return x, y, history
        target = shrink * gap / n - x * s
        # The three groups of Newton equations, reduced to one small system for the change of y
        weights = x / s
        dy = np.linalg.solve((A * weights) @ A.T, missing + A @ (weights * wrong - target / s))
        ds = wrong - A.T @ dy
        dx = target / s - weights * ds
        keep = lambda v, dv: min(1.0, 0.95 * min(-v[dv < 0] / dv[dv < 0], default=2.0))  # stay above zero
        x, y, s = x + keep(x, dx) * dx, y + keep(s, ds) * dy, s + keep(s, ds) * ds


A = np.array([[2.0, 1, 1, 0], [1, 2, 0, 1]])
x, y, history = interior_point(A, np.array([100.0, 80]), np.array([-40.0, -50, 0, 0]))
print("step   valves     pumps        gap")
for step, (point, gap) in enumerate(history):
    print(f"{step:4} {point[0]:8.4f}  {point[1]:8.4f}  {gap:9.2e}")
print("prices", (-y).round(4))

rng = np.random.default_rng(3)
for m in (20, 80, 320):
    A = np.hstack([rng.integers(0, 5, (m, 2 * m)) + np.eye(m, 2 * m), np.eye(m)])
    c = np.concatenate([-rng.integers(5, 40, 2 * m), np.zeros(m)]).astype(float)
    print(f"{m:3} rows, {3 * m:3} columns: {len(interior_point(A, rng.integers(50, 200, m).astype(float), c)[2]) - 1} steps")
