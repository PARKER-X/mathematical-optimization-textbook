# Not run: needs Gurobi, a commercial solver with its own licence.
import gurobipy as gp
from gurobipy import GRB

m = gp.Model("iis_demo")
x = m.addVar(lb=0, name="x")
y = m.addVar(lb=0, name="y")
m.addConstr(x <= 4, name="Cap_X")
m.addConstr(y <= 10, name="Cap_Y")
m.addConstr(x >= 6, name="Min_X")
m.addConstr(x + y <= 20, name="Sum_Bound")

m.optimize()
if m.Status == GRB.INFEASIBLE:
    m.computeIIS()
    m.write("conflict.ilp")  # Inspect minimal conflict in plain LP format
    print("IIS constraints:", [c.ConstrName for c in m.getConstrs() if c.IISConstr])
    for v in m.getVars():
        if v.IISLB or v.IISUB:
            print(f"IIS bound: {v.VarName} (LB={v.IISLB}, UB={v.IISUB})")
