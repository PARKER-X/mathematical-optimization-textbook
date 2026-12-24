import pulp

from town import SHOPS, SITES, fixed, need, room, trip


def solve(**options):
    model = pulp.LpProblem("town", pulp.LpMinimize)
    is_open = pulp.LpVariable.dicts("open", SITES, cat="Binary")
    share = pulp.LpVariable.dicts("share", (SITES, SHOPS), 0, 1)
    model += (
        pulp.lpSum(fixed[w] * is_open[w] for w in SITES)
        + pulp.lpSum(trip[w][s] * share[w][s] for w in SITES for s in SHOPS))
    for s in SHOPS:
        model += pulp.lpSum(share[w][s] for w in SITES) == 1
    for w in SITES:
        model += (pulp.lpSum(need[s] * share[w][s] for s in SHOPS)
                  <= room[w] * is_open[w])
    model.solve(pulp.PULP_CBC_CMD(msg=False, **options))
    print(options, "|", pulp.LpStatus[model.status], "|",
          pulp.LpSolution[model.sol_status], "|",
          round(model.objective.value(), 1))


solve(gapRel=0.3)
solve(maxNodes=0)
solve()
