from scipy.optimize import linprog

c, A = [40, 50], [[2, 1], [1, 2]]


def solve(machining, assembly):
    cost = [-one for one in c]
    limits = [machining, assembly]
    return linprog(cost, A_ub=A, b_ub=limits, method="highs")


def profit(machining, assembly):
    return -solve(machining, assembly).fun


for assembly in (80, 200):
    result = solve(100, assembly)
    here = profit(100, assembly)
    print(f"{assembly} assembly hours, plan {result.x + 0.0}, profit {here:g}")
    print(f"  the solver's price of an hour: {-result.ineqlin.marginals[1]:g}")
    more = profit(100, assembly + 1) - here
    less = here - profit(100, assembly - 1)
    print(f"  one hour more brings {more:.2f}, "
          f"one hour less costs {less:.2f}\n")
