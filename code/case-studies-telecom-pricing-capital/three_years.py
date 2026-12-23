import highspy
import numpy as np

rng = np.random.default_rng(12)
N, BUDGET = 30, [450, 450, 450]
first = rng.integers(20, 120, N)
second = np.where(rng.random(N) < 0.5, rng.integers(10, 80, N), 0)
worth = ((first + second) * rng.uniform(1.1, 2.2, N)).astype(int)
needs = {int(b): int(a) for a, b in rng.choice(N, (8, 2), replace=False)}
rivals = [tuple(map(int, pair)) for pair in rng.choice(N, (6, 2), replace=False)]
LATER = [1, 0.92, 0.85]


def paid(p, start, year):
    """What project p costs in a year if it begins in `start`"""
    return int(first[p]) if year == start else int(second[p]) if year == start + 1 else 0


def plan(budget):
    """The best start for each project. A fourth budget limits what is left to pay after the three years."""
    h = highspy.Highs()
    h.silent()
    h.setOptionValue("mip_rel_gap", 0.0)
    go = {(p, y): h.addBinary() for p in range(N) for y in range(3)}
    for p in range(N):
        h.addConstr(sum(go[p, y] for y in range(3)) <= 1)
    for year, money in enumerate(budget):
        h.addConstr(sum(paid(p, y, year) * go[p, y] for p, y in go if paid(p, y, year)) <= money)
    for later, base in needs.items():
        for year in range(3):
            h.addConstr(sum(go[later, y] for y in range(year + 1)) <= sum(go[base, y] for y in range(year + 1)))
    for a, b in rivals:
        h.addConstr(sum(go[a, y] + go[b, y] for y in range(3)) <= 1)
    h.maximize(sum(LATER[y] * int(worth[p]) * go[p, y] for p, y in go))
    return {p: y for (p, y) in go if h.val(go[p, y]) > 0.5}


def by_rank(budget):
    """Best value per dollar first, and each project as early as it fits"""
    left, start = list(budget), {}
    for p in map(int, np.argsort(-worth / (first + second), kind="stable")):
        if any(p in pair and (pair[0] in start or pair[1] in start) for pair in rivals):
            continue
        for y in range(3):
            if (p not in needs or start.get(needs[p], 9) <= y) and all(paid(p, y, t) <= left[t] for t in range(len(left))):
                start[p] = y
                left = [money - paid(p, y, t) for t, money in enumerate(left)]
                break
    return start


def report(name, start):
    value = sum(LATER[y] * int(worth[p]) for p, y in start.items())
    print(f"{name}: {len(start)} projects worth {value:,.0f}, still to pay in year four: {sum(paid(p, y, 3) for p, y in start.items())}")
    return value


if __name__ == "__main__":
    print(f"{N} projects ask for {first.sum() + second.sum():,} thousand, and there are {sum(BUDGET):,}")
    report("model, three years", plan(BUDGET))
    fair = [*BUDGET, 100]
    ranked, best = report("by rank, 100 for year four", by_rank(fair)), report("model, 100 for year four", plan(fair))
    print(f"the model finds {best / ranked - 1:.1%} more than the ranking")
