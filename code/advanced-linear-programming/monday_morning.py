import json

import highspy


def workshop(casings):
    h = highspy.Highs()
    h.silent()
    valves = h.addVariable(obj=40)
    pumps = h.addVariable(obj=50, ub=casings)  # each pump needs a casing
    h.addConstr(2 * valves + pumps <= 100)
    h.addConstr(valves + 2 * pumps <= 80)
    h.setMaximize()
    return h


def save(h):
    """The plan, and the basis as two lists of small numbers."""
    basis, plan = h.getBasis(), h.getSolution().col_value
    return json.dumps({
        "plan": [round(v, 6) for v in plan],
        "profit": round(h.getObjectiveValue(), 6),
        "columns": [int(status) for status in basis.col_status],
        "rows": [int(status) for status in basis.row_status],
    })


def load_basis(h, saved):
    basis = highspy.HighsBasis()
    status = highspy.HighsBasisStatus
    basis.col_status = [status(v) for v in saved["columns"]]
    basis.row_status = [status(v) for v in saved["rows"]]
    basis.valid = True
    h.setBasis(basis)


# Friday: solve, and store the text next to the plan in the database
friday = workshop(casings=40)
friday.run()
record = save(friday)
print(record)

# Monday: this part uses only the data and the stored text
old = json.loads(record)
monday = workshop(casings=10)
load_basis(monday, old)
monday.run()
print("steps from the stored basis:", monday.getInfo().simplex_iteration_count)

solution = monday.getSolution()
profit, free = monday.getObjectiveValue(), 80 - solution.row_value[1]
print("\nWith 10 casings:")
plans = zip(["valves", "pumps"], old["plan"], solution.col_value)
for name, before, now in plans:
    print(f"  {name}: {now:g} instead of {before:g} ({now - before:+g})")
print(f"  profit: {profit:,.0f} USD instead of {old['profit']:,.0f} USD")
print(f"  assembly hours that are now free: {free:g}")
print(f"  one more casing would bring {solution.col_dual[1]:g} USD")
