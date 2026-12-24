import pulp

TRAYS = [0, 3, 5, 2, 0, 0, 0, 4, 6, 6, 1, 0]  # needed in each hour
#        trays, USD an hour, USD a start, hours on, hours off (at least)
OVENS = {"large": (6, 20, 30, 3, 2), "small": (3, 12, 5, 2, 1)}
HOURS = range(len(TRAYS))


def plan(with_times):
    model = pulp.LpProblem("ovens", pulp.LpMinimize)
    keys = [(oven, t) for oven in OVENS for t in HOURS]
    on = pulp.LpVariable.dicts("on", keys, cat="Binary")
    start = pulp.LpVariable.dicts("start", keys, cat="Binary")
    model += pulp.lpSum(OVENS[o][1] * on[o, t] + OVENS[o][2] * start[o, t]
                        for o, t in keys)
    for t in HOURS:
        model += pulp.lpSum(OVENS[o][0] * on[o, t] for o in OVENS) >= TRAYS[t]
    for o, t in keys:
        before = on[o, t - 1] if t else 0
        model += start[o, t] >= on[o, t] - before
        if with_times:
            stay_on, stay_off = OVENS[o][3:]
            # Started within the last hours: it must still be on.
            model += pulp.lpSum(start[o, s] for s in HOURS
                                if t - stay_on < s <= t) <= on[o, t]
            # Started within the last hours: it was off before them.
            if t >= stay_off:
                model += pulp.lpSum(start[o, s] for s in HOURS
                                    if t - stay_off < s <= t
                                    ) <= 1 - on[o, t - stay_off]
    model.solve(pulp.PULP_CBC_CMD(msg=False))
    print(pulp.LpStatus[model.status], round(pulp.value(model.objective)))
    for o in OVENS:
        print(f"  {o:6}", "".join("#" if on[o, t].value() > 0.5 else "."
                                  for t in HOURS))


print("trays   ", "".join(map(str, TRAYS)))
plan(with_times=False)
plan(with_times=True)
