from itertools import product

# Per van: thousand USD a month, drivers, kilowatts of charging
large, small = (5, 1, 20), (4, 1, 10)
DRIVERS, POWER = 4.5, 72


def allowed(a, b):
    drivers = a * large[1] + b * small[1]
    power = a * large[2] + b * small[2]
    return drivers <= DRIVERS and power <= POWER


plans = [(a, b) for a, b in product(range(8), repeat=2) if allowed(a, b)]
earns = {(a, b): a * large[0] + b * small[0] for a, b in plans}
best = max(earns, key=earns.get)
print(len(plans), "whole plans are allowed")
print("best:", best, "earns", earns[best])
for plan in [(3, 2), (2, 1)]:
    print(plan, "earns", earns.get(plan, "nothing, not allowed"))
