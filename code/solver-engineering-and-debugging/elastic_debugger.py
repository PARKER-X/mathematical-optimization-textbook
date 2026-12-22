import pulp

# Conflicting constraints: 2*x <= 8 (x <= 4) AND x >= 6
m = pulp.LpProblem("Elastic_Debug", pulp.LpMinimize)
x = pulp.LpVariable("x", lowBound=0)
s1 = pulp.LpVariable("slack_cap", lowBound=0)
s2 = pulp.LpVariable("slack_demand", lowBound=0)

m += s1 + s2  # Minimize total constraint violation
m += 2 * x - s1 <= 8, "Capacity"
m += x + s2 >= 6, "MinDemand"
m.solve(pulp.PULP_CBC_CMD(msg=False))
print("x:", x.varValue, "| cap_violation:", s1.varValue, "| demand_shortfall:", s2.varValue)
