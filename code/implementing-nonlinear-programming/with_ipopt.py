# Not run: needs the separate Ipopt solver program.
import pyomo.environ as pyo

m = pyo.ConcreteModel()
m.x = pyo.Var(bounds=(-3.5, 3.5), initialize=-0.5)
m.height = pyo.Objective(
    expr=0.12 * m.x**2 + 1.1 * pyo.cos(1.6 * m.x) + 0.15 * m.x + 1.5)

result = pyo.SolverFactory("ipopt").solve(m)
pyo.assert_optimal_termination(result)
print("a resting place:", pyo.value(m.x), pyo.value(m.height))
