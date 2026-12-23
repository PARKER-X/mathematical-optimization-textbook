margin = [40, 50, 75]
fee = [200, 150, 450]
least, most = [10, 10, 5], [45, 40, 25]
hours = {"CNC": 120, "heat treatment": 90, "assembly": 100}
per_piece = {"CNC": [2, 1, 3], "heat treatment": [1, 1.5, 2], "assembly": [1, 2, 2.5]}
per_setup = {"CNC": [4, 3, 6], "heat treatment": [1, 1, 2], "assembly": [1, 1, 2]}


def fits(plan):
    return all(
        sum(per_piece[m][p] * n + per_setup[m][p] * (n > 0) for p, n in enumerate(plan)) <= hours[m]
        for m in hours
    )


def money(plan):
    return sum(margin[p] * n - fee[p] * (n > 0) for p, n in enumerate(plan))


# A product makes nothing, or a batch that sales accepts
batches = [[0, *range(least[p], most[p] + 1)] for p in range(3)]
plans = [(v, p, m) for v in batches[0] for p in batches[1] for m in batches[2]]
possible = sorted((plan for plan in plans if fits(plan)), key=money, reverse=True)
print(len(plans), "plans, of which", len(possible), "fit into the week")
for plan in possible[:3]:
    print(f"  {plan}: {money(plan):,} USD")

print("The best plan for each choice of products:")
for runs in sorted({tuple(n > 0 for n in plan) for plan in possible}):
    best = next(plan for plan in possible if tuple(n > 0 for n in plan) == runs)
    names = [name for name, on in zip(["valves", "pumps", "manifolds"], runs) if on]
    print(f"  {' + '.join(names) or 'nothing':28} {str(best):13} {money(best):6,} USD")
