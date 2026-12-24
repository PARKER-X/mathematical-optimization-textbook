import numpy as np

rng = np.random.default_rng(5)
ROWS, COLUMNS = 100_000, 20
X = rng.normal(size=(ROWS, COLUMNS))
truth = rng.normal(size=COLUMNS)
y = X @ truth + rng.normal(0, 1, ROWS)
best = np.linalg.lstsq(X, y, rcond=None)[0]


def error(w):
    return np.linalg.norm(w - best)


def fit(batch, step, passes, shrink=False):
    w, seen, k = np.zeros(COLUMNS), 0, 0
    while seen < passes * ROWS:
        rows = rng.integers(0, ROWS, batch) if batch < ROWS else slice(None)
        rate = step / (1 + k / 200) if shrink else step
        w = w - rate * X[rows].T @ (X[rows] @ w - y[rows]) / batch
        seen, k = seen + batch, k + 1
    return error(w), k


print("rows per step   step size       rows read   steps   distance to best")
for setting in ((ROWS, 0.5, 1), (ROWS, 0.5, 10), (100, 0.1, 0.1),
                (100, 0.1, 1), (100, 0.1, 10), (100, 0.1, 1, True)):
    far, k = fit(*setting)
    batch, step, passes, shrink = (*setting, False)[:4]
    name = f"{step}, shrinking" if shrink else f"{step}"
    print(f"{batch:13,}   {name:14} {int(passes * ROWS):10,} {k:7,}"
          f"{far:19.4f}")
