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

# As in the worked example: the primal simplex method on the model exactly as it is written
model.setOptionValue("solver", "simplex")
model.setOptionValue("simplex_strategy", 4)
model.setOptionValue("presolve", "off")
model.maximize(sum(profit * x[name] for name, profit in products.items()))

solution, info, basis = model.getSolution(), model.getInfo(), model.getBasis()
print(model.modelStatusToString(model.getModelStatus()), "after", info.simplex_iteration_count, "iterations")
print("profit", info.objective_function_value)


def status(value):
    return model.basisStatusToString(value)


for j, name in enumerate(products):
    print(f"{name:10}  value {solution.col_value[j]:5.1f}  reduced cost {solution.col_dual[j] + 0:5.1f}  {status(basis.col_status[j])}")
for i, name in enumerate(limits):
    print(f"{name:10}  used  {solution.row_value[i]:5.1f}  price        {solution.row_dual[i] + 0:5.1f}  {status(basis.row_status[i])}")
