from math import dist, exp
from random import Random

place = Random(11)
stops = [(place.randint(2, 98), place.randint(2, 58)) for _ in range(40)]
d = [[dist(a, b) for b in stops] for a in stops]
N, BEST, TRIES = 40, 386.23, 20_000


def length(tour):
    return round(sum(d[tour[i - 1]][tour[i]] for i in range(N)), 6)


def nearest(start):
    tour, left = [start], set(range(N)) - {start}
    while left:
        tour.append(min(left, key=lambda s: d[tour[-1]][s]))
        left.remove(tour[-1])
    return tour


def turn(dice):
    """Two places in the tour. The part between them is turned around."""
    return sorted(dice.sample(range(N), 2))


def change(tour, i, j):
    a, b, c, e = tour[i - 1], tour[i], tour[j], tour[(j + 1) % N]
    return 0 if a == c else d[a][c] + d[b][e] - d[a][b] - d[c][e]


def downhill(dice):
    tour = nearest(dice.randrange(N))
    for _ in range(TRIES):
        i, j = turn(dice)
        if change(tour, i, j) < 0:
            tour[i:j + 1] = tour[i:j + 1][::-1]
    return tour


def anneal(dice, hot=10, cold=0.2):
    tour = nearest(dice.randrange(N))
    best, now, low = tour[:], length(tour), length(tour)
    for n in range(TRIES):
        heat = hot * (cold / hot) ** (n / TRIES)
        i, j = turn(dice)
        more = change(tour, i, j)
        if more <= 0 or dice.random() < exp(-more / heat):
            tour[i:j + 1] = tour[i:j + 1][::-1]
            now += more
            if now < low - 1e-9:
                best, low = tour[:], now
    return best


def rebuild(dice, size=8):
    tour, tries = nearest(dice.randrange(N)), 0
    while tries < TRIES:
        middle = dice.randrange(N)  # take out stops that are close together
        out = sorted(range(N), key=lambda s: d[middle][s])[:size]
        new = [s for s in tour if s not in out]
        dice.shuffle(out)
        for s in out:  # put each one back where it costs least
            tries += len(new)
            k = min(range(len(new)), key=lambda k:
                    d[new[k - 1]][s] + d[s][new[k]] - d[new[k - 1]][new[k]])
            new.insert(k, s)
        if length(new) <= length(tour):
            tour = new
    return tour


def genetic(dice, people=40):
    group = sorted(((length(t), t) for t in map(nearest, range(people))),
                   key=lambda one: one[0])
    for _ in range(TRIES // N):  # judging one new tour looks at N roads
        mother, father = (min(dice.sample(group, 3), key=lambda one: one[0])[1]
                          for _ in range(2))
        i, j = turn(dice)
        part = mother[i:j + 1]  # keep this part, the rest in father's order
        rest = [s for s in father if s not in part]
        child = rest[:i] + part + rest[i:]
        i, j = turn(dice)
        if dice.random() < 0.5:
            child[i:j + 1] = child[i:j + 1][::-1]
        if all(child != tour for _, tour in group):
            group.append((length(child), child))
            group = sorted(group, key=lambda one: one[0])[:people]
    return group[0][1]


methods = {"nearest stop": lambda dice: nearest(dice.randrange(N)),
           "only better": downhill, "annealing": anneal,
           "take out, put back": rebuild, "genetic": genetic}
print("percent above the best   average  lowest  highest")
results = {}
for name, method in methods.items():
    gaps = [max(0, 100 * (length(method(Random(seed))) / BEST - 1))
            for seed in range(20)]
    results[name] = gaps
    print(f"{name:24}{sum(gaps) / 20:8.1f}{min(gaps):8.1f}{max(gaps):9.1f}")
upsets = sum(a <= b for a in results["annealing"]
             for b in results["take out, put back"])
print(f"annealing is as good or better in {upsets / 4:.0f}% of the pairs")
