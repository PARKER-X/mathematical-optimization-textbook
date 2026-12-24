from town import build

print("asked for     plan   bound   true gap   nodes")
for gap in (0.2, 0.05, 0.01, 0.0):
    h, is_open, share = build(mip_rel_gap=gap, time_limit=60.0)
    h.run()
    info = h.getInfo()
    plan, bound = info.objective_function_value, info.mip_dual_bound
    print(f"{gap:8.0%} {plan:9.1f} {bound:7.1f} {(plan - bound) / plan:9.1%}"
          f" {info.mip_node_count:7}")
