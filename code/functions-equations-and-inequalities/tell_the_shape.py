def differences(values):
    return [b - a for a, b in zip(values, values[1:])]


def same(numbers):
    """Are they equal, up to 1 percent of the largest?"""
    largest = max(abs(n) for n in numbers)
    return max(numbers) - min(numbers) <= 0.01 * largest


def shape(values):
    """Name the pattern of a table whose x goes up in equal steps."""
    changes = differences(values)
    if same(changes):
        return "a straight line"
    if same(differences(changes)):
        return "a square"
    if all(v > 0 for v in values):
        if same([b / a for a, b in zip(values, values[1:])]):
            return "growth by a factor"
    return "none of the three"


TABLES = {
    "printing cost": [200, 500, 800, 1100, 1400],
    "sales": [0, 1600, 2400, 2400, 1600],
    "subscribers": [100, 120, 144, 173, 207],
    "wages": [400, 800, 1400, 2000, 2600],
}
for name, values in TABLES.items():
    print(f"{name:14} {differences(values)}  {shape(values)}")
