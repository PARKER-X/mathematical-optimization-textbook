from itertools import product

NEED = [2, 5, 4, 2]
PAY = {"morning": 160, "midday": 170, "afternoon": 180}
COVERS = {"morning": [1, 1, 0, 0], "midday": [0, 1, 1, 0], "afternoon": [0, 0, 1, 1]}


def cheapest(need):
    plans = [
        people
        for people in product(range(sum(need) + 1), repeat=3)
        if all(sum(n * COVERS[s][t] for n, s in zip(people, PAY)) >= need[t] for t in range(4))
    ]
    return min((sum(n * pay for n, pay in zip(people, PAY.values())), people) for people in plans)


cost, people = cheapest(NEED)
print(dict(zip(PAY, people)), f"{cost:,} USD")
for t, hours in enumerate(["06 to 10", "10 to 14", "14 to 18", "18 to 22"]):
    more, other = cheapest([n + (i == t) for i, n in enumerate(NEED)])
    print(f"one more person from {hours}: {more - cost:+} USD, then {other}")
