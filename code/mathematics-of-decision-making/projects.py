from itertools import combinations

BUDGET = 100  # thousand USD
# name: (cost, benefit), both in thousand USD
PROJECTS = {
    "A": (43, 50), "B": (36, 48), "C": (29, 52), "D": (33, 46),
    "E": (28, 36), "F": (21, 37), "G": (44, 54), "H": (27, 47),
    "I": (17, 38), "J": (11, 34),
}


def total(names, column):
    return sum(PROJECTS[name][column] for name in names)


def pick_in_order(rule):
    """Go down a ranked list and take whatever still fits."""
    chosen = []
    for name in sorted(PROJECTS, key=rule):
        if total(chosen, 0) + PROJECTS[name][0] <= BUDGET:
            chosen.append(name)
    return sorted(chosen)


RULES = {
    "largest benefit": lambda p: -PROJECTS[p][1],
    "cheapest first": lambda p: PROJECTS[p][0],
    "benefit per USD": lambda p: -PROJECTS[p][1] / PROJECTS[p][0],
}

if __name__ == "__main__":
    for rule, key in RULES.items():
        chosen = pick_in_order(key)
        print(f"{rule:16} {' '.join(chosen):8} costs {total(chosen, 0):3}",
              f" brings {total(chosen, 1)}")

    choices = [set_ for size in range(len(PROJECTS) + 1)
               for set_ in combinations(PROJECTS, size)]
    possible = [set_ for set_ in choices if total(set_, 0) <= BUDGET]
    best = max(possible, key=lambda set_: total(set_, 1))
    print(f"{'try everything':16} {' '.join(best):8} costs {total(best, 0):3}",
          f" brings {total(best, 1)}")
    print(len(choices), "choices,", len(possible), "within the budget")
