from ortools.sat.python import cp_model

# For each job, the machines in their order, with hours
jobs = {"door": [("cut", 3), ("weld", 2), ("paint", 2)],
        "frame": [("weld", 4), ("cut", 2), ("paint", 1)],
        "shelf": [("cut", 2), ("paint", 4), ("weld", 1)]}

model = cp_model.CpModel()
latest = sum(hours for steps in jobs.values() for _, hours in steps)
on_machine, begin = {}, {}
finish = model.new_int_var(0, latest, "finish")
for job, steps in jobs.items():
    before = 0
    for machine, hours in steps:
        start = model.new_int_var(0, latest, f"{job} {machine}")
        block = model.new_fixed_size_interval_var(start, hours, "")
        on_machine.setdefault(machine, []).append(block)
        begin[job, machine] = start
        model.add(start >= before)
        before = start + hours
    model.add(finish >= before)
for blocks in on_machine.values():
    model.add_no_overlap(blocks)
model.minimize(finish)

solver = cp_model.CpSolver()
solver.parameters.num_workers = 1
status = solver.solve(model)
print(solver.status_name(status), "in", solver.value(finish), "hours,",
      "none faster than", round(solver.best_objective_bound))
for machine in on_machine:
    turns = sorted((solver.value(begin[job, machine]), job) for job in jobs)
    print(f"  {machine}:", ", ".join(f"{job} at {t}" for t, job in turns))
