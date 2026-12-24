import pulp

DEMAND = [20, 60, 10, 50, 70, 15]
SETUP, KEEP = 80, 1
WEEKS = range(len(DEMAND))


def with_stock(limit):
    """Amounts made and kept. A setup allows up to limit(t) units."""
    model = pulp.LpProblem("stock", pulp.LpMinimize)
    make = pulp.LpVariable.dicts("make", WEEKS, lowBound=0)
    kept = pulp.LpVariable.dicts("kept", WEEKS, lowBound=0)
    setup = pulp.LpVariable.dicts("setup", WEEKS, 0, 1)
    model += pulp.lpSum(SETUP * setup[t] + KEEP * kept[t] for t in WEEKS)
    for t in WEEKS:
        before = kept[t - 1] if t else 0
        model += before + make[t] == DEMAND[t] + kept[t]
        model += make[t] <= limit(t) * setup[t]
    return model


def with_shares():
    """share[t, k]: the part of week k's demand that is made in week t."""
    model = pulp.LpProblem("shares", pulp.LpMinimize)
    pairs = [(t, k) for k in WEEKS for t in range(k + 1)]
    share = pulp.LpVariable.dicts("share", pairs, lowBound=0)
    setup = pulp.LpVariable.dicts("setup", WEEKS, 0, 1)
    model += (pulp.lpSum(SETUP * setup[t] for t in WEEKS)
              + pulp.lpSum(KEEP * (k - t) * DEMAND[k] * share[t, k]
                           for t, k in pairs))
    for k in WEEKS:
        model += pulp.lpSum(share[t, k] for t in range(k + 1)) == 1
    for t, k in pairs:
        model += share[t, k] <= setup[t]
    return model


for name, model in {
    "M = 1000": with_stock(lambda t: 1000),
    "M = all demand": with_stock(lambda t: sum(DEMAND)),
    "M = demand to come": with_stock(lambda t: sum(DEMAND[t:])),
    "shares": with_shares(),
}.items():
    model.solve(pulp.PULP_CBC_CMD(msg=False))
    print(f"{name:18} {len(model.variables()):3} variables,"
          f" bound {pulp.value(model.objective):6.2f}")
