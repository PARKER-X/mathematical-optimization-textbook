from random import Random

# Every day one offer for your car, from 1 to 10 thousand, all equally
# likely. No offer comes back. You have five days.
worth, limits = 0, []
for days_left in range(1, 6):
    limits.append(worth)  # take an offer that is above this
    worth = sum(max(offer, worth) for offer in range(1, 11)) / 10
    print(f"{days_left} days left: worth {worth:.4f}, "
          f"take anything above {limits[-1]:.2f}")

dice, total = Random(1), 0
for _ in range(200_000):
    for days_left in range(5, 0, -1):
        offer = dice.randint(1, 10)
        if offer > limits[days_left - 1]:
            break
    total += offer
print(f"200,000 tries: {total / 200_000:.2f}")
