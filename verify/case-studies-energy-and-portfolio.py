import io
import re
import sys
from contextlib import redirect_stdout
from math import comb, sqrt

import numpy as np

from book import given, same, says

CODE = "../code/case-studies-energy-and-portfolio"
sys.path.append(CODE)
with redirect_stdout(io.StringIO()):
    import battery
    import every_battery_plan as every
from by_equations import COVARIANCE, MEAN, least_risk

LOAD, PRICE = battery.LOAD, battery.PRICE
cost, plan = battery.run(LOAD, PRICE, 100)
grid = plan["grid"]
energy = lambda g: sum(p * x for p, x in zip(PRICE, g))
without = energy(LOAD) + 100 * max(LOAD)


# The four hours
says("The bill without it is # USD", without)
given("With periods of 15 minutes, a flow of 4 megawatts gives only 1 megawatt-hour", "a quarter of an hour at 4 megawatts")
says("what the ovens need: #, #, #, #", *LOAD)
says("price of energy: #, #, #, #", *PRICE)
given("e_{t-1} + c_t - d_t, \\qquad e_0 = 0, \\qquad 0 \\le e_t \\le 4, \\qquad 0 \\le c_t, d_t \\le 4", "size and speed in the message")
free = [max(0, x - 4) for x in LOAD]
says("It would cover # MWh in each hour, and the bill would be # USD", 4, energy(free) + 100 * max(free))
says("The peak charge is # USD times", 100)
given("the largest of $g_1, \\dots, g_4$", "four hours")
given("$$g_1 \\le P, \\quad g_2 \\le P, \\quad g_3 \\le P, \\quad g_4 \\le P.$$", "four hours")
says("With hours of #, #, # and #, a value of", *map(round, grid))
given("a value of $P = 50$", "any large number")
says("$P$ costs # USD per megawatt", 100)
given("+ 100 \\, P", "the peak charge")

says("$40 \\times 4 + 60 \\times 8 + 120 \\times 12 + 50 \\times 4 = #$ USD and the peak $100 \\times 12 = #$ USD. Together, # USD", energy(LOAD), 100 * max(LOAD), without)
given("the energy costs $40 \\times 4 + 60 \\times 8 + 120 \\times 12 + 50 \\times 4", "prices times loads, checked above")
given("the peak $100 \\times 12", "checked above")
says("$4 + 8 + 12 = #$ MWh", sum(LOAD[:3]))
given("the ovens need $4 + 8 + 12", "checked above")
says("If # MWh are spread over three hours, one of them has at least #. So no plan has a peak below # megawatts, and the peak charge is at least # USD", 24, 24 // 3, 8, 800)
says("bought at # USD in hour 1 and used at # USD in hour 3. That saves # USD. The battery can deliver at most # of them in hour 3, so # USD", PRICE[0], PRICE[2], PRICE[2] - PRICE[0], 4, 4 * 80)
for words in ["USD in hour 1 and used", "USD in hour 3. That saves", "of them in hour 3, so", "Charge 4 in hour 1 and deliver 4 in hour 3"]:
    given(words, "hours, and the plan checked against the solver")
same([plan["charge"][0], plan["deliver"][2]], [4, 4])
says("The grid then gives #, #, # and #", *map(round, grid))
says("The energy costs $2{,}280 - 320 = #$ USD and the peak is #", energy(grid), round(max(grid)))
given("The energy costs $2{,}280 - 320", "checked above")
says("possible for the sum: # USD", cost)
says("Why # USD is the best bill", cost)
same(every.bills[every.best], cost)
given("A day with 24 hours", "a day")

says("The bill falls from # to # USD, by #%", without, round(cost), round(100 * (1 - cost / without)))
says("# USD come from buying cheap and using dear, and # USD from the lower peak", energy(LOAD) - energy(grid), 100 * (max(LOAD) - max(grid)))
sizes = {(s, p): battery.run(LOAD, PRICE, 100, size=s, power=p)[0] for s in (4, 8) for p in (4, 8)}
same([sizes[8, 4], sizes[4, 8]], [cost, cost])
says("deliver only # megawatts in the one hour that matters", 4)
says("hold only # megawatt-hours", 4)
says("bring the bill down to # USD. For twice the battery, that is only # USD more", round(sizes[8, 8]), round(cost - sizes[8, 8]))

# A whole day
day = {}
for peak_price in (100, 300):
    base = sum(p * x for p, x in zip(battery.price, battery.load)) + peak_price * max(battery.load)
    for size in (4, 16):
        c, p = battery.run(battery.load, battery.price, peak_price, size=size, kept=0.9)
        day[peak_price, size] = base - c, max(p["grid"]), sum(q * (l - g) for q, l, g in zip(battery.price, battery.load, p["grid"]))
given("Look at the 24 hours at the end", "a day")
says("If the highest hour costs # USD per megawatt, the best plan does not lower it", 100)
says("and the peak stays at #", round(day[100, 4][1]))
same(max(battery.load), 12)
says("If it costs # USD, the same battery on the same day lowers the peak to #", 300, day[300, 4][1])
assert day[300, 4][2] < day[100, 4][2]
says("The first # MWh save # USD a day, and four times as much battery saves # USD, which is # times as much", 4, round(day[100, 4][0]), round(day[100, 16][0]), day[100, 16][0] / day[100, 4][0])

# Sunday
loose, both = battery.run(LOAD, battery.sunday, 0, kept=0.9)
strict, _ = battery.run(LOAD, battery.sunday, 0, kept=0.9, one_way=True)
given("the price is −30 USD in hour 2 and −20 USD in hour 3, and the battery keeps 90%", "the numbers in battery.py")
same(battery.sunday[1:3], [-30, -20])
same(round(loose), -456)
same(round(strict), -449)
given("a bill of −456 USD", "checked above")
given("the bill is −449 USD", "checked above")
given("But look at hour 3", "an hour")
says("takes in # MWh *and* delivers # MWh at the same time", round(both["charge"][2]), both["deliver"][2])

# The portfolio
given("while the expected return is at least 11% a year and the shares add up to 100%", "the message")
given("With 11% on average and a standard deviation of 11%", "the answer, rounded")
given("did in 1952", "the year of the paper, in the bibliography")
says("bonds, value, growth, technology | #%, #%, #%, #% |", *(round(100 * m) for m in MEAN))
alone = 100 * np.sqrt(np.diag(COVARIANCE))
says("standard deviation of a fund alone | #%, #%, #%, #% |", *alone)
for name, row in zip(["Bonds", "Value", "Growth", "Technology"], COVARIANCE):
    says(f"| {name} | # | # | # | # |", *row)
assert alone[3] > 2 * alone[0]
given("with shares $w_1$ and $w_2$, the variance of the mix is $$C_{11} w_1^2 + C_{22} w_2^2 + 2 C_{12} w_1 w_2.$$", "the square of a sum") 
says("the variance is #, and the standard deviation $\\sqrt{0.015} = #\\%$", COVARIANCE[0, 0], alone[0])
given("$\\sqrt{0.015}", "checked above")
mix = np.array([0.9, 0, 0, 0.1])
says("*10% in technology:* $0.015 \\times 0.81 + 0.095 \\times 0.01 + 2 \\times 0.001 \\times 0.09 = #$", mix @ COVARIANCE @ mix)
given("*10% in technology:* $0.015 \\times 0.81 + 0.095 \\times 0.01 + 2 \\times 0.001 \\times 0.09", "checked above")
says("is $\\sqrt{0.01328} = #\\%$, and the expected return rises from #% to #%", 100 * sqrt(mix @ COVARIANCE @ mix), 7, 100 * MEAN @ mix)
given("$\\sqrt{0.01328}", "checked above")
given("A share of 10% enters with 1%", "0.1 squared")
given("while the 90% of bonds enter with 81%", "0.9 squared")
given("The part $2 C_{12} w_1 w_2$", "the formula above")
given("r_i w_i \\ge 0.11, \\quad \\sum_i w_i = 1, \\quad w_i \\ge 0", "the message")
given("expected to earn 11%.", "the message")
given("grows by $2 \\sum_j", "the derivative of a square")
given("the shares still add up to 1", "all the money")
given("The return of 11% and the sum of 100%", "the message")

swing, best = least_risk(0.11)
weight = COVARIANCE @ best
says("| Share | #% | #% | #% | #% |", *(100 * best))
says("| Weight $m_i$ in the swing | # | # | # | # |", *weight)
says("| Expected return | #% | #% | #% | #% |", *(round(100 * m) for m in MEAN))
says("the weight rises by # for # points of return, and from growth to technology again by # for # points", weight[1] - weight[0], 4, weight[3] - weight[2], 4)
b = (weight[1] - weight[0]) / (MEAN[1] - MEAN[0])
same(weight, weight[0] + b * (MEAN - MEAN[0]))

says("#% bonds, #% value, #% growth and #% technology. It is expected to earn #% and swings by #%", *(100 * best), 11, 100 * swing)
says("would earn the same and swing by #%", alone[1])
s14, s17 = (100 * least_risk(t)[0] for t in (0.14, 0.17))
says("For #%, the swing is #%. For #%, it is #%", 14, s14, 17, s17)
says("cost # points of swing and the next three #", s14 - 100 * swing, s17 - s14)
given("at most 30% in each fund", "the news in the case")

# Estimates
out = io.StringIO()
with redirect_stdout(out):
    import estimates
lines = out.getvalue()
truth = {}
for years, promised, _, earns, _, low, high in re.findall(r"from +(\d+) years: promised (\d+)% and ([\d.]+)%, in truth ([\d.]+)% and ([\d.]+)%\s+share of technology between (\d+)% and (\d+)%", lines):
    truth[int(years)] = float(earns), int(low), int(high)
given("from 5, 10 or 40 years of monthly returns", "the numbers in estimates.py")
given("a target of 14%", "the number in estimates.py")
says("Promised #%, delivered #%", 14, truth[10][0])
says("the mix promises #%. In truth such mixes earn #%", 14, truth[10][0])
says("anywhere between #% and #%, although the true best share is #%", truth[10][1], truth[10][2], 100 * least_risk(0.14)[1][3])
says("They promise #% and deliver #%", 14, truth[40][0])
given("Limits like the 30%", "the news in the case")

says("There are # groups of funds", sum(comb(4, k) for k in range(1, 5)))
given("For 40 funds", "an example")
assert 2**40 > 1e12

given("If it was 10 megawatts, everything up to 10 is free", "an example")

# The limit of 30%
import cvxpy as cp

share = cp.Variable(4, nonneg=True)
problem = cp.Problem(cp.Minimize(cp.quad_form(share, COVARIANCE)), [cp.sum(share) == 1, MEAN @ share >= 0.11, share <= 0.3])
problem.solve(solver=cp.CLARABEL)
says("\"With at most #% per fund, the swing rises from #% to #%.\"", 30, 100 * swing, 100 * sqrt(problem.value))
says("at most #% in each fund, makes the mix swing more. It also earns a little more than was asked for, #%, because within these limits no mix earns as little as #%", 30, 100 * MEAN @ share.value, 11)
assert 0.3 * MEAN[:3].sum() + 0.1 * MEAN[3] > 0.11
