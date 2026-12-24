from itertools import permutations
from math import dist, factorial
from random import Random

dice = Random(4)
places = [(dice.randint(0, 100), dice.randint(0, 100)) for _ in range(13)]


def tour(places):
    """State: the places already seen, as bits, and where we are now."""
    n = len(places)
    best = {(1, 0): (0, None)}
    for seen in range(1, 1 << n):
        for here in range(n):
            if (seen, here) not in best:
                continue
            so_far = best[seen, here][0]
            for there in range(1, n):
                if not seen >> there & 1:
                    state = seen | 1 << there, there
                    length = so_far + dist(places[here], places[there])
                    if length < best.get(state, (1e9,))[0]:
                        best[state] = length, here
    full = (1 << n) - 1
    return min(best[full, i][0] + dist(places[i], places[0])
               for i in range(1, n)), len(best)


def slow(places):
    first, *rest = places
    return min(sum(map(dist, (first, *order), (*order, first)))
               for order in permutations(rest))


few = places[:8]
print("eight places:", round(tour(few)[0], 3), round(slow(few), 3))
length, states = tour(places)
print(f"13 places: {length:.1f}, {states:,} states")
print(f"  instead of {factorial(12):,} orders")
