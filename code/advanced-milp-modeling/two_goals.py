import highspy

# Repair jobs: hours, and km for each of three technicians with 8 hours
hours = [3, 2, 4, 3, 5, 2, 3, 4, 2]
km = [[12, 40, 31], [25, 14, 38], [33, 18, 9], [21, 35, 16], [58, 49, 57],
      [30, 11, 22], [17, 26, 13], [56, 47, 61], [19, 24, 10]]

h = highspy.Highs()
h.silent()
h.setOptionValue("threads", 1)
does = [[h.addBinary() for _ in range(3)] for _ in hours]
for row in does:
    h.addConstr(sum(row) <= 1)
for t in range(3):
    h.addConstr(sum(n * row[t] for n, row in zip(hours, does)) <= 8)
undone = len(hours) - sum(sum(row) for row in does)
way = sum(d * one for ds, row in zip(km, does) for d, one in zip(ds, row))


def show(name):
    left = [i + 1 for i, row in enumerate(does) if sum(map(h.val, row)) < 0.5]
    print(f"{name:26} km {h.val(way):4.0f}   jobs not done: {left}")


for weight in (20, 40, 60):
    h.minimize(weight * undone + way)
    show(f"one sum, weight {weight}")

h.minimize(undone)
show("only the first goal")
h.addConstr(undone <= round(h.getObjectiveValue()))
h.minimize(way)
show("then the second goal")
