import numpy as np
from scipy.optimize import linprog

# Furniture LP: max 40*x1 + 30*x2 s.t. 2*x1 + x2 <= 10, x1 + 2*x2 <= 11
c = np.array([40.0, 30.0])
B = np.array([[2.0, 1.0], [1.0, 2.0]])
b = np.array([10.0, 11.0])

res = linprog(-c, A_ub=B, b_ub=b, bounds=(0, None), method="highs")
B_inv = np.linalg.inv(B)
y_star = c @ B_inv
print(f"x* = {res.x}, Z* = {-res.fun:.2f}, shadow prices y* = {np.round(y_star, 4)}")

# Allowable RHS ranges: B_inv @ (b + delta * e_i) >= 0
for i, name in enumerate(["b1 (Carpentry)", "b2 (Finishing)"]):
    col = B_inv[:, i]
    inc = min((-res.x[r] / col[r] for r in range(2) if col[r] < -1e-12), default=np.inf)
    dec = min((res.x[r] / col[r] for r in range(2) if col[r] > 1e-12), default=np.inf)
    print(f"{name}: [{b[i] - dec:.2f}, {b[i] + inc:.2f}] (dec={dec:.2f}, inc={inc:.2f})")

# Allowable objective ranges: test reduced costs across ALL non-basic columns k in N
# c_bar_k(Delta c_j) = c_k - (c_B + Delta c_j * e_r)^T B_inv a_k <= 0
A_full = np.hstack([B, np.eye(2)])
c_full = np.array([40.0, 30.0, 0.0, 0.0])
B_idx = [0, 1]
N_idx = [2, 3]
c_B = c_full[B_idx]

for r, (j, name) in enumerate(zip(B_idx, ["c1 (Desk)", "c2 (Table)"])):
    inc, dec = np.inf, np.inf
    for k in N_idx:
        a_k = A_full[:, k]
        c_bar_k = c_full[k] - y_star @ a_k
        w_rk = (B_inv @ a_k)[r]
        if w_rk < -1e-12:
            inc = min(inc, c_bar_k / w_rk)
        elif w_rk > 1e-12:
            dec = min(dec, -c_bar_k / w_rk)
    print(f"{name}: [{c_B[r] - dec:.2f}, {c_B[r] + inc:.2f}] (dec={dec:.2f}, inc={inc:.2f})")
