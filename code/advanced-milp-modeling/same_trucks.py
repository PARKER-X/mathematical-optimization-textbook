import highspy

# Repairs in minutes for equal teams. How early can all teams go home?
jobs = [97, 91, 83, 79, 73, 71, 67, 61, 59, 53, 47]
TEAMS = 4


def solve(order, detect):
    h = highspy.Highs()
    h.silent()
    h.setOptionValue("threads", 1)
    h.setOptionValue("mip_detect_symmetry", detect)
    end = h.addVariable()
    does = [[h.addBinary() for _ in range(TEAMS)] for _ in jobs]
    for row in does:
        h.addConstr(sum(row) == 1)
    for t in range(TEAMS):
        h.addConstr(sum(m * row[t] for m, row in zip(jobs, does)) <= end)
    if order:  # team t starts only after team t - 1 has a job on the list
        for i, row in enumerate(does):
            for t in range(1, TEAMS):
                if t > i:
                    h.addConstr(row[t] <= 0)
                else:
                    before = sum(does[k][t - 1] for k in range(i))
                    h.addConstr(row[t] <= before)
    h.minimize(end)
    return h.getObjectiveValue(), h.getInfo().mip_node_count


print("                               minutes   boxes")
for order in (False, True):
    for detect in (False, True):
        best, boxes = solve(order, detect)
        ours = "names in order" if order else "names free"
        looks = "solver looks" if detect else "not looking"
        print(f"{ours:15} {looks:14} {best:7.0f} {boxes:7}")
