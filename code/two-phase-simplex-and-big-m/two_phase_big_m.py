import numpy as np

def simplex_min(c, A, b, basis):
    """Minimal tableau Simplex for min c^T x s.t. Ax = b, x >= 0."""
    m, n = A.shape
    basis = list(basis)
    tab = np.zeros((m + 1, n + 1), dtype=float)
    tab[1:, :n] = A
    tab[1:, -1] = b
    tab[0, :n] = -c  # R0: Z - c^T x = 0 (stores -c_bar_j)
    for r, col in enumerate(basis):
        tab[0] -= tab[0, col] * tab[r + 1]  # price out basic variables

    while np.max(tab[0, :-1]) > 1e-9:
        enter = int(np.argmax(tab[0, :-1]))
        col = tab[1:, enter]
        ratios = np.where(col > 1e-12, tab[1:, -1] / col, np.inf)
        leave_row = int(np.argmin(ratios)) + 1
        tab[leave_row] /= tab[leave_row, enter]
        for r in range(m + 1):
            if r != leave_row:
                tab[r] -= tab[r, enter] * tab[leave_row]
        basis[leave_row - 1] = enter

    x = np.zeros(n)
    for r, col in enumerate(basis):
        x[col] = tab[r + 1, -1]
    return x, float(tab[0, -1]), basis

def prepare_phase2(A, b, basis, n_orig):
    """Drop or pivot out zero-valued artificials (>= n_orig) before Phase II."""
    R = np.linalg.solve(A[:, basis], A[:, :n_orig])
    rhs = np.linalg.solve(A[:, basis], b)
    basis = list(basis)
    keep_rows = []
    for r, col in enumerate(basis):
        if col < n_orig:
            keep_rows.append(r)
        else:
            # Degenerate Phase I: artificial stayed basic at 0 -> pivot in original col
            candidates = [j for j in range(n_orig) if abs(R[r, j]) > 1e-9]
            if candidates:
                enter = candidates[0]
                piv = R[r, enter]
                R[r] /= piv
                rhs[r] /= piv
                for k in range(len(basis)):
                    if k != r:
                        factor = R[k, enter]
                        R[k] -= factor * R[r]
                        rhs[k] -= factor * rhs[r]
                basis[r] = enter
                keep_rows.append(r)
            # If row r is all zeros in R[:, :n_orig], the row is redundant -> drop it
    return R[keep_rows], rhs[keep_rows], [basis[r] for r in keep_rows]

# Columns: [x1, x2, e1, a1, a2]
A = np.array([[1.0, 1.0, -1.0, 1.0, 0.0],
              [2.0, 1.0,  0.0, 0.0, 1.0]])
b = np.array([4.0, 6.0])

# --- Method 1: Two-Phase Simplex ---
c_phase1 = np.array([0.0, 0.0, 0.0, 1.0, 1.0])
x_p1, w_star, basis = simplex_min(c_phase1, A, b, basis=[3, 4])
print(f"Phase I:  W*={w_star:.4f}, BFS(x1,x2,e1)={x_p1[:3]}")

if w_star > 1e-7:
    raise ValueError("Original LP is infeasible!")
A_p2, b_p2, basis_p2 = prepare_phase2(A, b, basis, n_orig=3)
c_phase2 = np.array([5.0, 2.0, 0.0])
x_p2, z_star, _ = simplex_min(c_phase2, A_p2, b_p2, basis=basis_p2)
print(f"Phase II: Z*={z_star:.4f}, x*={x_p2[:2]}")

# --- Method 2: Big-M (M = 100) ---
M = 100.0
c_bigm = np.array([5.0, 2.0, 0.0, M, M])
x_bm, z_bm, _ = simplex_min(c_bigm, A, b, basis=[3, 4])
print(f"Big-M:    Z*={z_bm:.4f}, x*={x_bm[:2]}, a={x_bm[3:]}")
