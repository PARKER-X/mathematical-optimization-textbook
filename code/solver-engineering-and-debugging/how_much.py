from bakery import LIMITS, solve

status, plan, broken = solve(LIMITS, soft=True)
print("break as little as possible:", broken)
print("with this plan:", plan)

# How much would each limit have to give alone?
for name in ("oven minutes", "order for bread", "order for cakes"):
    row, sense, rhs = LIMITS[name]
    others = {n: limit for n, limit in LIMITS.items() if n != name}
    goal = {p: -row.get(p, 0) if sense == "<=" else row.get(p, 0)
            for p in ("bread", "cakes", "pies")}
    _, best, _ = solve(others, profit=goal)
    reached = sum(a * best[p] for p, a in row.items())
    print(f"{name}: {rhs} would have to be {reached:g}")
