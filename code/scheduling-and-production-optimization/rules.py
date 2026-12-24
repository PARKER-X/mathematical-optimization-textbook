from itertools import permutations
from random import Random

# name: (length, weight, due)
jobs = {"A": (4, 1, 6), "B": (2, 2, 14), "C": (6, 3, 9),
        "D": (3, 1, 7), "E": (5, 5, 17)}


def ends(order, jobs):
    now, result = 0, {}
    for name in order:
        now += jobs[name][0]
        result[name] = now
    return result


def goals(order, jobs):
    done = ends(order, jobs)
    late = {n: done[n] - jobs[n][2] for n in order}
    return (sum(done.values()), sum(jobs[n][1] * done[n] for n in order),
            max(late.values()), sum(d > 0 for d in late.values()))


def fewest_late(jobs):
    """Take the jobs by due date. If one is late, drop the longest."""
    kept, dropped = [], []
    for name in sorted(jobs, key=lambda n: jobs[n][2]):
        kept.append(name)
        if sum(jobs[n][0] for n in kept) > jobs[name][2]:
            longest = max(kept, key=lambda n: jobs[n][0])
            kept.remove(longest)
            dropped.append(longest)
    return kept + dropped


def rules(jobs):
    return [sorted(jobs, key=lambda n: jobs[n][0]),
            sorted(jobs, key=lambda n: jobs[n][0] / jobs[n][1]),
            sorted(jobs, key=lambda n: jobs[n][2]),
            fewest_late(jobs)]


names = ("sum of ends", "weighted ends", "worst delay", "late jobs")
for k, (name, order) in enumerate(zip(names, rules(jobs))):
    print(f"{name:13} {''.join(order)} {goals(order, jobs)[k]}")

# Trust, but check: 300 random cases against all 120 orders
dice, wrong = Random(1), 0
for _ in range(300):
    case = {n: (dice.randint(1, 9), dice.randint(1, 9), dice.randint(3, 25))
            for n in "ABCDE"}
    every = [goals(order, case) for order in permutations(case)]
    for k, order in enumerate(rules(case)):
        wrong += goals(order, case)[k] > min(e[k] for e in every)
print("rules that were not the best:", wrong)


def johnson(pairs):
    first = sorted((n for n in pairs if pairs[n][0] <= pairs[n][1]),
                   key=lambda n: pairs[n][0])
    last = sorted((n for n in pairs if pairs[n][0] > pairs[n][1]),
                  key=lambda n: -pairs[n][1])
    return first + last


def length(order, pairs):
    one = two = 0
    for name in order:
        one += pairs[name][0]
        two = max(one, two) + pairs[name][1]
    return two


pairs = {1: (5, 2), 2: (1, 6), 3: (9, 7), 4: (3, 8)}
all_lengths = [length(order, pairs) for order in permutations(pairs)]
print("two machines:", johnson(pairs), length(johnson(pairs), pairs),
      "best", min(all_lengths), "worst", max(all_lengths))
