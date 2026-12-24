def allowed(valves, pumps):
    return 2 * valves + pumps <= 100 and valves + 2 * pumps <= 80


def try_all(parts=1):
    """Look at every plan in steps of 1/parts of a piece."""
    tested, best = 0, None
    for i in range(50 * parts + 1):
        for j in range(40 * parts + 1):
            valves, pumps = i / parts, j / parts
            if allowed(valves, pumps):
                tested += 1
                plan = (40 * valves + 50 * pumps, valves, pumps)
                best = plan if best is None else max(best, plan)
    return tested, best


for parts in (1, 2, 10):
    tested, (profit, valves, pumps) = try_all(parts)
    print(f"{tested:7,} plans: {valves} valves, {pumps} pumps, {profit} USD")
