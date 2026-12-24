from scipy.optimize import linprog

# linprog minimizes, so the profits get a minus sign.
# A limit with >= is multiplied by -1 and becomes one with <=.
HOURS = [[2, 1], [1, 2]], [100, 80]
CASES = {
    "the week as planned": HOURS,
    "30 of each promised": (HOURS[0] + [[-1, 0], [0, -1]],
                            HOURS[1] + [-30, -30]),
    "a minus by mistake": ([[2, -1], [1, 2]], [100, 80]),
    "and no assembly row": ([[2, -1]], [100]),
}

for name, (rows, limits) in CASES.items():
    answer = linprog([-40, -50], A_ub=rows, b_ub=limits, method="highs")
    print(f"{name:20} status {answer.status}", end="  ")
    if answer.status == 0:
        plan = [round(float(amount), 2) for amount in answer.x]
        print(f"plan {plan}, profit {-answer.fun:,.2f}")
    else:
        print({2: "infeasible", 3: "unbounded"}[answer.status])
