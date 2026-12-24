import highspy

stock = {"north": 60, "south": 50}
need = {"Ada": 40, "Bo": 30, "Cy": 30}
cost = {("north", "Ada"): 4, ("north", "Bo"): 6, ("north", "Cy"): 9,
        ("south", "Ada"): 5, ("south", "Bo"): 3, ("south", "Cy"): 8}

h = highspy.Highs()
h.setOptionValue("output_flag", False)
ship = {r: h.addVariable(lb=0, obj=cost[r]) for r in cost}
out = {d: h.addConstr(sum(ship[d, s] for s in need) <= stock[d])
       for d in stock}
into = {s: h.addConstr(sum(ship[d, s] for d in stock) >= need[s])
        for s in need}

h.minimize()
assert h.getModelStatus() == highspy.HighsModelStatus.kOptimal
print("cost", h.getObjectiveValue())
print({r: h.val(x) for r, x in ship.items() if h.val(x) > 1e-6})
print({name: h.constrDual(row) for name, row in (out | into).items()})
