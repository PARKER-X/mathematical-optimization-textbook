# Not run: needs the separate Ipopt solver program.
import pyomo.environ as pyo

m = pyo.ConcreteModel()
m.x = pyo.Var(bounds=(-3.5, 3.5), initialize=-0.5)
m.obj = pyo.Objective(
    expr=0.12 * m.x**2 + 1.1 * pyo.cos(1.6 * m.x) + 0.15 * m.x + 1.5,
    sense=pyo.minimize,
)

results = pyo.SolverFactory("ipopt").solve(m)
if results.solver.termination_condition != pyo.TerminationCondition.optimal:
    raise RuntimeError(
        f"IPOPT terminated without optimality: {results.solver.termination_condition}"
    )

print("Local optimum x*:", round(pyo.value(m.x), 4), "f*:", round(pyo.value(m.obj), 4))
