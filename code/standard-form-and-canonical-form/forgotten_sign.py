from scipy.optimize import linprog

# Valves, pumps and machining hours rented in.
# An hour now costs 12 USD, in or out.
problem = dict(
    c=[-40, -50, 12],
    A_eq=[[2, 1, -1]], b_eq=[100],
    A_ub=[[1, 2, 0]], b_ub=[80],
)

for text, bounds in [
    ("bounds forgotten", (0, None)),  # what SciPy assumes if you say nothing
    ("bounds stated   ", [(0, None), (10, None), (None, None)]),
]:
    answer = linprog(**problem, bounds=bounds, method="highs")
    status = answer.message.split("(")[0]
    plan = [float(v) for v in answer.x + 0.0]
    print(text)
    print("  ", status, plan, "profit", -answer.fun)
