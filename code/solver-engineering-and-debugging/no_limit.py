from bakery import LIMITS, solve

today = LIMITS | {"order for cakes": ({"cakes": 1}, ">=", 25)}
print("yesterday:", *solve(today)[:2])

# Cookies are new. Somebody wrote their profit and forgot the rest.
profit = {"bread": 3, "cakes": 8, "pies": 5, "cookies": 1}
print("today:    ", solve(today, profit)[0])

status, plan, _ = solve(today, profit, box=1_000_000)
print("in a box: ", plan)
print("at the wall:", [p for p, amount in plan.items() if amount > 999_999])
