# Not run: needs Gurobi, a commercial solver with its own license.
import gurobipy as gp
from gurobipy import GRB

m = gp.read("bakery.mps")
m.optimize()
if m.Status == GRB.INFEASIBLE:
    m.computeIIS()
    m.write("conflict.ilp")  # a small model that you can read
    print([c.ConstrName for c in m.getConstrs() if c.IISConstr])
    print([v.VarName for v in m.getVars() if v.IISLB or v.IISUB])
