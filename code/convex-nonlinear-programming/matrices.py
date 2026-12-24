import cvxpy as cp
import numpy as np

# Small enough to do by hand
a, b = cp.Variable(), cp.Variable()
small = cp.Problem(cp.Minimize(4 * a + b), [cp.bmat([[a, 2], [2, b]]) >> 0])
small.solve()
print(f"by hand: a {a.value:.3f}, b {b.value:.3f}, value {small.value:.3f}")

# Correlations of three products, each pair estimated from other weeks
guess = np.array([[1, 0.9, -0.7], [0.9, 1, 0.1], [-0.7, 0.1, 1]])
print("eigenvalues of the guess:", np.linalg.eigvalsh(guess).round(3))
w = np.array([1, -0.9, 0.9])
print("risk of the mix 1, -0.9, 0.9:", round(w @ guess @ w, 3))

C = cp.Variable((3, 3), symmetric=True)
repair = cp.Problem(cp.Minimize(cp.sum_squares(C - guess)),
                    [cp.diag(C) == 1, C >> 0])
repair.solve()
print("closest true correlations:\n", (C.value + 0.0).round(3))
print("eigenvalues now:", np.abs(np.linalg.eigvalsh(C.value).round(3)))
