import numpy as np
from scipy.optimize import linprog

PRICE = np.array([10, 10, 13])  # machine for tables, for chairs, for both
EARN = 30


def plan(futures, chances, fixed=None):
    """The best machines for these futures, and what they earn."""
    n = len(futures)
    size = 3 + 4 * n  # 3 machines, then for each future 4 amounts:
    # tables on 1, chairs on 2, tables on 3, chairs on 3
    cost, A, b = np.zeros(size), [], []
    cost[:3] = PRICE
    for w, (tables, chairs) in enumerate(futures):
        t1, c2, t3, c3 = range(3 + 4 * w, 7 + 4 * w)
        cost[t1:c3 + 1] = -EARN * chances[w]
        for used, machine, most in (([t1], 0, 0), ([c2], 1, 0),
                                    ([t3, c3], 2, 0), ([t1, t3], None, tables),
                                    ([c2, c3], None, chairs)):
            row = np.zeros(size)
            row[used] = 1
            if machine is not None:
                row[machine] = -1
            A.append(row)
            b.append(most)
    bounds = [(0, None)] * size
    if fixed is not None:
        bounds[:3] = [(x, x) for x in fixed]
    result = linprog(cost, A, b, bounds=bounds)
    return abs(result.x[:3].round(4)), round(-result.fun, 2)


if __name__ == "__main__":
    futures, third = [(100, 20), (60, 60), (20, 100)], [1 / 3] * 3
    average, promise = plan([(60, 60)], [1])
    print("plan for the average:", average, "promises", promise)
    print("  and earns", plan(futures, third, fixed=average)[1])
    best, earns = plan(futures, third)
    print("plan for all futures:", best, "earns", earns)
    known = [plan([future], [1]) for future in futures]
    for future, (machines, earned) in zip(futures, known):
        print(f"  if we knew {future}:", machines, earned)
    print("with a crystal ball:", round(np.mean([e for _, e in known]), 2))
