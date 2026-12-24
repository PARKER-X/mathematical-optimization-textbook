import numpy as np
from scipy.optimize import linprog

PROFIT = np.array([3, 8, 5])  # bread, cakes, pies
DAY = {"oven": 240, "flour": 150, "staff": 200, "shelf": 120,
       "bread": 50, "cakes": 25, "pies": 30}


def plan(day, bug=None):
    """The model. A bug can be switched on to see who finds it."""
    rows = np.array([[2, 4, 3], [1, 2, 1], [1, 3, 2], [1, 1, 1],
                     [-1, 0, 0], [0, -1, 0], [0, 0, 1]], dtype=float)
    right = np.array([day["oven"], day["flour"], day["staff"], day["shelf"],
                      -day["bread"], -day["cakes"], day["pies"]], dtype=float)
    if bug == "order turned around":
        rows[4], right[4] = -rows[4], -right[4]
    if bug == "pies bake too fast":
        rows[0, 2] = 2
    if bug == "shelf forgotten":
        rows, right = np.delete(rows, 3, 0), np.delete(right, 3)
    if bug == "flour in grams":
        right[1] *= 1000
    result = linprog(-PROFIT, A_ub=rows, b_ub=right)
    return result.x if result.success else None


def profit(day, bug):
    x = plan(day, bug)
    return -np.inf if x is None else PROFIT @ x


def keeps_the_rules(day, bug):
    """The rules once more, written from the words of the bakers."""
    x = plan(day, bug)
    if x is None:
        return True
    bread, cakes, pies = x
    slack = [day["oven"] - 2 * bread - 4 * cakes - 3 * pies,
             day["flour"] - bread - 2 * cakes - pies,
             day["staff"] - bread - 3 * cakes - 2 * pies,
             day["shelf"] - bread - cakes - pies,
             bread - day["bread"], cakes - day["cakes"], day["pies"] - pies]
    return min(slack) > -1e-6


def makes_sense(day, bug):
    """A larger order never earns more. More of the rest never less."""
    now = profit(day, bug)
    for name in day:
        more = profit(day | {name: day[name] * 1.3 + 5}, bug)
        if name in ("bread", "cakes") and more > now + 1e-6:
            return False
        if name not in ("bread", "cakes") and more < now - 1e-6:
            return False
    return True


rng = np.random.default_rng(0)
days = [{name: int(rng.integers(amount // 3, 2 * amount))
         for name, amount in DAY.items()} for _ in range(40)]
# 12 oven minutes and no orders: 3 cakes, so 24
tiny = DAY | {"oven": 12, "bread": 0, "cakes": 0}

print(f"{'':22}tiny  normal day  40 days  direction")
for bug in (None, "order turned around", "pies bake too fast",
            "shelf forgotten", "flour in grams"):
    results = [abs(profit(tiny, bug) - 24) < 1e-6,
               keeps_the_rules(DAY, bug),
               all(keeps_the_rules(day, bug) for day in days),
               all(makes_sense(day, bug) for day in days)]
    marks = ["ok" if fine else "FOUND" for fine in results]
    print("{:22}{:6}{:12}{:9}{}".format(bug or "no bug", *marks))
