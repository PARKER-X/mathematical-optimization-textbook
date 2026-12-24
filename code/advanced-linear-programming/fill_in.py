import numpy as np


def entries(matrix):
    """Entries of L and U together, eliminating from left to right."""
    U, L = matrix.astype(float), np.eye(len(matrix))
    for k in range(len(U)):
        for i in np.flatnonzero(U[k + 1:, k]) + k + 1:
            L[i, k] = U[i, k] / U[k, k]
            U[i] -= L[i, k] * U[k]
            U[i, k] = 0
    return np.count_nonzero(L) + np.count_nonzero(U) - len(U)


for n in (5, 50, 200):
    B = np.diag(np.arange(2.0, n + 2))
    # One full row and one full column, otherwise only the diagonal
    B[0], B[:, 0] = 1, 1
    B[0, 0] = n
    # The same basis with rows and columns in the opposite order
    last = np.arange(n)[::-1]
    inverse = np.count_nonzero(abs(np.linalg.inv(B)) > 1e-14)
    print(f"n = {n:3}: B has {np.count_nonzero(B):4} entries, "
          f"its inverse {inverse:6}, LU {entries(B):6}, "
          f"LU backwards {entries(B[np.ix_(last, last)]):4}")
