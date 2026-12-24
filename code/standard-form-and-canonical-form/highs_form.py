import highspy

model = highspy.Highs()
model.silent()
valves = model.addVariable(lb=0)
pumps = model.addVariable(lb=10)
hours = model.addVariable(lb=-highspy.kHighsInf)  # rented in if positive, out if negative
model.addConstr(2 * valves + pumps - hours == 100)
model.addConstr(valves + 2 * pumps <= 80)
model.maximize(40 * valves + 50 * pumps - 8 * hours)

lp = model.getLp()
print(lp.num_col_, "columns and", lp.num_row_, "rows, as we wrote them")
for j, name in enumerate(["valves", "pumps", "hours"]):
    print(f"  {name:7} from {lp.col_lower_[j]:5} to {lp.col_upper_[j]}")
for i in range(lp.num_row_):
    print(f"  row {i + 1}   from {lp.row_lower_[i]:5} to {lp.row_upper_[i]}")
print("plan", [round(v, 6) for v in model.getSolution().col_value], "profit", round(model.getInfo().objective_function_value, 6))
