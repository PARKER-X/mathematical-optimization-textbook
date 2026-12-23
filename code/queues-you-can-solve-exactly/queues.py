"""The long run of a queue, from one rule: crossings up from n = crossings down from n + 1."""


def long_run(arrivals, service, servers, room=None, gives_up=0.0):
    """Rates are per hour. `room` counts everybody inside, `gives_up` is per waiting customer."""
    if min(arrivals, service, servers) <= 0 or gives_up < 0:
        raise ValueError("arrivals, service and servers must be positive")
    if room is None and gives_up == 0 and arrivals >= servers * service:
        raise ValueError(f"{arrivals} an hour arrive, but at most {servers * service} can be served")

    weights = [1.0]  # of 0, 1, 2, ... customers present, before they are made to add up to 1
    while room is None or len(weights) <= room:
        n = len(weights)
        leaving = min(n, servers) * service + max(n - servers, 0) * gives_up
        weights.append(weights[-1] * arrivals / leaving)
        if n > servers and arrivals < leaving and weights[-1] < 1e-15 * sum(weights):
            break  # the rest is too small to matter
    total = sum(weights)
    p = [w / total for w in weights]

    turned_away = p[-1] if room is not None else 0.0
    admitted = arrivals * (1 - turned_away)
    waiting = sum((n - servers) * p[n] for n in range(servers + 1, len(p)))
    return {
        "in system": sum(n * p_n for n, p_n in enumerate(p)),
        "waiting": waiting,
        "minutes of waiting": 60 * waiting / admitted,  # Little's law
        "turned away": turned_away,
        "gave up": gives_up * waiting / admitted,
    }


if __name__ == "__main__":
    queues = {
        "one nurse": dict(arrivals=18, service=20, servers=1),
        "two nurses": dict(arrivals=18, service=20, servers=2),
        "one nurse, five places": dict(arrivals=18, service=20, servers=1, room=5),
        "ten beds": dict(arrivals=2, service=0.4, servers=10, room=10),
        "phone line": dict(arrivals=60, service=15, servers=4, gives_up=12),
    }
    for name, queue in queues.items():
        print(name)
        for measure, value in long_run(**queue).items():
            print(f"  {measure:<19} {value:7.3f}")
    try:
        long_run(arrivals=60, service=15, servers=4)
    except ValueError as problem:
        print("phone line, if nobody gives up:", problem)
