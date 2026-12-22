import numpy as np
from scipy.optimize import linprog, milp, LinearConstraint, Bounds

W = 100
widths = np.array([45, 36, 31], dtype=float)
demands = np.array([97, 610, 395], dtype=float)

# Start with pure single-width identity patterns
patterns = [[int(W // w) if j == i else 0 for j in range(len(widths))] for i, w in enumerate(widths)]

for it in range(25):
    A = np.array(patterns).T  # shape: (m_items, n_patterns)
    c = np.ones(A.shape[1])
    # Solve RMP as LP: min sum(x_p) s.t. -A x <= -demands
    res = linprog(c, A_ub=-A, b_ub=-demands, bounds=(0, None), method="highs")
    duals = -res.ineqlin.marginals  # pi_i >= 0

    # Pricing Subproblem: max duals @ a  s.t.  widths @ a <= W, a integer >= 0
    price = milp(
        c=-duals,
        integrality=np.ones(len(widths)),
        bounds=Bounds(0, np.floor(W / widths)),
        constraints=LinearConstraint(widths.reshape(1, -1), -np.inf, W),
    )
    reduced_cost = 1.0 + price.fun  # 1 - sum(pi_i * a_i)
    if reduced_cost >= -1e-7:
        print(f"Converged in {it} pricing rounds! LP Rolls = {res.fun:.2f}")
        break
    new_pat = [int(round(v)) for v in price.x]
    patterns.append(new_pat)
    print(f"Iter {it}: added pattern {new_pat}, reduced_cost = {reduced_cost:.4f}")
