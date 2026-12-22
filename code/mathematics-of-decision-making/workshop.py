from scipy.optimize import linprog

res = linprog(
    c=[-40, -50],
    A_ub=[[2, 1], [1, 2]],
    b_ub=[100, 80],
    bounds=[(0, None), (0, None)],
    method="highs",
)
print("Optimal (Valves, Pumps):", res.x, "Max Profit:", -res.fun)
