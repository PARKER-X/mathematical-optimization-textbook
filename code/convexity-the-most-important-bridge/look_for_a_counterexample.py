import math
import random


def looks_convex(f, low, high, tries=20_000, seed=0):
    """Try random chords. One failure is a proof, many successes are not."""
    rng = random.Random(seed)
    for _ in range(tries):
        x, y = rng.uniform(low, high), rng.uniform(low, high)
        share = rng.random()
        middle = share * x + (1 - share) * y
        chord = share * f(x) + (1 - share) * f(y)
        if f(middle) > chord + 1e-9 * (1 + abs(chord)):
            return f"no: x = {x:.2f}, y = {y:.2f}, share {share:.2f}"
    return "no counterexample found"


CASES = {
    "x^2": (lambda x: x * x, -5, 5),
    "|x - 1|": (lambda x: abs(x - 1), -5, 5),
    "x * log(x)": (lambda x: x * math.log(x), 0.01, 5),
    "max(20x, 30x - 400)": (lambda x: max(20 * x, 30 * x - 400), 0, 80),
    "min(3x, 2x + 100)": (lambda x: min(3 * x, 2 * x + 100), 0, 200),
    "x^2, tiny dent at 2": (
        lambda x: x * x - 0.001 * max(0, 1 - abs(x - 2) / 1e-6), -5, 5),
}
for name, (f, low, high) in CASES.items():
    print(f"{name:21} {looks_convex(f, low, high)}")
