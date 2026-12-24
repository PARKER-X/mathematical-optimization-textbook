import highspy
import numpy as np


def work(town, seed, pairs):
    """Steps of the simplex method until the proof."""
    rng = np.random.default_rng(town)
    sites, shops = 10, 26
    site = rng.integers(0, 100, (sites, 2))
    shop = rng.integers(0, 100, (shops, 2))
    need = rng.integers(5, 30, shops).tolist()
    apart = np.abs(site[:, None] - shop[None]).sum(2)
    h = highspy.Highs()
    for name, value in (("output_flag", False), ("threads", 1),
                        ("random_seed", seed), ("mip_rel_gap", 0.0)):
        h.setOptionValue(name, value)
    y = [h.addBinary(obj=int(rng.integers(300, 700))) for _ in range(sites)]
    x = [[h.addVariable(0, 1, obj=int(apart[w, s]) * need[s] / 10)
          for s in range(shops)] for w in range(sites)]
    for s in range(shops):
        h.addConstr(h.qsum(x[w][s] for w in range(sites)) == 1)
    for w in range(sites):
        h.addConstr(h.qsum(need[s] * x[w][s] for s in range(shops))
                    <= int(rng.integers(100, 180)) * y[w])
        if pairs:
            for s in range(shops):
                h.addConstr(x[w][s] <= y[w])
    h.run()
    return h.getInfo().simplex_iteration_count


def middle(values, shift=100):
    """The shifted geometric mean."""
    return np.exp(np.log(np.array(values) + shift).mean()) - shift


print("steps for town 6, five seeds:",
      [work(6, seed, False) for seed in range(5)])
short = [work(town, 0, False) for town in range(12)]
longer = [work(town, 0, True) for town in range(12)]
print("short model: ", short)
print("longer model:", longer)
print("longer wins in", sum(b < a for a, b in zip(short, longer)), "of 12")
for name, mean in (("plain mean", np.mean), ("shifted geometric", middle)):
    print(f"{name:18} {mean(short):7.0f} {mean(longer):7.0f}")
