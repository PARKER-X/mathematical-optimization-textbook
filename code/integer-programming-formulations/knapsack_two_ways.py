ITEMS = {"tents": (60, 10), "stoves": (100, 20), "boat": (120, 30),
         "radios": (40, 13), "lamps": (30, 8), "books": (20, 8)}
ROOM = 50


def by_ratio(items, room):
    """Take what is worth most per unit of room, as long as it fits."""
    chosen, left, bound, filled = [], room, 0.0, False
    for name, (value, size) in sorted(
            items.items(), key=lambda it: -it[1][0] / it[1][1]):
        if size <= left and not filled:
            bound += value
        elif not filled:
            bound += value * left / size  # a part of the first that is too big
            filled = True
        if size <= left:
            chosen.append(name)
            left -= size
    return chosen, sum(items[n][0] for n in chosen), bound


def by_table(items, room):
    """best[r] is the best (value, choice) for room r with the items so far."""
    best = [(0, ())] * (room + 1)
    for name, (value, size) in items.items():
        for r in range(room, size - 1, -1):
            worth, choice = best[r - size]
            best[r] = max(best[r], (worth + value, (*choice, name)))
    return best[room]


chosen, value, bound = by_ratio(ITEMS, ROOM)
print("by ratio:", value, chosen)
print("no plan can be worth more than", round(bound, 2))
print("by table:", *by_table(ITEMS, ROOM))
