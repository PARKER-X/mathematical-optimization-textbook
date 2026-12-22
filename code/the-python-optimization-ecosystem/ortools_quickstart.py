from ortools.sat.python import cp_model

# Integer Workshop ILP: max 40*x1 + 30*x2 s.t. 2*x1 + x2 <= 10.5 (x2 = 2x+y scaled by 2)
model = cp_model.CpModel()
x1 = model.NewIntVar(0, 10, "valves")
x2 = model.NewIntVar(0, 10, "pumps")
model.Add(4 * x1 + 2 * x2 <= 21)   # 2*x1 + x2 <= 10.5 scaled by 2 (CP-SAT uses integers)
model.Add(x1 + 2 * x2 <= 11)
model.Maximize(40 * x1 + 30 * x2)

solver = cp_model.CpSolver()
status = solver.Solve(model)
print("Status:", solver.StatusName(status), "| Valves:", solver.Value(x1), "| Pumps:", solver.Value(x2), "| Profit:", solver.ObjectiveValue())
