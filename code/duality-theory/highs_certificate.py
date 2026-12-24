import highspy

model = highspy.Highs()
model.silent()
valves, pumps = model.addVariable(lb=0), model.addVariable(lb=0)
limits = {
    "machining": 2 * valves + pumps <= 100,
    "assembly": valves + 2 * pumps <= 80,
    "valves ordered": valves >= 30,
    "pumps ordered": pumps >= 30,
}
for limit in limits.values():
    model.addConstr(limit)

# Presolve would notice the contradiction before the simplex method finds the multipliers
model.setOptionValue("presolve", "off")
model.maximize(40 * valves + 50 * pumps)
print(model.modelStatusToString(model.getModelStatus()))

_, found, ray = model.getDualRay()
print("multipliers found:", found)
for name, value in zip(limits, ray):
    print(f"{name:15} {value + 0:4.1f}")
