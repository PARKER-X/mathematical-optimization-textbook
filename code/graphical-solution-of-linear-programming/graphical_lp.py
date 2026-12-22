from scipy.optimize import linprog

# SciPy minimizes c @ x subject to A_ub @ x <= b_ub, x >= 0.
# For maximization, negate c and negate res.fun.

# 1. Optimal LP (the furniture workshop): max 40*x1 + 30*x2
res_opt = linprog(
    c=[-40, -30],
    A_ub=[[2, 1], [1, 2]],
    b_ub=[10, 11],
    bounds=(0, None),
    method="highs",
)
print(f"Optimal:   status={res_opt.status}, x*={res_opt.x}, Z*={-res_opt.fun:.2f}")

# 2. Infeasible LP (constraints that contradict each other): x1 + x2 <= 4 and 2*x1 + 2*x2 >= 12
res_inf = linprog(
    c=[-3, -2],
    A_ub=[[1, 1], [-2, -2]],
    b_ub=[4, -12],
    bounds=(0, None),
    method="highs",
)
print(f"Infeasible: status={res_inf.status} ({res_inf.message})")

# 3. Unbounded LP (profit can grow forever): max 2*x1 + 3*x2 s.t. -x1+x2<=2, x1-2*x2<=2
res_unb = linprog(
    c=[-2, -3],
    A_ub=[[-1, 1], [1, -2]],
    b_ub=[2, 2],
    bounds=(0, None),
    method="highs",
)
print(f"Unbounded:  status={res_unb.status} ({res_unb.message})")
