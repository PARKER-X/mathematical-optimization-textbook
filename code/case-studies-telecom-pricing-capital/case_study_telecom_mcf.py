import pulp

nodes = ["S", "A", "B", "T"]
edges = {("S", "A"): (8, 2), ("S", "B"): (8, 5), ("A", "T"): (9, 2), ("A", "B"): (3, 2), ("B", "T"): (8, 3)}
demands = {"k1": ("S", "T", 8), "k2": ("A", "T", 6)}

m = pulp.LpProblem("Telecom_MCF", pulp.LpMinimize)
f = pulp.LpVariable.dicts("flow", [(k, u, v) for k in demands for (u, v) in edges], lowBound=0)
m += pulp.lpSum(w * f[k, u, v] for k in demands for (u, v), (_, w) in edges.items())

for (u, v), (cap, _) in edges.items():
    m += pulp.lpSum(f[k, u, v] for k in demands) <= cap, f"Cap_{u}_{v}"
for k, (src, snk, d_k) in demands.items():
    for node in nodes:
        rhs = d_k if node == src else (-d_k if node == snk else 0)
        out_f = pulp.lpSum(f[k, node, v] for (u, v) in edges if u == node)
        in_f = pulp.lpSum(f[k, u, node] for (u, v) in edges if v == node)
        m += out_f - in_f == rhs, f"Bal_{k}_{node}"

m.solve(pulp.PULP_CBC_CMD(msg=False))
if m.status != pulp.LpStatusOptimal:
    raise RuntimeError(f"Routing failed: {pulp.LpStatus[m.status]}")
print("Min Network Cost:", pulp.value(m.objective))
