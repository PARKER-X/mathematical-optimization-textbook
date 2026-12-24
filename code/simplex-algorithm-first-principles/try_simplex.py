from simplex import simplex


def show(values):
    return "(" + ", ".join(str(v) for v in values) + ")"


problems = {
    "Two products": ([40, 50], [[2, 1], [1, 2]], [100, 80]),
    "Three products": (
        [40, 50, 60], [[2, 1, 2], [1, 2, 2], [1, 0, 1]], [100, 80, 30]
    ),
    # Valves, pumps, and hours of machining and assembly at 8 and 15 USD
    "Overtime without a limit": (
        [40, 50, -8, -15], [[2, 1, -1, 0], [1, 2, 0, -1]], [100, 80]
    ),
}

for name, (c, A, b) in problems.items():
    answer = simplex(c, A, b)
    x = answer["x"]
    print(f"{name}: {answer['status']} after {len(answer['pivots'])} pivots")
    print(f"  plan {show(x)}")
    if answer["status"] == "optimal":
        prices = answer["prices"]
        print(f"  profit {answer['value']}, "
              f"one more hour is worth {show(prices)}")
        # The proof: prices of zero or more that cover the profit of
        # every product and add up to this value
        assert all(y >= 0 for y in prices)
        for j in range(len(c)):
            assert sum(y * row[j] for y, row in zip(prices, A)) >= c[j]
        assert sum(y * limit for y, limit in zip(prices, b)) == answer["value"]
    else:
        ray = answer["direction"]
        gain = sum(cj * r for cj, r in zip(c, ray))
        print(f"  keep moving by {show(ray)}: each time {gain} USD more")
        # The proof: this direction uses no limit up and earns something
        assert gain > 0 and all(r >= 0 for r in ray)
        assert all(sum(a * r for a, r in zip(row, ray)) <= 0 for row in A)
print("Every answer passed its proof")
