import pyomo.environ as pyo

m = pyo.ConcreteModel()
m.x1 = pyo.Var(domain=pyo.NonNegativeReals)
m.x2 = pyo.Var(domain=pyo.NonNegativeReals)
m.dual = pyo.Suffix(direction=pyo.Suffix.IMPORT)

m.profit = pyo.Objective(expr=40 * m.x1 + 50 * m.x2, sense=pyo.maximize)
m.machining = pyo.Constraint(expr=2 * m.x1 + m.x2 <= 100)
m.assembly = pyo.Constraint(expr=m.x1 + 2 * m.x2 <= 80)

results = pyo.SolverFactory("appsi_highs").solve(m)
if results.solver.termination_condition != pyo.TerminationCondition.optimal:
    raise RuntimeError(
        f"Pyomo solve failed: {results.solver.termination_condition}"
    )

print("x*:", pyo.value(m.x1), pyo.value(m.x2), "Z*:", pyo.value(m.profit))
print("Machining dual:", m.dual[m.machining], "Assembly dual:", m.dual[m.assembly])
