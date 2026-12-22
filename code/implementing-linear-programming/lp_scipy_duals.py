from scipy.optimize import linprog

res = linprog([-40, -50], A_ub=[[2, 1], [1, 2]], b_ub=[100, 80], method="highs")
if not res.success:
    raise RuntimeError(f"SciPy HiGHS failed (status={res.status}): {res.message}")

print("Success:", res.success, "x*:", res.x)
# Since SciPy minimizes -40x1 - 50x2, negate marginals to get max-profit shadow prices:
print("Shadow prices (Machining, Assembly):", -res.ineqlin.marginals)
print("Slacks:", res.slack)
