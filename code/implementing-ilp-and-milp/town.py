"""A town with 25 sites for a depot and 60 shops, for the other programs."""
import highspy
import numpy as np

rng = np.random.default_rng(1)
SITES, SHOPS = range(25), range(60)
site, shop = rng.integers(0, 100, (25, 2)), rng.integers(0, 100, (60, 2))
need = rng.integers(5, 30, 60).tolist()
apart = np.hypot(*(site[:, None] - shop[None]).transpose(2, 0, 1)).round()
fixed = rng.integers(400, 900, 25).tolist()
room = rng.integers(120, 220, 25).tolist()
# The cost to serve all of shop s from site w
trip = (apart * need / 10).round(1).tolist()


def build(whole=True, **options):
    h = highspy.Highs()
    for name, value in ({"output_flag": False, "threads": 1} | options).items():
        h.setOptionValue(name, value)
    kind = highspy.HighsVarType.kInteger if whole else (
        highspy.HighsVarType.kContinuous)
    is_open = [h.addVariable(0, 1, obj=fixed[w], type=kind) for w in SITES]
    share = [[h.addVariable(0, 1, obj=trip[w][s]) for s in SHOPS]
             for w in SITES]
    for s in SHOPS:
        h.addConstr(sum(share[w][s] for w in SITES) == 1)
    for w in SITES:
        load = sum(need[s] * share[w][s] for s in SHOPS)
        h.addConstr(load <= room[w] * is_open[w])
    return h, is_open, share
