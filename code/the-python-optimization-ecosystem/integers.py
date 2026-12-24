from ortools.sat.python import cp_model

# OR-Tools CP-SAT: whole numbers only, also in the rules
model = cp_model.CpModel()
valves = model.new_int_var(0, 100, "valves")
pumps = model.new_int_var(0, 100, "pumps")
model.add(2 * valves + pumps <= 100)
model.add(valves + 2 * pumps <= 80)
# A rule that is awkward for a linear solver: the numbers must differ,
# and the number of pumps must be a multiple of 7.
model.add(valves != pumps)
model.add_modulo_equality(0, pumps, 7)
model.maximize(40 * valves + 50 * pumps)
solver = cp_model.CpSolver()
status = solver.solve(model)
print(solver.status_name(status), solver.value(valves),
      solver.value(pumps), solver.objective_value)
