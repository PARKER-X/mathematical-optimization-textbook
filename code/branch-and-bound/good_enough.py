import highspy
import numpy as np

# 60 projects, five limits
rng = np.random.default_rng(1)
use = rng.integers(5, 40, (5, 60))
value = use.sum(axis=0) // 5 + rng.integers(0, 20, 60)
have = use.sum(axis=1) // 3

print("Stop at    plan    bound   nodes")
for gap in (0.05, 0.01, 0.002, 0):
    h = highspy.Highs()
    h.silent()
    h.setOptionValue("threads", 1)
    h.setOptionValue("mip_rel_gap", gap)
    z = [h.addBinary() for _ in value]
    for row, room in zip(use, have):
        h.addConstr(sum(int(u) * one for u, one in zip(row, z)) <= int(room))
    h.maximize(sum(int(v) * one for v, one in zip(value, z)))
    info = h.getInfo()
    plan, bound = info.objective_function_value, info.mip_dual_bound
    print(f"{gap:6.1%} {plan:8.0f} {bound:8.1f} {info.mip_node_count:7}")
