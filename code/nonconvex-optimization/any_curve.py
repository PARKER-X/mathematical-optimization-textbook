from math import cos, sin


def f(x):
    return 0.12 * x * x + 0.15 * x + 1.1 * cos(1.6 * x) + 1.5


def slope(x):
    return 0.24 * x + 0.15 - 1.76 * sin(1.6 * x)


# The bend is 0.24 - 2.816 cos(1.6 x), so it is never below 0.24 - 2.816
ALPHA = (2.816 - 0.24) / 2


def bottom(low, high):
    """The least value of the bowl f(x) + alpha (x - low)(x - high) below f."""
    a, b = low, high
    for _ in range(60):  # halving on its slope, which only rises
        x = (a + b) / 2
        if slope(x) + ALPHA * (2 * x - low - high) < 0:
            a = x
        else:
            b = x
    return f(x) + ALPHA * (x - low) * (x - high), x


for start in (0.5, -0.5):
    x = start
    for _ in range(500):
        x -= 0.1 * slope(x)
    print(f"downhill from {start:4}: x {x:7.4f}, value {f(x):.4f}")

best, boxes, count, cut = f(0), [(*bottom(-3.5, 3.5), -3.5, 3.5)], 0, 0
while boxes:
    boxes.sort(reverse=True)
    floor, x, low, high = boxes.pop()
    if floor >= best - 1e-6:
        cut += 1
        continue
    count += 1
    if f(x) < best:
        best, place = f(x), x
    if count in (1, 2, 4, 8, 16):
        print(f"box {count:2}: nothing below {floor:8.4f}, best {best:.4f}")
    for ends in ((low, x), (x, high)):
        boxes.append((*bottom(*ends), *ends))
print(f"{count} boxes split, {cut} thrown away: "
      f"x {place:.4f}, value {best:.4f}")
