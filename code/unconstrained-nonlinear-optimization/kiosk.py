import numpy as np
from scipy.optimize import minimize

homes = np.array([[0, 0], [8, 1], [3, 7], [9, 9], [1, 4]], dtype=float)


def walk(p, people):
    return people @ np.linalg.norm(homes - p, axis=1)


def kiosk(people):
    p = people @ homes / people.sum()  # start at the average
    for _ in range(500):
        far = np.linalg.norm(homes - p, axis=1)
        if far.min() < 1e-9:
            break
        p = (people / far) @ homes / (people / far).sum()
    return p


for fourth in (10, 20, 40):
    people = np.array([10, 10, 10, fourth, 10])
    average = people @ homes / people.sum()
    ours = kiosk(people)
    library = minimize(walk, [4, 4], args=(people,), method="Nelder-Mead").x
    print(f"people {people}")
    for name, p in dict(average=average, ours=ours, library=library).items():
        place = f"({p[0]:.2f}, {p[1]:.2f})"
        print(f"  {name:8} {place}  walk {walk(p, people):7.2f}")
