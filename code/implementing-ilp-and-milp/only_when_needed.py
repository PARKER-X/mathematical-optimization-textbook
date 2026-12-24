from town import SHOPS, SITES, build

h, is_open, share = build(whole=False)
added = 0
for turn in range(1, 20):
    h.run()
    y = [h.val(v) for v in is_open]
    x = [[h.val(v) for v in row] for row in share]
    broken = [(w, s) for w in SITES for s in SHOPS if x[w][s] > y[w] + 1e-6]
    print(f"turn {turn}: bound {h.getObjectiveValue():.1f},"
          f" broken limits {len(broken)}")
    if not broken:
        break
    for w, s in broken:
        h.addConstr(share[w][s] <= is_open[w])
    added += len(broken)
print(f"added {added} of {len(SITES) * len(SHOPS)} limits")
