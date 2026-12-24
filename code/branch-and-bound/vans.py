from math import ceil, floor, inf

from scipy.optimize import linprog

# Maximize 5 x1 + 4 x2 with whole numbers
goal = [5, 4]
A, b = [[1, 1], [2, 1]], [4.5, 7.2]

best, best_plan = -inf, None
waiting = [("start", [(0, None), (0, None)])]

while waiting:
    name, limits = waiting.pop()
    lp = linprog([-g for g in goal], A_ub=A, b_ub=b, bounds=limits)
    if lp.status == 2:  # no plan at all
        print(f"{name:9} nothing is allowed here")
        continue
    bound, plan = -lp.fun, [round(v, 6) for v in lp.x]
    text = f"{name:9} bound {bound:5.2f} at ({plan[0]:.2f}, {plan[1]:.2f})"
    if bound <= best + 1e-6:
        print(text, "-> cannot beat", best)
        continue
    broken = [j for j, v in enumerate(plan) if v != round(v)]
    if not broken:
        best, best_plan = round(bound, 6), plan
        print(text, "-> new best plan")
        continue
    print(text, "-> split")
    j = max(broken, key=lambda j: min(plan[j] % 1, 1 - plan[j] % 1))
    low, high = limits[j]
    down, up = list(limits), list(limits)
    down[j], up[j] = (low, floor(plan[j])), (ceil(plan[j]), high)
    waiting += [(f"x{j + 1} >= {up[j][0]}", up), (f"x{j + 1} <= {down[j][1]}", down)]

print("Best plan", [int(v) for v in best_plan], "with", best)
