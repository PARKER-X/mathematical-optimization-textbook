from math import log

CURVES = {"search": (120, 0.02), "social media": (90, 0.05), "television": (150, 0.01)}


def orders(channel, spent):
    a, b = CURVES[channel]
    return a * log(1 + b * spent)


def hand_out(budget, step=0.1, channels=CURVES):
    """Gives each small step to the channel where it brings the most"""
    spent = dict.fromkeys(channels, 0.0)
    for _ in range(round(budget / step)):
        best = max(channels, key=lambda c: orders(c, spent[c] + step) - orders(c, spent[c]))
        spent[best] += step
    return spent


def by_price(budget, channels=CURVES):
    """Halves the range of prices until the money that is asked for equals the budget"""
    low, high = 1e-6, 10.0
    while high - low > 1e-12:
        price = (low + high) / 2
        spent = {c: max(0, CURVES[c][0] / price - 1 / CURVES[c][1]) for c in channels}
        low, high = (price, high) if sum(spent.values()) > budget else (low, price)
    return price, spent


def total(spent):
    return sum(orders(c, x) for c, x in spent.items())


if __name__ == "__main__":
    for budget in (50, 200, 400):
        steps, (price, spent) = hand_out(budget), by_price(budget)
        print(f"{budget} thousand: {total(spent):.1f} orders, the last 1,000 USD bring {price:.2f}")
        print("   step by step", {c: round(x, 1) for c, x in steps.items()})
        print("   by the price", {c: round(x, 1) for c, x in spent.items()})
    print(f"all in social media: {orders('social media', 200):.1f} orders")

    # Television needs a film first, and that costs 40 thousand before anybody sees it
    without = total(by_price(200, ["search", "social media"])[1])
    with_film = total(by_price(160)[1])
    print(f"with a film to pay for: {with_film:.1f} orders with television, {without:.1f} without")
