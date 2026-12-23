from itertools import product

COST, WORTH = [40, 35, 30, 50, 25], [75, 65, 60, 95, 45]


def allowed(start):
    p1, p2, p3, p4, p5 = start
    return p3 <= p1 and p2 + p4 <= 1


def total(numbers, start):
    return sum(n for n, yes in zip(numbers, start) if yes)


lists = [start for start in product([0, 1], repeat=5) if allowed(start)]
print(f"{len(lists)} of 32 lists follow the two rules")

last = None
for budget in range(60, 151, 5):
    best = max((s for s in lists if total(COST, s) <= budget), key=lambda s: total(WORTH, s))
    if best != last:
        names = ", ".join(f"P{i + 1}" for i in range(5) if best[i])
        print(f"from {budget:3} thousand: worth {total(WORTH, best)}, {names}")
    last = best
