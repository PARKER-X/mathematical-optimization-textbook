"""How many doctors? Compares the cost of doctors with the cost of patients who wait."""

from queues import long_run


def staffing(arrivals, service, doctor, waiting, most=30):
    """Cost per hour for every number of doctors that can keep up. Costs are per hour as well."""
    options = {}
    for doctors in range(1, most + 1):
        if arrivals < doctors * service:
            queue = long_run(arrivals, service, doctors)
            options[doctors] = (queue["minutes of waiting"], doctor * doctors + waiting * queue["waiting"])
    if not options:
        raise ValueError(f"Not even {most} doctors can keep up")
    return options


def cheapest(options):
    return min(options, key=lambda doctors: options[doctors][1])


if __name__ == "__main__":
    options = staffing(arrivals=18, service=5, doctor=120, waiting=60)
    best = cheapest(options)
    for doctors in range(4, 8):
        minutes, cost = options[doctors]
        print(f"{doctors} doctors: {minutes:5.1f} minutes of waiting, {cost:4.0f} USD an hour", "<- cheapest" * (doctors == best))

    print("The same day in two parts")
    for part, arrivals, hours in (("busy", 28, 4), ("quiet", 13, 8)):
        options = staffing(arrivals, service=5, doctor=120, waiting=60)
        best = cheapest(options)
        print(f"  {hours} {part} hours, {arrivals} patients an hour: {best} doctors, {options[best][0]:.1f} minutes of waiting")
