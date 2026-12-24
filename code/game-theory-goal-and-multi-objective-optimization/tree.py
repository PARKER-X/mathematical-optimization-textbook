chance = {"boom": 0.4, "bust": 0.6}
gain = {"expand": {"boom": 200, "bust": -80},
        "stay": {"boom": 90, "bust": 30}}
good_news = {"boom": 0.80, "bust": 0.25}  # a pilot shop does well


def decide(chance):
    worth = {d: sum(chance[s] * gain[d][s] for s in chance) for d in gain}
    choice = max(worth, key=worth.get)
    return choice, worth[choice]


print("now:", decide(chance))
known = sum(p * max(gain[d][s] for d in gain) for s, p in chance.items())
print("if we knew the future:", known)

total = 0
for news in ("good", "bad"):
    joint = {s: p * (good_news[s] if news == "good" else 1 - good_news[s])
             for s, p in chance.items()}
    how_often = sum(joint.values())
    after = {s: p / how_often for s, p in joint.items()}
    choice, worth = decide(after)
    total += how_often * worth
    print(f"{news} news ({how_often:.2f}): boom {after['boom']:.3f},",
          f"{choice}, {worth:.2f}")
print("with the pilot shop:", round(total, 2))
