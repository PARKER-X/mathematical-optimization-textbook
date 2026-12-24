import pulp

fixed = {"North": 500, "South": 400}
room = {"North": 100, "South": 80}
need = {"Ada": 40, "Bo": 50, "Cy": 30}
cost = {("North", "Ada"): 4, ("North", "Bo"): 6, ("North", "Cy"): 9,
        ("South", "Ada"): 7, ("South", "Bo"): 5, ("South", "Cy"): 3}


def solve(whole, pairs):
    model = pulp.LpProblem("warehouses", pulp.LpMinimize)
    kind = "Binary" if whole else "Continuous"
    is_open = pulp.LpVariable.dicts("open", fixed, 0, 1, cat=kind)
    ship = pulp.LpVariable.dicts("ship", cost, lowBound=0)
    model += (pulp.lpSum(fixed[w] * is_open[w] for w in fixed)
              + pulp.lpSum(cost[r] * ship[r] for r in cost))
    for s in need:
        model += pulp.lpSum(ship[w, s] for w in fixed) == need[s]
    for w in fixed:
        model += (pulp.lpSum(ship[w, s] for s in need)
                  <= room[w] * is_open[w])
    if pairs:  # one more limit for each pair
        for w, s in cost:
            model += ship[w, s] <= need[s] * is_open[w]
    model.solve(pulp.PULP_CBC_CMD(msg=False))
    assert model.status == pulp.LpStatusOptimal
    return (model.objective.value(),
            {w: round(is_open[w].value(), 3) for w in fixed})


print("whole numbers:          ", *solve(whole=True, pairs=True))
print("fractions, short model: ", *solve(whole=False, pairs=False))
print("fractions, longer model:", *solve(whole=False, pairs=True))
