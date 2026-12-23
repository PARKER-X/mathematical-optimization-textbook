from itertools import product

CARRIES = {"SA": 8, "SB": 8, "AT": 9, "AB": 3, "BT": 8}
COST = {"SA": 2, "SB": 5, "AT": 2, "AB": 2, "BT": 3}
VIDEO = [("SA", "AT"), ("SA", "AB", "BT"), ("SB", "BT")]
OFFICE = [("AT",), ("AB", "BT")]


def splits(amount, ways):
    """Every way to split whole gigabits over the ways"""
    return [s for s in product(range(amount + 1), repeat=ways) if sum(s) == amount]


found = []
for video, office in product(splits(8, len(VIDEO)), splits(6, len(OFFICE))):
    load = dict.fromkeys(CARRIES, 0)
    for amount, way in zip((*video, *office), VIDEO + OFFICE):
        for cable in way:
            load[cable] += amount
    if all(load[c] <= CARRIES[c] for c in CARRIES):
        found.append((sum(COST[c] * load[c] for c in CARRIES), video, office))

print(f"{len(found)} splits fit into the cables")
for cost, video, office in sorted(found)[:5]:
    print(f"{cost} USD: video {video}, office {office}")
