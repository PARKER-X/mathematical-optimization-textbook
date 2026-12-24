from itertools import product
from math import comb, factorial

from book import given, same, says

lines = lambda name: open(f"../code/dynamic-programming-and-bellman-optimality/{name}.py.out", encoding="utf-8").read().splitlines()[1:]
rule, chance, tour = map(lines, ("one_rule", "chance", "tour"))

says("If # routes lead to the hut and # lead from it to the town, there are # complete routes", 1000, 1000, 10**6), says("only # pieces", 2000), given("around 1950", "the source"), given("Year 1, year 2. Item 1, item 2", "names"), given("V_{t+1}(\\text{next state})", "a formula")

# The box
items = [(1, 1), (3, 4), (4, 5), (5, 7)]
says("A box holds # kg", 7), given("| item | 1 | 2 | 3 | 4 |", "names"), says("| kg | # | # | # | # |", *[w for w, _ in items]), says("| value | # | # | # | # |", *[v for _, v in items])
says("That is item # with # per kg. Then only item # still fits, and the value is #", 4, 7 / 5, 1, 8), same(max(range(4), key=lambda i: items[i][1] / items[i][0]), 3)
given("V(i-1, w)}_", "a formula"), given("V(i-1, w - w_i)}", "a formula")
table = [[0] * 8]
for w, v in items:
    table.append([max(table[-1][r], v + table[-1][r - w] if r >= w else 0) for r in range(8)])
given("| items | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |", "names")
for name, row in zip(("none", "1", "1 to 2", "1 to 3", "1 to 4"), table):
    given(f"| {name} | " + " | ".join(map(str, row)) + " |", "computed here")
says("items # to # and # kg. Leave item #: #. Take it: # for the item, and # kg remain, which are worth #. So #", 1, 3, 7, 3, table[2][7], 5, 3, table[2][3], table[3][7])
says("Start at the last cell, #. The cell above it is also #, so item # was left. Above that is #, so item # was taken, and # kg remain. There the value # stands under #, so item # was taken. Nothing is left. The answer: items # and #, for #", table[4][7], table[3][7], 4, table[2][7], 3, 3, table[2][3], table[1][3], 2, 2, 3, 9)
says("# cells, with two numbers", 4 * 8), says("With # items and a box for # kg it is # cells, instead of $#^{100}$ sets", 100, 1000, 100000, 2), given("the *number* 1,000 itself", "the example")

# The van
care, sold = {0: 15, 1: 25, 2: 45}, {1: 60, 2: 35, 3: 15}
says("A new van costs # thousand USD. In its first year it needs # for care, in its second year #, in the third #. Sold after one, two or three years, it brings #, # or #", 100, *care.values(), *sold.values())
says("costs $# + # = #$, minus what", 100, 15, 115), given(r"F_{t+1}(a + 1) \\", "a formula"), given(r"& 115 - \text{sold}(a) + F_{t+1}(1)", "a formula"), given('"Year 4">', "a name"), given('"Year 3">', "a name"), given('"Years 2 and 1">', "names")
F = {5: {a: -s for a, s in sold.items()}}
best = {}
for year in (4, 3, 2, 1):
    F[year] = {}
    for a in sold:
        keep = care[a] + F[year + 1][a + 1] if a < 3 else 1e9
        new = 115 - sold[a] + F[year + 1][1]
        F[year][a], best[year, a] = min(keep, new), (keep, new)
says("negative cost: $#$, $#$ and $#$ for the ages #, # and #", *F[5].values(), 1, 2, 3)
says("- *Age #:* keep for $# - # = #$, or new for $# - # - # = #$. Keep: $#$. - *Age #:* keep for $# - # = #$, or new for $# - # - # = #$. New: #. - *Age #:* new for $# - # - # = #$", 1, 25, 35, best[4, 1][0], 115, 60, 60, best[4, 1][1], F[4][1], 2, 45, 15, best[4, 2][0], 115, 35, 60, best[4, 2][1], F[4][2], 3, 115, 15, 60, F[4][3])
says("- *Age #:* keep for $# + # = #$, or new for $# - # - # = #$. Both the same: #. - *Age #:* keep for $# + # = #$, or new for $# - # - # = #$. New: #. - *Age #:* new for $# - # - # = #$", 1, 25, 20, best[3, 1][0], 115, 60, 10, best[3, 1][1], F[3][1], 2, 45, 40, best[3, 2][0], 115, 35, 10, best[3, 2][1], F[3][2], 3, 115, 15, 10, F[3][3])
says("- *Year #, age #:* keep for $# + # = #$, or new for $# - # + # = #$. Keep: #. - *Year #, age #:* keep for $# + # = #$, or new for $# - # + # = #$. New: #. - *Year #, age #:* keep for $# + # = #$, or new for $# - # + # = #$. Both the same: #", 2, 1, 25, 70, best[2, 1][0], 115, 60, 45, best[2, 1][1], F[2][1], 2, 2, 45, 90, best[2, 2][0], 115, 35, 45, best[2, 2][1], F[2][2], 1, 1, 25, 125, best[1, 1][0], 115, 60, 95, best[1, 1][1], F[1][1])
given("Keep in year 1. Then the van is two years old in year 2: buy a new one. Keep it in year 3, and buy a new one in year 4", "read from the table"), says("$# + # + # + # - # = #$. Because of the two ties", 25, 80, 25, 80, 60, 150), same(115 - 35, 80)


def plan_cost(plan):
    age, cost = 1, 0
    for new in plan:
        if new:
            cost, age = cost + 115 - sold[age], 1
        elif age == 3:
            return 1e9
        else:
            cost, age = cost + care[age], age + 1
    return cost - sold[age]


every = [plan_cost(plan) for plan in product((0, 1), repeat=4)]
same([min(every), every.count(150)], [150, 3])
given("must be replaced in year 2", "a name"), given('"one year old in year 3"', "a name")

# Teams
gains = [[0, 2, 5, 6, 7], [0, 3, 4, 6, 8], [0, 1, 4, 7, 8]]
given("| teams | 0 | 1 | 2 | 3 | 4 |", "names")
for name, row in zip(("checkout", "search", "onboarding"), gains):
    given(f"| {name} | " + " | ".join(map(str, row)) + " |", "the example")
says("First search (#), then checkout (#), then checkout again (#). The last team adds # at any product, so the total is $# + # + # = #$", 3, 2, 3, 1, 5, 3, 1, 9), same([6 - 5, 4 - 3, 1 - 0], [1, 1, 1])
says("Onboarding alone gives #, #, #, #, #", *gains[2])
both = [max(gains[1][x] + gains[2][s - x] for x in range(s + 1)) for s in range(5)]
given(r"- 1 team: $\max(1, 3) = 3$ - 2 teams: $\max(4, 3 + 1, 4) = 4$ - 3 teams: $\max(7, 3 + 4, 4 + 1, 6) = 7$ - 4 teams: $\max(8, 3 + 7, 4 + 4, 6 + 1, 8) = 10$", "computed next"), same(both, [0, 3, 4, 7, 10])
given(r"$\max(10, 2 + 7, 5 + 4, 6 + 3, 7) = 10$", "computed next"), same(max(gains[0][x] + both[4 - x] for x in range(5)), 10), says("The gain is #. Onboarding", 10), says("first team adds only #", 1)
assert rule[0].startswith("box: 9") and rule[1].startswith("teams: 10 [0, 1, 3]") and rule[2].startswith("van: -150")

# The pass
says("The small road costs #. The highway costs #, but", 3, 4), says("It costs # with the pass and # without it", 1, 5), says('for #. The program stores "A: #" and forgets the highway. From there, # more. Total: #', 3, 3, 5, 8), says("cost $# + # = #$", 4, 1, 5), says("with the costs # and #, and both", 3, 4)

# The car
says("from # to # thousand USD", 1, 10), given(r"$\frac{1 + 2 + \dots + 10}{10} = 5.5$", "computed next")
worth = [0]
for _ in range(5):
    worth.append(sum(max(o, worth[-1]) for o in range(1, 11)) / 10)
same(worth[1], 5.5), says("waiting is worth #. So take an offer of # or more", 5.5, 6), given(r"\frac{6 + 7 + 8 + 9 + 10}{10} + \frac{5}{10} \cdot 5.5 = 6.75", "computed next"), same(round(worth[2], 9), 6.75)
says(r"waiting is worth #, so take # or more: $# + # \cdot # = #$", 6.75, 7, sum(range(7, 11)) / 10, 0.6, 6.75, round(worth[3], 9))
says(r"*Four days left:* take # or more: $# + # \cdot # = #$", 8, sum(range(8, 11)) / 10, 0.7, 7.45, round(worth[4], 9)), says(r"take # or more again: $# + # \cdot # = #$", 8, 2.7, 0.7, 7.915, round(worth[5], 2))
assert chance[-1] == "200,000 tries: 8.25"
given(r"V_{t+1}(s')", "a formula"), given('"I will be in state 3 tomorrow"', "a name")

# Size
says("One warehouse with # possible stock levels has # states. Three warehouses have a million, and ten have $#^{10} = #^{20}$", 100, 100, 100, 10), same(100**3, 10**6), same(100**10, 10**20)
states = int(tour[1].split(", ")[1].split()[0].replace(",", ""))
says("the tour through # places", 13), says("That leaves # states instead of # million orders", 12 * 2**11 + 1, factorial(12) // 10**6), same(states, 24577)
says("With # places, it is hundreds of millions of states, and with # it", 25, 50), same(10**8 < 24 * 2**23 < 10**9, True)
given("with the value 0.", "a rule"), given("0.1 + 0.2 is not 0.3", "a fact about computers"), same(0.1 + 0.2 != 0.3, True), given('worth 7,450 and the offer is 7,000."', "an example")

# Exercises
says("at most # times?", 100), given("from 1 to 52", "weeks of a year"), given("of 1 MWh", "an example"), given("between 0 and full", "a limit"), says("about # times as large", 100)
says("for all four items and # kg", 6), says("best value for # kg?", 5), says("*# kg:* leave item #: #. Take it: $# + V(#, #) = # + # = #$. So #, with the items # and #", 6, 4, table[3][6], 7, 3, 1, 7, table[3][1], 8, table[4][6], 4, 1), says("*# kg:* leave: #. Take: $# + V(#, #) = #$. So #, with item #", 5, table[3][5], 7, 3, 0, 7, table[4][5], 4)
one, two = [0, 4, 6, 7], [0, 2, 7, 8]
says("The first gains #, #, #, # with # to # servers, the second #, #, #, #", *one, 0, 3, *two), says("is its own row: #, #, #, #", *two)
given(r"\max(0 + 8,\ 4 + 7,\ 6 + 2,\ 7 + 0) = 11", "computed next"), same(max(one[x] + two[3 - x] for x in range(4)), 11)
says("the first server adds # or #, so", 4, 2), says("The second adds # at either one", 2), says("the last one adds at most #, for a total of #. If it goes to the second, the last one adds #, for #", 2, 6 + 2, 7 - 2, 4 + 7)
given('"On day 1, the best is an offer of 10."', "the example"), given('reach day 3". How', "a name"), given("*choose* to reach day 3 with", "a name"), given("on days 1 to 4 disappear", "names")
says("each have # possible levels of overtime left. There are # shifts, and # choices", 20, 10, 16), says("How is it with # rooms", 12)
says("$#^5 = #$ states. Times # and #: # million evaluations", 20, 20**5, 10, 16, 20**5 * 160 // 10**6), given(r"$20^{12} = 4.1 \cdot 10^{15}$", "computed next"), same(round(20**12 / 10**15, 1), 4.1)
says(r"spread # equal rooms over # levels: $\binom{#}{#} = #$. That is # times fewer. With # rooms it is $\binom{#}{#} = #$ million", 5, 20, 24, 5, comb(24, 5), round(20**5 / comb(24, 5)), 12, 31, 12, round(comb(31, 12) / 1e6))
