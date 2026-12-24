from bakery import LIMITS, solve


def smallest_conflict(limits):
    keep = dict(limits)
    for name in limits:
        rest = {n: limit for n, limit in keep.items() if n != name}
        if solve(rest)[0] == "Infeasible":
            keep = rest  # still impossible, so this limit is not needed
    return list(keep)


print("the whole day:", solve(LIMITS)[0])
conflict = smallest_conflict(LIMITS)
print("these cannot hold together:", conflict)
for name in conflict:
    rest = {n: LIMITS[n] for n in LIMITS if n != name}
    print(f"  without {name}:", solve(rest)[0])
