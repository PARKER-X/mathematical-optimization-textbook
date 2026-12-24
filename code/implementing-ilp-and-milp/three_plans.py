from ortools.sat.python import cp_model

fixed = {"North": 500, "South": 400, "East": 300}
room = {"North": 100, "South": 80, "East": 60}
need = {"Ada": 40, "Bo": 50, "Cy": 30}
cost = {"North": (4, 6, 9), "South": (7, 5, 3), "East": (5, 8, 6)}

model = cp_model.CpModel()
is_open = {w: model.new_bool_var(w) for w in fixed}
ship = {(w, s): model.new_int_var(0, need[s], f"{w} {s}")
        for w in fixed for s in need}
for s in need:
    model.add(sum(ship[w, s] for w in fixed) == need[s])
for w in fixed:
    load = sum(ship[w, s] for s in need)
    # "If", without any M:
    model.add(load <= room[w]).only_enforce_if(is_open[w])
    model.add(load == 0).only_enforce_if(~is_open[w])
model.minimize(
    sum(fixed[w] * is_open[w] for w in fixed)
    + sum(c * ship[w, s] for w in fixed for s, c in zip(need, cost[w])))

solver = cp_model.CpSolver()
solver.parameters.max_time_in_seconds = 30
while True:
    status = solver.solve(model)
    if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        print("no other plan:", solver.status_name(status))
        break
    chosen = [w for w in fixed if solver.value(is_open[w])]
    print(solver.status_name(status), int(solver.objective_value), chosen)
    # Forbid exactly this choice, and ask again
    model.add_bool_or(~is_open[w] if w in chosen else is_open[w]
                      for w in fixed)
