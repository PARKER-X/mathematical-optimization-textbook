import highspy

model = highspy.Highs()
model.silent()
products = {"valves": 40, "pumps": 50, "manifolds": 60}
x = {name: model.addVariable(lb=0, name=name) for name in products}
limits = {
    "machining": 2 * x["valves"] + x["pumps"] + 2 * x["manifolds"] <= 100,
    "assembly": x["valves"] + 2 * x["pumps"] + 2 * x["manifolds"] <= 80,
    "test bench": x["valves"] + x["manifolds"] <= 30,
}
for limit in limits.values():
    model.addConstr(limit)

# As in the worked example: the primal simplex method on the model as written
model.setOptionValue("solver", "simplex")
model.setOptionValue("simplex_strategy", 4)
model.setOptionValue("presolve", "off")
model.maximize(sum(profit * x[name] for name, profit in products.items()))

solution, info, basis = model.getSolution(), model.getInfo(), model.getBasis()
print(model.modelStatusToString(model.getModelStatus()), "after",
      info.simplex_iteration_count, "iterations")
print("profit", info.objective_function_value)


def status(value):
    return model.basisStatusToString(value)


for j, name in enumerate(products):
    value, reduced = solution.col_value[j], solution.col_dual[j] + 0
    print(f"{name:10}  value {value:5.1f}  reduced cost {reduced:5.1f}  "
          f"{status(basis.col_status[j])}")
for i, name in enumerate(limits):
    used, price = solution.row_value[i], solution.row_dual[i] + 0
    print(f"{name:10}  used  {used:5.1f}  price        {price:5.1f}  "
          f"{status(basis.row_status[i])}")
