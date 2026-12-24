import pyomo.environ as pyo

stock = {"north": 60, "south": 50}
need = {"Ada": 40, "Bo": 30, "Cy": 30}
cost = {("north", "Ada"): 4, ("north", "Bo"): 6, ("north", "Cy"): 9,
        ("south", "Ada"): 5, ("south", "Bo"): 3, ("south", "Cy"): 8}

m = pyo.ConcreteModel()
m.ship = pyo.Var(stock, need, domain=pyo.NonNegativeReals)
m.total = pyo.Objective(expr=sum(cost[r] * m.ship[r] for r in cost))
m.out = pyo.Constraint(
    stock, rule=lambda m, d: sum(m.ship[d, s] for s in need) <= stock[d])
m.into = pyo.Constraint(
    need, rule=lambda m, s: sum(m.ship[d, s] for d in stock) >= need[s])
m.dual = pyo.Suffix(direction=pyo.Suffix.IMPORT)

result = pyo.SolverFactory("appsi_highs").solve(m)
pyo.assert_optimal_termination(result)
print("cost", pyo.value(m.total))
print({r: m.ship[r].value for r in cost if m.ship[r].value > 1e-6})
print({d: m.dual[m.out[d]] for d in stock})
print({s: m.dual[m.into[s]] for s in need})
