from math import exp, factorial
from random import Random

# On average 3 calls an hour. Cut the hour into n small pieces. In each
# piece a call comes with the chance 3/n. How likely are 0, 1, ... calls?
for n in (6, 60, 3600):
    p = 3 / n
    row, chance = [], (1 - p) ** n
    for k in range(6):
        row.append(f"{chance:.3f}")
        chance *= (n - k) / (k + 1) * p / (1 - p)
    print(f"{n:4} pieces:", *row)
print("  formula:  ", *(f"{exp(-3) * 3**k / factorial(k):.3f}"
                        for k in range(6)))

# No memory: you waited ten minutes already. How long is it from now?
dice = Random(2)
gaps = [dice.expovariate(3) * 60 for _ in range(300_000)]
late = [gap - 10 for gap in gaps if gap > 10]
print("average gap:", round(sum(gaps) / len(gaps), 1), "minutes")
print("after ten minutes:", round(sum(late) / len(late), 1), "minutes more")
