from scipy.optimize import linprog

c, A = [40, 50], [[2, 1], [1, 2]]


def profit(machining, assembly):
    return -linprog([-one for one in c], A_ub=A, b_ub=[machining, assembly], method="highs").fun


for assembly in (80, 200):
    result = linprog([-one for one in c], A_ub=A, b_ub=[100, assembly], method="highs")
    here = profit(100, assembly)
    print(f"{assembly} assembly hours, plan {result.x + 0.0}, profit {here:g}")
    print(f"  the solver's price of an hour: {-result.ineqlin.marginals[1]:g}")
    more, less = profit(100, assembly + 1) - here, here - profit(100, assembly - 1)
    print(f"  one hour more brings {more:.2f}, one hour less costs {less:.2f}\n")
