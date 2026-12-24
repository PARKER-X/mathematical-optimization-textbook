import highspy

NAMES = ["machining", "assembly"]


def solve(hours):
    h = highspy.Highs()
    h.silent()
    valves, pumps = h.addVariable(), h.addVariable()
    h.addConstr(2 * valves + pumps <= hours[0])
    h.addConstr(valves + 2 * pumps <= hours[1])
    h.maximize(40 * valves + 50 * pumps)
    return h


def profit(hours, i=0, change=0):
    changed = [value + change * (k == i) for k, value in enumerate(hours)]
    return solve(changed).getObjectiveValue()


def advice(hours):
    """What a planner should read about the scarcest resource."""
    now = profit(hours)
    more = [profit(hours, i, +1) - now for i in range(2)]
    less = [now - profit(hours, i, -1) for i in range(2)]
    i = max(range(2), key=lambda k: more[k])
    text = f"{NAMES[i].capitalize()} is the bottleneck. "
    text += f"One more hour would bring {more[i]:.0f} USD"

    # How far does this hold, and what is the plan there? Start one hour
    # further on, so that a corner of the curve does not hide the range.
    ahead = [value + (k == i) for k, value in enumerate(hours)]
    _, ranging = solve(ahead).getRanging()
    end = ranging.row_bound_up.value_[i]
    if end < 1e9:
        there = [end if k == i else value for k, value in enumerate(hours)]
        valves, pumps = solve(there).getSolution().col_value
        text += f",\n  for up to {end - hours[i]:.0f} more hours.\n"
        text += f"  With all of them you would make {round(valves)} valves"
        text += f" and {round(pumps)} pumps"
    if abs(more[i] - less[i]) > 0.01:
        text += f".\n  One hour less would cost {less[i]:.0f} USD"
    return text + "."


for hours in ([100, 80], [100, 200], [170, 80]):
    print(f"{hours[0]} machining and {hours[1]} assembly hours:")
    print(" ", advice(hours))
