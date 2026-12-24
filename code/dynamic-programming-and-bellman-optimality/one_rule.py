from functools import lru_cache


def solve(start, choices):
    """choices(state) lists (name, gain, next state). No choice: the end."""
    @lru_cache(None)
    def best(state):
        return max((gain + best(after) for _, gain, after in choices(state)),
                   default=0)

    plan, state = [], start
    while choices(state):
        name, gain, state = max(choices(state),
                                key=lambda c: c[1] + best(c[2]))
        plan.append(name)
    return best(start), plan, best.cache_info().currsize


# Pack a box. State: the next item, and the room that is left
items = [(1, 1), (3, 4), (4, 5), (5, 7)]  # weight, value


def pack(state):
    i, room = state
    if i == len(items):
        return []
    weight, value = items[i]
    take = [("take", value, (i + 1, room - weight))] if weight <= room else []
    return [("leave", 0, (i + 1, room))] + take


print("box:", *solve((0, 7), pack))

# Share four teams among three products. State: next product, teams left
gains = [[0, 2, 5, 6, 7], [0, 3, 4, 6, 8], [0, 1, 4, 7, 8]]


def share(state):
    t, left = state
    return [(x, gains[t][x], (t + 1, left - x))
            for x in range(left + 1)] if t < 3 else []


print("teams:", *solve((0, 4), share))

# Keep the van or buy a new one. State: the year, and the van's age
CARE, SOLD = {0: 15, 1: 25, 2: 45}, {1: 60, 2: 35, 3: 15}


def van(state):
    year, age = state
    if year > 5:
        return []
    if year == 5:
        return [("sell", SOLD[age], (6, 0))]
    new = [("new", SOLD[age] - 100 - CARE[0], (year + 1, 1))]
    keep = [("keep", -CARE[age], (year + 1, age + 1))] if age < 3 else []
    return keep + new


print("van:", *solve((1, 1), van))
