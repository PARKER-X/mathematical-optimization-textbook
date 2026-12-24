import highspy
import numpy as np

from town import SHOPS, SITES, build, need, room

# Yesterday's plan: a simple rule. Open the largest sites until all
# shops fit, and give each shop to the first site with room.
order = sorted(SITES, key=lambda w: -room[w])
left, home = dict(enumerate(room)), {}
for s in SHOPS:
    home[s] = next(w for w in order if left[w] >= need[s])
    left[home[s]] -= need[s]

for name in ("without a start", "with a start"):
    h, is_open, share = build(mip_max_nodes=0, mip_heuristic_effort=0.0,
                              mip_max_leaves=0)
    if name == "with a start":
        values = np.zeros(h.getNumCol())
        for s, w in home.items():
            values[is_open[w].index] = values[share[w][s].index] = 1
        plan = highspy.HighsSolution()
        plan.col_value = values.tolist()
        h.setSolution(plan)
    h.run()
    has_plan = h.getInfo().primal_solution_status == 2
    print(f"{name}:", h.getObjectiveValue() if has_plan else "no plan")
