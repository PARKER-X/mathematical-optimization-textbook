import io
import re
import sys
from contextlib import redirect_stdout
from itertools import product
from math import log

from book import given, same, says

sys.path.append("../code/case-studies-telecom-pricing-capital")
out = {}
for name in ("ways", "lists"):
    with redirect_stdout(io.StringIO()):
        out[name] = __import__(name)
ways, lists = out["ways"], out["lists"]
from split import CURVES, by_price, orders, total
from traffic import CABLES, CUSTOMERS, route

# The network
given("At S, everything has to leave: $x_{SA} + x_{SB} = 8$", "the message")
given("We could write that 8 arrive", "the message")
given("$y_{AT} + y_{AB} = 6$", "the message")
C = {"".join(c): cost for c, (_, cost) in CABLES.items()}
sat, sabt, sbt, at, abt = C["SA"] + C["AT"], C["SA"] + C["AB"] + C["BT"], C["SB"] + C["BT"], C["AT"], C["AB"] + C["BT"]
says("Video pays $2 + 2 = #$ USD per gigabit, and the office park pays #. That is $8 \\times 4 + 6 \\times 2 = #$ USD", sat, at, 8 * sat + 6 * at)
given("Video pays $2 + 2", "checked above")
given("That is $8 \\times 4 + 6 \\times 2", "checked above")
says("would carry # gigabits, and it can carry #", 14, CABLES["A", "T"][0])
says("*So # gigabits have to go", 14 - 9)
says("| Video | S–A–T for # USD | S–A–B–T for # USD | # USD |", sat, sabt, sabt - sat)
says("| Video | S–A–T for # USD | S–B–T for # USD | # USD |", sat, sbt, sbt - sat)
says("| Office park | A–T for # USD | A–B–T for # USD | # USD |", at, abt, abt - at)
cost, prices = route(CABLES, CUSTOMERS)
says("Both moves for # USD use the cable from A to B, which carries #. So at most # of the # gigabits can move for # USD, and the other # cost # USD each", 3, 3, 3, 5, 3, 2, 4)
says("cheaper than $44 + 3 \\times 3 + 2 \\times 4 = #$ USD", round(cost))
given("cheaper than $44 + 3 \\times 3 + 2 \\times 4", "checked above")
says("# gigabits of the office park go directly. The video company sends # over A to T, # over A and B, and # over B. That costs # USD", 6, 3, 3, 2, 61)
assert (61, (3, 3, 2), (6, 0)) in ways.found
given("the 3 cheap moves", "checked above")
says("four plans in whole gigabits that cost # USD", 61)
same(sum(c == 61 for c, *_ in ways.found), 4)
says("*The plan* as above, for # USD", 61)
says("would save # USD: a gigabit of video could move from the way for # USD to the way for #. One more from A to B would save only # USD", round(prices["A", "T"]), sbt, sat, round(prices["A", "B"]))
same(sum(p > 1e-6 for p in prices.values()), 2)
stops = ["".join(c) for c in CABLES if route({k: v for k, v in CABLES.items() if k != c}, CUSTOMERS)[0] is None]
assert stops == ["SB", "AT", "BT"]
given("more important than the 61 USD", "the cost")
saved = open("../code/case-studies-telecom-pricing-capital/traffic.py.out", encoding="utf-8").read()
cables, amounts = re.search(r"(\d+) cables, 40 customers, ([\d,]+) amounts", saved).groups()
says("# amounts are decided", int(amounts.replace(",", "")))
says("# of #. Everything that Jules can gain by building is at these #", int(re.search(r"(\d+) cables have a price", saved)[1]), int(cables), 20)
says("The # gigabits of video would fill", 8)
single = min(
    (sum(C[c] * n for way, n in ((v, 8), (o, 6)) for c in way) for v in ways.VIDEO for o in ways.OFFICE
     if all(8 * (c in v) + 6 * (c in o) <= ways.CARRIES[c] for c in ways.CARRIES)),
)
says("That costs $8 \\times 8 + 6 \\times 2 = #$ USD", single)
given("That costs $8 \\times 8 + 6 \\times 2", "checked above")

# Advertising
says("Split at most # thousand USD", 200)
given("\\alpha \\ln(1 + \\beta x)", "the shape of the curve")
for label, name in [("Search", "search"), ("Social media", "social media"), ("Television", "television")]:
    a, b = CURVES[name]
    says(f"| {label} | # | # | # |", a, b, a * b)
given("Orders from the first 1,000 USD, about", "the unit is a thousand")
given("$1/\\beta$ is the amount at which the slope has fallen to half", "1 / (1 + 1)")
says("after # thousand. Television", round(1 / CURVES["social media"][1]))
given("\\alpha_i \\ln(1 + \\beta_i x_i) \\qquad \\text{so that} \\quad \\sum_i x_i \\le 200, \\quad x_i \\ge 0", "the message")
given("compare the *next* 1,000 USD", "the unit")
given("The slope of a curve is what the next 1,000 USD bring", "the unit")
given("\\frac{\\alpha \\beta}{1 + \\beta x}", "the derivative of the curve")
same((orders("search", 50 + 1e-5) - orders("search", 50 - 1e-5)) / 2e-5, 120 * 0.02 / (1 + 0.02 * 50))
given("- \\frac{1}{\\beta}.", "solved for x")
price, spent = by_price(200)
tops, shifts = sum(a for a, _ in CURVES.values()), round(sum(1 / b for _, b in CURVES.values()))
says("\\frac{120 + 90 + 150}{p} - (50 + 20 + 100) = \\frac{#}{p} - # = 200.", tops, shifts)
given("\\frac{120 + 90 + 150}{p} - (50 + 20 + 100)", "the two numbers of each channel, checked above")
given("= 200.$$", "the budget")
says("So $p = 360 / 370 = #$", price)
given("$p = 360 / 370", "360 over 200 plus 170")
same(price, 360 / 370)
says("Search gets $120 / 0.973 - 50 = #$ thousand USD, social media $90 / 0.973 - 20 = #$, and television $150 / 0.973 - 100 = #$", *spent.values())
given("gets $120 / 0.973 - 50", "checked above")
given("social media $90 / 0.973 - 20", "checked above")
given("television $150 / 0.973 - 100", "checked above")
says("# orders for the first 1,000 USD against # and #", 4.5, 2.4, 1.5)
given("for the first 1,000 USD against", "the unit")
alone, best = orders("social media", 200), total(spent)
says("So put # thousand there. They bring $90 \\ln(1 + 0.05 \\times 200) = 90 \\ln 11 = #$ orders. The best split brings #, or #% more", 200, alone, best, round(100 * (best / alone - 1)))
given("They bring $90 \\ln(1 + 0.05 \\times 200) = 90 \\ln 11", "checked above")
says("The number # is true for the first 1,000 USD. For the last of the # it is $4.5 / 11 = #$", 4.5, 200, 4.5 / 11)
given("true for the first 1,000 USD", "the unit")
given("$4.5 / 11", "checked above")
given("brought 3 orders per 1,000 USD last quarter and search only 2", "an example")
says("about # thousand for search, # for social media and # for television, for # orders", round(spent["search"]), 73, round(spent["television"]), round(best))
assert 72.4 < spent["social media"] < 73
says("The last 1,000 USD bring # orders, in every channel", price)
given("The last 1,000 USD bring", "the unit")
given("costs a little more than 1,000 USD at the margin", "1,000 / 0.973 is 1,028")
says("the average order costs only # USD", round(200_000 / best))
given("got 10 thousand then", "an example")
says("nobody knows what # bring", round(spent["television"]))

# The film
says("It costs # thousand USD", 40)
p2, two = by_price(200, ["search", "social media"])
says("share the # thousand, and their last 1,000 USD bring $210 / 270 = #$ orders. Television's first 1,000 USD for showing the film bring #", 200, p2, 1.5)
given("their last 1,000 USD bring $210 / 270", "checked above")
given("Television's first 1,000 USD", "the unit")
says("only # thousand are left for showing anything. The best split of them brings # orders. Without television there are #", 160, total(by_price(160)[1]), total(two))
given("flat for the first 40 thousand", "the film")
says("With # thousand, television is worth its film", 400)
assert total(by_price(360)[1]) > total(by_price(400, ["search", "social media"])[1])
given("in steps of 100 USD", "the step in split.py")
saved = open("../code/case-studies-telecom-pricing-capital/curve.py.out", encoding="utf-8").read()
promise, real = map(float, re.search(r"50 straight lines for each: promises ([\d.]+), brings ([\d.]+)", saved).groups())
says("With # lines, the difference is # orders", 50, promise - real)

# Projects
says("for at most # thousand USD", 100)
given("If they could earn 8% a year", "an example")
says("1,000 USD in a year are worth $1{,}000 / 1.08 = #$ USD now", round(1000 / 1.08))
given("1,000 USD in a year are worth $1{,}000 / 1.08", "checked above")
given("$p_i$ is 1 if project", "a yes or no")
given("p_3 \\le p_1, \\qquad p_2 + p_4 \\le 1", "the message")
for p1, p3 in product([0, 1], repeat=2):
    given(f"| {p1} | {p3} | {'yes' if p3 <= p1 else 'no'} | {p3} ≤ {p1} {'holds' if p3 <= p1 else 'is broken'} |", "all four cases")
cost, worth = lists.COST, lists.WORTH
ratio = [w / c for w, c in zip(worth, cost)]
says("bring # per dollar, the large line #, the software #, the small line # and the roof #", ratio[2], ratio[3], ratio[0], ratio[1], ratio[4])


def best_list(rule=lists.allowed, budget=100):
    fits = [s for s in product([0, 1], repeat=5) if rule(s) and lists.total(cost, s) <= budget]
    return max(fits, key=lambda s: lists.total(worth, s))


same(best_list(), [1, 1, 0, 0, 1])
says("Why nothing beats # thousand", lists.total(worth, best_list()))
says("*With the large line,* # thousand are left", 100 - cost[3])
says("Software: 95 + 75 = #. Roof: 95 + 45 = #", 170, 140)
given("Software: 95 + 75", "checked above")
given("Roof: 95 + 45", "checked above")
says("cost $40 + 35 + 30 + 25 = #$ thousand together, for #. At least # thousand", 130, 245, 30)
given("cost $40 + 35 + 30 + 25", "checked above")
says("removes exactly # and loses # of value. Leaving out the small line removes # and loses #", cost[2], worth[2], cost[1], worth[1])
says("for # thousand. It costs exactly #", 185, lists.total(cost, best_list()))
given("fit together into 100 thousand", "the budget")
given("writes $p_1 \\le p_3$ instead of $p_3 \\le p_1$", "the wrong line")
wrong = best_list(lambda s: s[0] <= s[2] and s[1] + s[3] <= 1)
same(wrong, [1, 0, 1, 0, 1])
says("software, reports and roof, for # thousand. Toni checks the list. It costs # thousand", lists.total(worth, wrong), lists.total(cost, wrong))
says("The list is only # thousand worse", 185 - 180)
says("trying all # lists that follow", len(lists.lists))
value = {b: lists.total(worth, best_list(budget=b)) for b in (100, 105, 110)}
says("With # thousand more, the value rises by # thousand. With the next # thousand, it does not rise", 5, value[105] - value[100], 5)
same(value[110], value[105])

given("Suppose there are 30 projects", "the number in three_years.py")
given("There are 450 thousand in each", "the number in three_years.py")
given("Now $p_{iy}$ is 1 if", "a yes or no")
saved = open("../code/case-studies-telecom-pricing-capital/three_years.py.out", encoding="utf-8").read()
plans = [(int(w.replace(",", "")), int(rest)) for w, rest in re.findall(r"worth ([\d,]+), still to pay in year four: (\d+)", saved)]
says("# thousand are still to be paid", plans[0][1])
says("With a limit of # thousand for year four, the plan is worth # thousand instead of #", 100, plans[2][0], plans[0][0])
says("The model finds #% more, which is # thousand", 100 * (plans[2][0] / plans[1][0] - 1), plans[2][0] - plans[1][0])
given("\"the last 1,000 USD\", \"5 thousand more\"", "examples from the cases")
