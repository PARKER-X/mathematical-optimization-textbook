from itertools import permutations

CARS = 4000


def minutes(top, bottom, both):
    """Two roads get slow with more cars, two always take 45 minutes."""
    first = (top + both) / 100    # start to upper town
    second = (bottom + both) / 100  # lower town to end
    return {"top": first + 45, "bottom": 45 + second, "both": first + second}


def settle(shortcut):
    cars = {"top": CARS, "bottom": 0, "both": 0}
    for _ in range(100_000):  # one driver after the other changes the way
        time = minutes(**cars)
        if not shortcut:
            time["both"] = 999
        best = min(time, key=time.get)
        worst = max((way for way in cars if cars[way]), key=time.get)
        if time[worst] - time[best] < 0.02:
            break
        cars[worst] -= 1
        cars[best] += 1
    used = [round(time[way]) for way in cars if cars[way]]
    return cars, max(used)


print("without the shortcut:", *settle(False), "minutes")
print("with the shortcut:   ", *settle(True), "minutes")

# Three people share a taxi. Alone they would pay 6, 12 and 42.
alone = {"Ann": 6, "Ben": 12, "Cem": 42}
orders = list(permutations(alone))
share = dict.fromkeys(alone, 0)
for order in orders:
    paid = 0
    for name in order:  # everybody pays what they add to the bill
        share[name] += max(alone[name] - paid, 0) / len(orders)
        paid = max(paid, alone[name])
print("taxi:", {name: round(part, 2) for name, part in share.items()})
