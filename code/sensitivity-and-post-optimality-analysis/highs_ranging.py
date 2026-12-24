import highspy

h = highspy.Highs()
h.silent()
valves, pumps = h.addVariable(name="valves"), h.addVariable(name="pumps")
limits = {
    "machining": h.addConstr(2 * valves + pumps <= 100),
    "assembly": h.addConstr(valves + 2 * pumps <= 80),
}
h.maximize(40 * valves + 50 * pumps)

status, ranging = h.getRanging()
prices = h.getSolution().row_dual
print(status.name, "profit", h.getObjectiveValue())
for i, name in enumerate(limits):
    low, high = ranging.row_bound_dn.value_[i], ranging.row_bound_up.value_[i]
    print(f"{name:10} price {prices[i]:g}, "
          f"holds from {low:g} to {high:g} hours")
for j, name in enumerate(["valves", "pumps"]):
    low, high = ranging.col_cost_dn.value_[j], ranging.col_cost_up.value_[j]
    print(f"{name:10} same plan while the profit is "
          f"from {low:g} to {high:g} USD")
