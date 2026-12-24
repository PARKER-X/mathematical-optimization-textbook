from math import log

from scipy.optimize import minimize

# New customers from x thousand USD a month: top * ln(1 + x / scale)
channels = {"search": (90, 2), "social": (60, 1),
            "print": (40, 4), "events": (50, 8)}
BUDGET = 20


def customers(plan):
    pairs = zip(plan, channels.values())
    return sum(top * log(1 + x / scale) for x, (top, scale) in pairs)


# Our own way: always give the next 100 USD where they bring most
plan = [0.0] * 4
for _ in range(BUDGET * 10):
    options = [plan[:i] + [plan[i] + 0.1] + plan[i + 1:] for i in range(4)]
    plan = max(options, key=customers)

# The library: a method for smooth functions with limits
found = minimize(lambda x: -customers(x), [5] * 4, bounds=[(0, BUDGET)] * 4,
                 constraints={"type": "ineq", "fun": lambda x: BUDGET - sum(x)})

print("            100 USD at a time   library   next 100 USD bring")
for i, (name, (top, scale)) in enumerate(channels.items()):
    more = 0.1 * top / (scale + plan[i])
    print(f"{name:10} {plan[i]:16.1f} {found.x[i]:11.2f} {more:15.2f}")
print(f"{'customers':10} {customers(plan):16.2f} {-found.fun:11.2f}")
for name, i in (("all search", 0), ("all social", 1)):
    print(f"{name:10} {customers([BUDGET * (k == i) for k in range(4)]):16.2f}")
