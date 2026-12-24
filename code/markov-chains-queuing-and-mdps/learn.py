from random import Random

# The same machine, but nobody tells the program how it behaves
EARN, REPAIR, G = [10, 9, 7, 4, 0], 12, 0.9
dice = Random(3)


def week(state, repair):
    """The real world. The program below only sees what comes back."""
    if repair:
        return -REPAIR, 0
    worse = state < 4 and dice.random() < 0.3
    return EARN[state], state + worse


Q = [[0.0, 0.0] for _ in range(5)]
tried = [[0, 0] for _ in range(5)]
state = 0
for n in range(1, 1_000_001):
    explore = dice.random() < 0.2
    a = dice.randrange(2) if explore else int(Q[state][1] > Q[state][0])
    gain, after = week(state, a)
    tried[state][a] += 1
    step = 1 / tried[state][a] ** 0.7
    Q[state][a] += step * (gain + G * max(Q[after]) - Q[state][a])
    state = after
    if n in (100, 1000, 10_000, 100_000, 1_000_000):
        plan = "".join("RF"[q[1] > q[0]] for q in Q)
        print(f"{n:9,} weeks: {plan}", [round(max(q), 1) for q in Q])
