import io
import re
import sys
from contextlib import redirect_stdout

from book import given, same, says

CODE = "../code/project-inventory-and-workforce"
sys.path.append(CODE)
import by_stock
import roster
import shifts
from orders import MONTH, best_orders, follow

demand, start = MONTH["demand"], MONTH["start"]


def month(**change):
    return best_orders(**{**MONTH, **change})


def priced(orders, truck=250):
    stock = follow(orders, **MONTH)
    return truck * sum(q > 0 for q in orders) + 12 * sum(orders) + 1.5 * sum(stock)


# The data
says("with at least # bags and each order has between # and #", 30, 80, 400)
says("It ends with $160 - 120 = #$ bags. That is more than #", start - demand[0], 30)
given("ends with $160 - 120", "stock and sales of the first week")
says("If there had been # bags at the start, the week would end with #", 140, 140 - demand[0])
assert month(start=140) is None
given("Let $t$ be a week, from 1 to 4", "four weeks")
given("1 if there is an order in week $t$, 0 if not", "a yes or no")
says("| bags sold in week $t$ | #, #, #, # |", *demand)
says("bags in stock at the start | #", start)
says("the one with the # USD and the one with the # bags", 1.5, 30)
for words in ["week $t - 1$", "In week 1 nothing arrives", "for } t = 2, 3, 4", "80 \\, z_t \\le q_t \\le 400 \\, z_t, \\qquad s_t \\ge 30", "An order has 80 to 400 bags", "250 \\, z_t + 12 \\, q_t + 1.5 \\, s_t", "write week 1 and week 2 yourself", "after week 4", "the end of week 4,", "An order in week 4 arrives"]:
    given(words, "the weeks and the data of the message")

# Lines left out
says("sets each $s_t$ to # and orders nothing. It pays # USD for a month in which # bags are sold", 30, int(4 * 30 * 1.5), sum(demand))
jit = [170, 150, 200, 0]
says("pays for no truck: # USD", priced(jit, truck=0))
same(month(truck=0)[0], priced(jit, truck=0))

# By hand
says("$120 + 180 + 150 + 200 = #$ bags are sold, and # have to be left. There are # at the start. So $650 + 30 - 160 = #$ bags", sum(demand), 30, start, sum(demand) + 30 - start)
given("$120 + 180 + 150 + 200", "the sales, checked above")
given("So $650 + 30 - 160", "checked above")
bags = sum(demand) + 30 - start
says("They cost $520 \\times 12 = #$ USD", bags * 12)
given("cost $520 \\times 12", "checked above")
says("brings at most # bags", 400)
assert bags > 400
says("Each truck costs # USD, so few large orders are good. Each bag costs # USD", 250, 1.5)
says("The orders are #, # and #, and the stock at the end of the weeks is #, #, # and #, together #", jit[:3], follow(jit, **MONTH), sum(follow(jit, **MONTH)))
says("$6{,}240 + 750 + 1.5 \\times 130 = #$ USD", priced(jit))
given("That is $6{,}240 + 750 + 1.5 \\times 130", "bags, three trucks and stock, checked above")
two, early = [320, 0, 200, 0], [170, 350, 0, 0]
given("the first has to come in week 1, or week 2 is short", "week 2 needs more than the stock")
says("in week 3, the first brings $170 + 150 = #$ bags, and # of them", 320, 150)
given("If the second comes in week 3", "a week")
given("brings $170 + 150", "checked above")
says("That saves # USD for a truck and costs $150 \\times 1.5 = #$ USD for waiting: # USD", 250, 150 * 1.5, priced(two))
given("costs $150 \\times 1.5", "checked above")
says("comes in week 2, the # bags for week 4 wait one week longer, which costs # USD", 200, 300)
given("If the second comes in week 2, the 200 bags for week 4", "weeks")
same(priced(early) - priced(jit), 300 - 250)
says("the best plan is # bags in week 1 and # in week 3, for # USD", 320, 200, 7160)
given("320 bags in week 1 and 200 in week 3", "weeks")
cost, orders = month()
same([cost, *orders], [priced(two), *two])
same([by_stock.cost, *by_stock.orders], [cost, *orders])
says("The comparison of # with #", 225, 250)
says("If a truck cost less than # USD, three", 225)
same([sum(q > 0 for q in month(truck=t)[1]) for t in (224, 226)], [3, 2])
says("offers # USD changes nothing about the orders, and one who offers # USD does", 240, 200)
same(month(truck=240)[1], two)
same(month(truck=200)[1], jit)
given("in 1958", "the year of the paper, in the bibliography")

# What to tell Kim
says("Order # bags today and # in two weeks. The month costs # USD, of which # USD are the bags themselves. At most # USD", 320, 200, cost, bags * 12, cost - bags * 12)
given("a budget of 7,000 dollars", "the cost of the month, roughly")
says("Ordering every week costs # USD more", priced(jit) - cost)
given("*What is behind the 30 bags.*", "the message")
stock = follow(orders, **MONTH)
same(sum(s in (30, 40) for s in stock), 3)
given("end with 40 or 30 bags", "checked above")

# An uncertain forecast
says("the shops *will* sell #, #, # and # bags", *demand)
given("the reserve of 30 bags has to carry", "the message")
given("invent 100,000 months", "the number in uncertain.py")
given("typically by 20%", "the number in uncertain.py")
out = io.StringIO()
with redirect_stdout(out):
    import uncertain
rows = {}
for line in out.getvalue().splitlines()[1:]:
    reserve, plan, empty, missing = re.fullmatch(r"\s*(\d+)\s+([\d,]+) USD\s+(\d+)%\s+([\d.]+)", line).groups()
    rows[int(reserve)] = int(plan.replace(",", "")), int(empty), float(missing)
says("With # bags, the shelf is empty at some point in #% of the months", 30, rows[30][1])
says("With # bags it is #%", 90, rows[90][1])
extra = rows[60][0] - rows[30][0]
says("From a reserve of # to one of #, the plan costs $7{,}025 - 6{,}530 = #$ USD more. But # USD of that are # bags", 30, 60, extra, 30 * 12, 30)
given("costs $7{,}025 - 6{,}530", "the output of uncertain.py, checked above")
same([rows[60][0], rows[30][0]], [7025, 6530])
says("the cost of keeping # bags for three weeks, $30 \\times 3 \\times 1.5 = #$ USD", 30, extra - 360)
given("three weeks, $30 \\times 3 \\times 1.5", "checked above")
fewer = [round(rows[a][2] - rows[b][2], 1) for a, b in [(30, 60), (60, 90)]]
says("For this, # bags fewer are missing", fewer[0])
says("costs # USD. From # to #, the same # USD avoid only # bags, or # USD each", round(135 / fewer[0]), 60, 90, 135, fewer[1], round(135 / fewer[1]))
given("a few dollars, 30 bags are plenty", "the smallest reserve in the comparison")
given("it may be 50 USD, and then 90 bags are cheap", "an example above the 29 USD")

# The week on the way
late_cost, late = best_orders(**MONTH, weeks_on_the_way=0)
says("# bags in week 2 and # in week 4, for # USD", late[1], late[3], late_cost)
given("320 bags in week 2 and 200 in week 4", "weeks")
given("In week 2, nothing arrives, because nothing was ordered in week 1", "the plan, checked above")
gone = follow(late, **MONTH)
says("The shops want # bags and have #. So # are missing", demand[1], gone[0], -gone[1])
given("The bags ordered in week 4", "a week")
given("a discount above 300 bags", "an example")

# Shifts
says("exactly #, #, # and #, together # blocks of four hours", *shifts.NEED, sum(shifts.NEED))
given("From 10 to 14, both the morning", "the parts of the day")
given("A 1 means present", "the table")
names = ["06 to 10", "10 to 14", "14 to 18", "18 to 22"]
for t, name in enumerate(names):
    given(f"| {name} | {' | '.join(str(shifts.COVERS[s][t]) for s in shifts.PAY)} | {shifts.NEED[t]} |", "the message")
says("| Pay | # USD | # USD | # USD |", *shifts.PAY.values())
given("160 m + 170 d + 180 a", "the pay")
given("m \\ge 2, \\quad m + d \\ge 5, \\quad d + a \\ge 4, \\quad a \\ge 2", "the need")
given("\\in \\{0, 1, 2, \\dots\\}", "whole people")
given("$a_{ts} = 1$ if", "present or not")
cost, people = shifts.cheapest(shifts.NEED)
says("The best plan has #, # and # people for # USD", *people, cost)
says("for less than # USD", cost)
given("$$160m + 170d + 180a = 160\\,(m + d) + 10\\,(d + a) + 170\\,a.$$", "the same sum, checked below")
for m, d, a in [(1, 0, 0), (0, 1, 0), (0, 0, 1)]:
    same(160 * m + 170 * d + 180 * a, 160 * (m + d) + 10 * (d + a) + 170 * a)
given("$d$ gets $160 + 10$, and $a$ gets $10 + 170$", "checked above")
given("So $m + d \\ge 5$, $d + a \\ge 4$ and $a \\ge 2$", "the need")
says("$$160 \\times 5 + 10 \\times 4 + 170 \\times 2 = #.$$", 160 * 5 + 10 * 4 + 170 * 2)
given("$$160 \\times 5 + 10 \\times 4 + 170 \\times 2", "checked above")
same(160 * 5 + 10 * 4 + 170 * 2, cost)
given("Where do 160, 10 and 170 come from", "the split above")
given("from 06 to 10 is zero", "a part of the day")
for t, name in enumerate(names):
    more, other = shifts.cheapest([n + (i == t) for i, n in enumerate(shifts.NEED)])
    says(f"| {name} | # USD | (#, #, #) |", more - cost, *other)
    given(f"| {name} | {more - cost} USD", "a part of the day, and the cost checked above")
says("One more person from 14 to 18 costs # USD", 10)
given("One more person from 14 to 18", "a part of the day")

# Names
given("until 22 does not begin at 6", "the shifts")
given("which is 1 if person", "a yes or no")
says("$10 \\times 7 \\times 3 = #$ yes-or-no", 210)
given("That is $10 \\times 7 \\times 3", "people, days and shifts")
given("w_{p,d+1,\\text{morning}} \\le 1.", "not both")
final = roster.judge(roster.roster())
same(final["wishes refused"], 1)
same(sum(day == "Sat" for day in roster.DAY_OFF.values()), 4)
same(sum(roster.NEED.values()), 7)
same(roster.judge(roster.roster(rest=False, fair=False))["short nights"], 2)
says("a refused wish counts # and one more late shift for the person who has the most counts #", 10, 1)
given("A roster that is 2% cheaper", "an example")
