import sys
from fractions import Fraction as F
from itertools import combinations, product
from math import comb, factorial, log2

from scipy.optimize import linprog

from book import given, same, says

sys.path.append("../code/mathematics-of-decision-making")
from projects import BUDGET, PROJECTS, RULES, pick_in_order, total
from try_all import allowed, try_all


def earns(valves, pumps):
    assert allowed(valves, pumps)
    return 40 * valves + 50 * pumps


# --- The workshop
says("| one valve | # | # | # USD | | one pump | # | # | # USD | | available this week | # | # | |", 2, 1, 40, 1, 2, 50, 100, 80)
says("A pump earns more than a valve, # against # USD", 50, 40)
says("Each needs # assembly hours, so # hours are enough for # pumps. They earn # USD. But they need only # machine hours, and the machines stand still for the other #", 2, 80, 80 / 2, earns(0, 40), 40, 60)
says("Per *assembly* hour, a valve earns # USD and a pump # USD", 40 / 1, 50 / 2)
says("Per *machine* hour, a valve earns # USD and a pump # USD", 40 / 2, 50 / 1)
says("the machines allow # of them. They earn # USD as well, and # assembly hours are left over. So all the simple rules end at # USD", 50, earns(50, 0), 80 - 50, 2000)
says("Take the plan with # pumps and change it a little", 40)
says(r"That frees # assembly hours, enough for # valves. The profit changes by $# \times # - # = #$ USD. The machines need $# \times # - # = #$ hours more, and # are free. So we can make this trade # times. We arrive at # valves and # pumps, and the profit is $# + # \times # = #$ USD",
     2, 2, 2, 40, 50, earns(2, 39) - earns(0, 40), 2, 2, 1, 3, 60, 60 / 3, 2 * 20, 40 - 20, 2000, 20, 30, earns(40, 20))
says("The same trade would need # more machine hours. The opposite trade, # valves less and # pump more, loses # USD. Another trade gives up # valve and makes # pumps in the machine hours that this frees. That would need # more assembly hours. And its opposite, # valve more and # pumps less, loses # USD",
     3, 2, 1, 2 * 40 - 50, 1, 2, 2 * 2 - 1, 1, 2, 2 * 50 - 40)
says("the plan of # pumps looks perfect", 40)
says("There are # plans that fit into the hours, and none is better than # USD", try_all()[0], try_all()[1][0])
assert not allowed(39.5, 21)
given("Perhaps 39.5 valves and 21 pumps", "an example of a plan with a half")
says("the number of plans has grown to #", try_all(10)[0])

# --- The parts
says("The objective is the profit, $#x_1 + #x_2$", 40, 50)
says(r"#x_1 + x_2 &\le # && \text{machine hours} \\ x_1 + #x_2 &\le # && \text{assembly hours} \\ x_1, x_2 &\ge #", 2, 100, 2, 80, 0)
says(r"The plan with # valves and # pumps would earn # USD, more than our best. But it needs $# + # \times # = #$ assembly hours", 30, 30, 40 * 30 + 50 * 30, 30, 2, 30, 90)
says("on Friday afternoon # hours of work are missing", 90 - 80)
alone = linprog([-40, -50], A_ub=[[1, 2]], b_ub=[80])
machines = linprog([-40, -50], A_ub=[[2, 1]], b_ub=[100])
says("# hours make # valves, for # USD. The real workshop has fewer possibilities, so it cannot earn more than # USD. In the same way, without the assembly limit, # pumps would earn # USD", 80, alone.x[0], -alone.fun, 3200, machines.x[1], -machines.fun)
says("we have # USD, and nobody can have more than #. After the trades we have #", 2000, 3200, 2600)
says("it can bring at most # USD more", 3200 - 2600)
given("a gap of 1 percent", "an example")

# --- Counting
says("A city has # thousand USD", BUDGET)
says("| cost | " + "# | " * 10 + "| benefit | " + "# | " * 10, *[c for c, _ in PROJECTS.values()], *[b for _, b in PROJECTS.values()])
picks = {rule: pick_in_order(key) for rule, key in RULES.items()}
assert picks == {"largest benefit": ["C", "G", "H"], "cheapest first": ["F", "H", "I", "J"], "benefit per USD": ["C", "F", "I", "J"]}
says("This uses the whole budget and brings #. Take the cheapest first: J, I, F and H bring #. Take the best benefit per dollar first: J, I, C and F bring #, and then nothing else fits, although # thousand USD are left",
     *[total(p, 1) for p in picks.values()], BUDGET - total(picks["benefit per USD"], 0))
same(total(picks["largest benefit"], 0), BUDGET)
choices = [c for size in range(11) for c in combinations(PROJECTS, size)]
possible = [c for c in choices if total(c, 0) <= BUDGET]
best = max(possible, key=lambda c: total(c, 1))
assert best == ("C", "D", "H", "J") and total(best, 0) == BUDGET
same(sum(total(c, 1) == total(best, 1) for c in possible), 1)
says(r"$# \times # \times \dots \times # = #^{#} = #$ choices, and # of them stay within the budget. The best is C, D, H and J. It uses the whole budget and brings #", 2, 2, 2, 2, 10, len(choices), len(possible), total(best, 1))
says("still it loses # thousand USD", total(best, 1) - total(picks["benefit per USD"], 1))
ranking = sorted(PROJECTS, key=lambda p: -PROJECTS[p][1] / PROJECTS[p][0])
assert ranking[1] == "I" and total("IF", 0) + 22 >= total("DH", 0)
says("Now suppose the city has # proposals", 60)
says("there are $#^n$ possible plans. A computer that is # times faster can try all plans for exactly # more", 2, 2**10, 10)
says("With one decision there are # plans. If there are $#^{n-#}$ plans for the first $n - #$ decisions", 2, 2, 1, 1)
says(r"That gives $# \times #^{n-#} = #^n$", 2, 2, 1, 2)
says(r"looks at $# \times #^n = #^{#} \times #^n = #^{n+#}$ plans in the time that the old one needs for $#^n$", 1024, 2, 2, 10, 2, 2, 10, 2)
year = 1e9 * 365.25 * 24 * 3600
says("In a whole year it can do all plans for # yes-or-no decisions. For # it already needs # years", int(log2(year)), 60, round(2**60 / year))


def trips(n):
    return factorial(n - 1) // 2


def places(speed):
    return max(n for n in range(4, 40) if trips(n) <= speed * year)


says("There are $n - #$ choices for the next place, $n - #$ for the one after it", 1, 2)
says("So there are $(n-#)!/#$, where $(n-#)!$ is the product of all whole numbers up to $n - #$. For # places that is #. For # places it is about # million billion. In a year our computer manages # places, and with a thousand times the speed it manages #",
     1, 2, 1, 1, 10, trips(10), 20, round(trips(20) / 1e15), places(1), places(1000))
says("It did not try # plans. The last line of the output shows how it knows that it may stop: it has a bound, and the bound is #", 1024, 179)

# --- The shake
says("at least # grams of protein and # kilocalories", 30, 200)
given("| oats | 0.02 USD | 0.15 g | 4 kcal | | whey | 0.06 USD | 0.80 g | 4 kcal |", "data of the example")
says(r"the cost $#x_1 + #x_2$", 0.02, 0.06)
says(r"#x_1 + #x_2 &\ge # && \text{protein} \\ #x_1 + #x_2 &\ge # && \text{energy}", 0.15, 0.80, 30, 4, 4, 200)
shake = linprog([0.02, 0.06], A_ub=[[-0.15, -0.80], [-4, -4]], b_ub=[-30, -200])
says("the shake weighs at least # grams", 200 / 4)
says("# grams of whey have # grams of protein, # more than needed, and cost # USD", 50, 0.8 * 50, 10, 0.06 * 50)
says("replace # gram of whey with # gram of oats. The weight stays, the protein falls by # grams, and the cost falls by # USD", 1, 1, 0.80 - 0.15, 0.06 - 0.02)
says(r"$# / # \approx #$ times. The result is # grams of oats and # grams of whey, for # USD", 10, 0.65, 10 / 0.65, *shake.x, shake.fun)
says("With whey alone, # grams are enough", 30 / 0.8)
assert 4 * 37.5 < 200
says("With oats alone, # grams are needed for the protein, and they cost # USD", 30 / 0.15, 0.02 * 200)

says("Today # parcels are waiting. # can be delivered on time, and # have such far addresses", 100, 90, 10)
says("refuse the # difficult parcels. Then # of # are on time, which is # percent. The old, honest plan reaches only # percent", 10, 90, 90, 100, 90)
says("Then # is the best result in both plans", 90)

# --- Practice
says("The # in the table is", 2)
says("only then may it be compared with # machine hours", 100)
given('"We always make at least 10." Why? What would happen with 9?', "an example")
given('"This plan is at most 1 percent away', "an example of a sentence")
given('"Gap 0.0098"', "an example of a sentence")

# --- Exercises
says("A loaf earns # USD, needs # kg of flour and # minutes in the oven. A baguette earns # USD, needs # kg of flour and # minutes. There are # kg of flour and # minutes", 4, 0.5, 20, 2.50, 0.25, 15, 50, 480)
says("the plan with # loaves and # baguettes, and improve", 18, 8)
says("the profit $#x_1 + #x_2$ in USD a day", 4, 2.5)
says(r"#x_1 + #x_2 &\le # && \text{kg of flour} \\ #x_1 + #x_2 &\le # && \text{oven minutes} \\ x_1, x_2 &\ge #", 0.5, 0.25, 50, 20, 15, 480, 0)
says("It needs $# + # = #$ kg of flour, and # kg are left. It needs $# + # = #$ oven minutes, and none are left. So it is feasible, and it earns $# + # = #$ USD", 9, 2, 11, 50 - 11, 360, 120, 480, 72, 20, 92)
same([0.5 * 18, 0.25 * 8, 20 * 18, 15 * 8, 4 * 18, 2.5 * 8], [9, 2, 360, 120, 72, 20])
says("Per minute, a loaf earns # USD and a baguette about # USD. Give up # baguettes, which frees # minutes, and bake # loaves: $# - # = #$ USD more. Do it twice, and you have # loaves and no baguettes, for # USD",
     4 / 20, round(2.5 / 15, 3), 4, 4 * 15, 60 / 20, 12, 10, 2, 18 + 6, 4 * 24)
bakery = linprog([-4, -2.5], A_ub=[[0.5, 0.25], [20, 15]], b_ub=[50, 480])
says("each oven minute earns at most # USD, and # minutes earn at most # USD", 0.20, 480, -bakery.fun)
given("the number of parcels on truck 3, the size of truck 3, the time at which truck 3 leaves", "a name")
given("the parcels on truck 3 and", "a name")

change = linprog([-40, -50, 18], A_ub=[[2, 1, 0], [1, 2, -1]], b_ub=[100, 80], bounds=[(0, 35), (0, None), (0, 15)])
none = linprog([-40, -50], A_ub=[[2, 1], [1, 2]], b_ub=[100, 80], bounds=[(0, 35), (0, None)])
says("at most # valves can be sold this week. On the other hand, up to # additional assembly hours can be bought at # USD", 35, 15, 18)
says(r"\quad #x_1 + #x_2 - #h \\ & \text{subject to} \\ & \quad #x_1 + x_2 \le # \\ & \quad x_1 + #x_2 \le # + h \\ & \quad # \le x_1 \le #, \quad x_2 \ge # \\ & \quad # \le h \le #", 40, 50, 18, 2, 100, 2, 80, 0, 35, 0, 0, 15)
says("The old plan has # valves, # too many. Giving up # valves frees # assembly hours, which make # pumps. The plan is # valves and # pumps, for $# + # = #$ USD, and it uses # machine hours", 40, 5, 5, 5, 2.5, *none.x, 1400, 1125, -none.fun, 2 * 35 + 22.5)
says("Is an hour worth # USD?* One more assembly hour makes half a pump, which earns # USD. That is # USD more than it costs, and it needs half a machine hour, of which # are free. So buy all # hours. They make # more pumps and use exactly the free machine hours. The plan is # valves and # pumps. It earns $# + # - # = #$ USD",
     18, 50 / 2, 25 - 18, 7.5, change.x[2], 7.5, *change.x[:2], 1400, 1500, 15 * 18, -change.fun)
says("more than the # USD of the original workshop", 2600)

given("1. Choose exactly 5 of 20 projects. 2. Put 8 jobs on one machine in some order. 3. Give each of 6 workers one of 3 shifts. 4. Give each of 6 workers one of 3 shifts, with 2 workers on each shift", "the questions")
same(20 * 19 * 18 * 17 * 16, 1860480)
given(r"$20 \times 19 \times 18 \times 17 \times 16 = 1{,}860{,}480$", "multiplied in the line above")
says(r"Each group of # has been counted in all its $# \times # \times # \times # \times # = #$ orders, so there are #. With # projects there are #", 5, 5, 4, 3, 2, 1, factorial(5), comb(20, 5), 21, comb(21, 5))
assert 1.28 < comb(21, 5) / comb(20, 5) < 1.36
same(factorial(8), 40320)
given(r"There are 8 choices for the first job, 7 for the second, and so on: $8! = 40{,}320$. A ninth job multiplies this by 9", "multiplied in the line above")
says("Each worker has # possibilities: $#^# = #$. A seventh worker multiplies this by #", 3, 3, 6, 3**6, 3)
shifts = [w for w in product(range(3), repeat=6) if all(w.count(s) == 2 for s in range(3))]
says(r"Choose # of # for the first shift, which is $#$ ways, then # of the remaining # for the second, which is $#$. The rest take the third. That makes $# \times # = #$", 2, 6, comb(6, 2), 2, 4, comb(4, 2), 15, 6, len(shifts))
says("makes the list shorter, from # to #", 3**6, len(shifts))
says("With $n$ yes-or-no decisions there are $#^n$ plans. Making", 2)


def cost(order):
    return sum(max(order - d, 0) + 15 * max(d - order, 0) for d in (180, 220)) / 2


says("Demand will be # or # pieces, each with probability one half. A piece that is left over costs # USD for storage. A piece that is missing costs # USD in lost business. The forecast, #, is exactly the average. What does it cost on average to order #? What is the best order, and for which costs would # be", 180, 220, 1, 15, 200, 200, 200)
says("*Ordering #.* If demand is #, then # pieces are left over, for # USD. If it is #, then # are missing, for # USD. The average is $(# + #)/# = #$ USD", 200, 180, 20, 20, 220, 20, 300, 20, 300, 2, cost(200))
says("Let the order be anywhere from # to #. One more piece is left over with probability one half and costs # USD. With probability one half it is sold and saves # USD. On average it saves $# - # = #$ USD. So go on until #. There the cost is # USD if demand is #, and nothing otherwise: # USD on average. Beyond # each piece only costs storage. The best order is #, and it saves # USD a week",
     180, 219, 1, 15, 7.5, 0.5, cost(200) - cost(201), min(range(301), key=cost), 40, 180, cost(220), 220, 220, cost(200) - cost(220))
says("*When is # a best order?*", 200)
says("Then every order from # to # has", 180, 220)
says("Here that is $#/#$, and the probability is $#/#$", 1, 16, 1, 2)
says("proves in three lines that # USD cannot be beaten", 2600)
