from itertools import combinations, permutations

PLACES = {"depot": (0, 0), "A": (5, 5), "B": (-5, -3), "C": (-1, 2), "D": (6, 5), "E": (1, -4)}
CRATES = {"A": 5, "B": 4, "C": 6, "D": 3, "E": 2}
ROOM, VANS = 10, 3


def km(tour):
    stops = [PLACES[name] for name in ("depot", *tour, "depot")]
    return sum(abs(x2 - x1) + abs(y2 - y1) for (x1, y1), (x2, y2) in zip(stops, stops[1:]))


# Every group of shops that fits into a van, in its shortest order
TOURS = {
    group: min(permutations(group), key=km)
    for size in range(1, len(CRATES) + 1)
    for group in combinations(CRATES, size)
    if sum(CRATES[shop] for shop in group) <= ROOM
}


def plans(shops, vans):
    """Every way to split the shops into tours. The first shop is always on the next tour."""
    if not shops:
        yield []
    elif vans > 0:
        for group in TOURS:
            if shops[0] in group and set(group) <= set(shops):
                for rest in plans([s for s in shops if s not in group], vans - 1):
                    yield [TOURS[group], *rest]


def cheapest(van=60, per_km=2):
    return min(plans(list(CRATES), VANS), key=lambda plan: van * len(plan) + per_km * sum(map(km, plan)))


def nearest_first():
    """What Sam does: drive to the nearest shop that still fits, until no other fits."""
    left, plan = set(CRATES), []
    while left:
        tour, room, (x, y) = [], ROOM, PLACES["depot"]
        while fitting := [s for s in left if CRATES[s] <= room]:
            shop = min(fitting, key=lambda s: abs(PLACES[s][0] - x) + abs(PLACES[s][1] - y))
            tour.append(shop)
            left.remove(shop)
            room, (x, y) = room - CRATES[shop], PLACES[shop]
        plan.append(tuple(tour))
    return plan


def show(name, plan):
    total = sum(map(km, plan))
    print(f"{name:18} {', '.join('-'.join(tour) for tour in plan):15} {total} km, {60 * len(plan) + 2 * total} USD")


if __name__ == "__main__":
    print(len(TOURS), "groups fit into a van, and they make", len(list(plans(list(CRATES), VANS))), "plans")
    show("nearest shop first", nearest_first())
    show("cheapest plan", cheapest())
    show("if vans are free", cheapest(van=0))
