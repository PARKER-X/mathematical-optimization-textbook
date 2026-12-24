from math import sqrt

from book import given, same, says
from scipy.optimize import brentq
from scipy.stats import norm

lines = lambda name: open(f"../code/inventory-optimization/{name}.py.out", encoding="utf-8").read().splitlines()[1:]
steady, chance, weeks = lines("steady"), lines("chance"), lines("weeks")

D, K, h = 12000, 150, 4
cost = lambda q, h=h, K=K: K * D / q + h * q / 2
size = lambda h, K=K, D=D: sqrt(2 * K * D / h)

says("sells $D = #$ units per year, evenly over the year. Each order costs $K = #$ USD, however large it is. A unit that lies in stock for a year costs $h = #$ USD", D, K, h)
given("The stock falls from $Q$ to 0 and jumps", "the story"), given("the slope is 0: $$", "the condition"), given(r"+ \frac h2 = 0 \quad", "the condition"), given("factory magazine in 1913", "the source")
says(r"Q^* &= \sqrt{\frac{# \cdot # \cdot #}{#}} \\ &= \sqrt{#} = #", 2, K, D, h, 2 * K * D / h, round(size(h), 1))
says("The yearly cost is # USD, half for trucks and half", round(cost(size(h)), 2)), same(K * D / size(h), h * size(h) / 2)
says("a pallet holds # units.* So take #. The cost is $# + # = #$ USD. The \"mistake\" costs # USD a year", 500, 1000, 1800, 2000, cost(1000), round(cost(1000) - cost(size(h))))
part = lambda r: (r + 1 / r) / 2 - 1
given(r"\frac12\left(r + \frac1r\right)", "derived in the text"), same(cost(1.7 * size(h)) / cost(size(h)) - 1, part(1.7))
says("With $r = #$, #% too much, the cost grows by only #%. Even *twice* the best amount costs just #% more", 1.2, 20, round(100 * part(1.2), 1), 100 * part(2))
says(r"The truck needs # days, and the shop is open on # days and sells # units on each. So order when $# \times # = #$ units are left", 4, 240, D / 240, 4, 50, 200), says("and the # does not depend on the costs", 200)

for words in ("on average it is $Q/2$", "for $hQ/2$ per year", r"C(Q) = \frac{KD}{Q} + \frac{hQ}{2}", r"Q^* = \sqrt{\frac{2KD}{h}}. $$ This", r"\sqrt{\frac{2K_iD_i}{h_i + 2\lambda w_i}}",
              "F(k-1) + K", "keeping, $hQ/2$, and", r"The best order size is $\sqrt{2KD/h}$", r"$Q^* = \sqrt{2KD/h}$. With", r"The best cost is $\sqrt{2KDh}$"):
    given(words, "a formula")

# Three variations
machine = h * (1 - D / 36000)
says("A machine makes # units a year while you sell #", 36000, D), given(r"only grows to $\frac23 Q$", "computed next"), given(r"cost $4 \times \frac23$", "computed next"), same(machine, 4 * 2 / 3)
says("grows to #, and the cost falls to # USD", round(size(machine), 1), round(cost(size(machine), machine), 2))
says(r"accept a delay for # USD per unit and year", 12), given(r"$\frac{h}{h+b} = \frac{4}{16}$ of the time", "computed next"), same(4 / (4 + 12), 4 / 16)
says(r"as if $h$ were $# \times \frac{12}{16} = #$, and it falls to # USD".replace(r"\frac{12}{16}", r"\frac{#}{#}"), 4, 12, 16, 3, round(cost(size(3), 3), 2))
# The same by brute force: order q, let the last part w wait
same(round(min(K * D / q + h * (q - w) ** 2 / (2 * q) + 12 * w * w / (2 * q) for q in range(1000, 1200) for w in range(200, 340)), 1), round(cost(size(3), 3), 1))

says("The price is # USD. A unit in stock costs #% of its price per year. That is where our # USD came from. The supplier offers # USD for *all* units if you order at least #", 20, 20, 0.2 * 20, 19.8, 2000)
says("$# + # = #$ USD a year", 20 * D, round(cost(size(4))), round(20 * D + cost(size(4))))
says("costs # USD per unit, so the best size would be #. That is below #", round(0.2 * 19.8, 2), round(size(3.96)), 2000), says("take exactly #: $$ # + # + # = #", 2000, 19.8 * D, 900, 3960, 19.8 * D + cost(2000, 3.96))
says("You save # USD. Now the supplier wants # units for the same price. Then you pay # USD", 243795 - 242460, 3000, round(19.8 * D + cost(3000, 3.96)))
says(r"units above # cost # and the first # cost #, each order carries an extra $# \times # = #$ USD", 2000, 19.8, 2000, 20, 0.2, 2000, 400)

# One shelf
says("share a room with # places. The second product sells # units a year, an order costs #, a unit in stock #, and each unit needs # places", 1600, 8000, 100, 5, 1.5)
second = lambda rent: size(5 + 2 * rent * 1.5, 100, 8000)
first = lambda rent: size(4 + 2 * rent)
says("the products want # and # units. That needs # places", round(first(0), 1), round(second(0), 1), round(first(0) + 1.5 * second(0)))
rent = brentq(lambda rent: first(rent) + 1.5 * second(rent) - 1600, 0, 9)
says(r"With $\lambda = #$, the sizes are # and #", round(rent, 3), round(first(rent), 1), round(second(rent), 1)), says("is worth # USD a year", round(rent, 2))
# The rent is really the value of one more place
total = lambda rent: cost(first(rent)) + 100 * 8000 / second(rent) + 5 * second(rent) / 2
more = brentq(lambda rent: first(rent) + 1.5 * second(rent) - 1600.01, 0, 9)
same(round(100 * (total(rent) - total(more)), 3), round(rent, 3))
assert steady[0] == "order 948.7 at a time, 3794.73 USD a year" and "rent 0.479, sizes [852.1, 498.6]" == steady[-1] and steady[5] == "own machine: 1161.9, 3098.39 USD"

# One chance
says("A loaf costs # to make, sells for #, and is worth nothing", 1, 3), given(r"$c_u = 2$ and $c_o = 1$, and the ratio is $\frac23$", "computed next"), given(r"first value above $\frac23$ is 0.7", "read from the table")
bread = {8: 0.1, 9: 0.2, 10: 0.4, 11: 0.2, 12: 0.1}
says("| loaves | # | # | # | # | # |", *bread), says("| chance | # | # | # | # | # |", *bread.values()), says("| at most this | # | # | # | # | # |", *[round(sum(p for x, p in bread.items() if x <= q), 1) for q in bread])
earn = lambda q: round(3 * sum(p * min(q, x) for x, p in bread.items()) - q, 1)
says("So bake #, and earn # on average. With # loaves it is #, with # it is #", 10, earn(10), 9, earn(9), 11, earn(11))
z = norm.ppf(7 / 9)
says("A jacket costs #, sells for #, and in spring the rest goes for #. So $c_u = #$, $c_o = #$, and the ratio is", 30, 100, 10, 70, 20), given(r"$\frac79 = 0.778$", "computed next"), same(round(7 / 9, 3), 0.778)
says("The forecast is # with a standard deviation of #", 400, 100), says("The point with #% below is # standard deviations above the mean: order #. This earns # USD on average. Ordering the forecast earns # USD", 77.8, round(z, 2), round(400 + 100 * z), round(28000 - 9000 * norm.pdf(z)), round(28000 - 9000 * norm.pdf(0)))
says("when you sold all # loaves, # people may", 10, 14)

# The level
says("sells # units, with a standard deviation of #. The truck takes # days on average, with a standard deviation of #", 50, 12, 4, 1.5), says("On average that is #. The rest is protection", 200)
given(r"\sqrt{\underbrace{4 \cdot 12^2}_{\text{customers}} + \underbrace{50^2 \cdot 1.5^2}", "computed next")
says("The first part: # independent days", 4), says("late costs # units, so its spread of # days becomes a spread of # units", 50, 1.5, 75)
spread = sqrt(4 * 12**2 + 75**2)
says(r"The two parts are # and #. So $\sigma = \sqrt{#} = #$. For #% of all rounds without an empty shelf, take # standard deviations: $$ # + # \cdot # = #", 576, 5625, 6201, round(spread, 2), 95, round(norm.ppf(0.95), 3), 200, 1.645, 78.75, round(200 + 1.645 * spread))
says(r"So # units are protection. If the truck were always on time, $\sigma$ would be #, and # units would be enough", 130, 24, round(1.645 * 24))
says("*The first shop orders at #.* \"We sell # in # days.\"", 200, 200, 4), says("*The second shop orders at #,* as computed, and promises its board that #% of the rounds go well. It gets #%", 330, 95, 90)
says("the stock reaches #. But the shop", 330), says("fallen below #, by half a day's sales on average. Add these # units, order at #, and #% come true", 330, 25, 355, 95)
assert "order at 200: 51% good rounds" in chance[-3] and chance[-2] == "order at 330: 95% good rounds, 90% if we look once a day" and chance[-1].endswith("95% if we look once a day")
given('"95% service" can', "an example"), given("in 95% of all rounds", "an example"), given("95% of all units", "an example"), given(r"z\,(1 - \Phi(z))\big)", "a formula")
miss = lambda z: norm.pdf(z) - z * (1 - norm.cdf(z))
says("with the level # it is # units per round. A round sells about #. So #% of the units", 330, round(spread * miss(norm.ppf(0.95)), 2), 950, round(100 * (1 - spread * miss(1.645) / 950), 1))
need = brentq(lambda z: spread * miss(z) - 0.02 * 950, -1, 3)
says("wants a fill rate of #%. Then # units may be missing per round. For that, a safety stock of # is enough, instead of #. If the contract", 98, 19, round(need * spread), 130), says("you pay for # units too many", 100), given('"95%" from thin', "an example")
says(r"costs $\pi = #$ USD", 5), says(r"With $Q = #$ this is $\frac{4 \cdot 950}{5 \cdot 12{,}000} = #\%$, and the level is #".replace(r"\frac{4 \cdot 950}{5 \cdot 12{,}000}", r"\frac{# \cdot #}{# \cdot #}"), 950, 4, 950, 5, D, round(100 * 4 * 950 / (5 * D), 1), round(200 + norm.ppf(1 - 4 * 950 / (5 * D)) * spread)), given("the promise of 95% was", "an example")

# Weeks
needs = [50, 80, 40, 120]
says("Weeks # to # need #, #, # and # units. An order costs #, and a unit that is kept from one week to the next costs #", 1, 4, *needs, 200, 2)
best, tries = [0], []
for t in range(1, 5):
    tries.append([best[k] + 200 + sum(2 * (r - k) * needs[r] for r in range(k, t)) for k in range(t)])
    best.append(min(tries[-1]))
given("the weeks $1$ to $t$", "a name"), given("a best plan for $k - 1$ weeks", "the recursion"), given("published this in 1958", "the source")
says("- $F(#) = #$", 1, best[1]), says(r"$F(#)$: one order for both weeks costs $# + # \cdot # = #$. Two orders cost #. So #", 2, 200, 2, 80, tries[1][0], tries[1][1], best[2])
says("$F(#)$: the last order in week 1 costs $# + # + # = #$. In week 2: $# + # + # = #$. In week 3: $# + # = #$. So #".replace("week 1", "week #").replace("week 2", "week #").replace("week 3", "week #"), 3, 1, 200, 160, 160, tries[2][0], 2, 200, 200, 80, tries[2][1], 3, 360, 200, tries[2][2], best[3])
says("$F(#)$: the last order in week # costs $# + # = #$. In week #: $# + # + # = #$. Earlier is worse still. So #", 4, 4, 480, 200, tries[3][3], 3, 360, 200, 240, tries[3][2], best[4])
assert tries[3][0] > 800 and tries[3][1] >= 800, tries
given("The order in week 4 covers 120. Before that, the best plan for three weeks orders in week 2 for the weeks 2 and 3, so 120. And before that, 50 in week 1", "read from the program"), given("today, in week 1", "a name")
says("two weeks ahead, order # today. If you look three weeks ahead, order #", 130, 50)
assert weeks[1].endswith("[130, 0]") and weeks[2].endswith("[50, 120, 0]") and weeks[3].endswith("[50, 120, 0, 120]")
given("carries at most 100 units, week 4 cannot", "the example"), given(r"$x_t \le 100\,y_t$", "the example")
assert weeks[5].startswith("at most 100 per order: (840.0")

# Warehouses
says(r"with $\sigma = #$ per day. What if", 40), says(r"$\sqrt{#} \cdot # = #$, not #", 9, 40, 120, 360), given("this effect in 1979", "the source")
given('"Order 1,000 of A17, because 340 are left and on the way, and the truck needs 4 to 7 days."', "an example"), given("A slider from 90% to 99%", "an example")
says("the curve is flat: #% off costs #%", 20, 2), given("sell a cake for 3 that costs 2", "an example"), says("One too few loses #, one too many loses #", 1, 2), given('"99% service"', "an example"), given("set the slope to 0. I also", "the condition")

# Exercises
says(r"With $2h$ it is divided by $\sqrt2$, so it becomes # times as large. That is #% less".replace("$2h$", "$#h$").replace(r"$\sqrt2$", r"$\sqrt#$"), 2, 2, round(1 / sqrt(2), 2), round(100 * (1 - 1 / sqrt(2)))), given(r"multiplied by $\sqrt2 = 1.41$, so it grows by 41%, not by 100%", "computed next"), same(round(sqrt(2), 2), 1.41)
same(cost(size(4), 8) / cost(size(4)), 1.5), says("the total grows by #%. Reacting saves # of these # points", 50, round(100 * (1.5 - sqrt(2))), 50)
says("Two weeks need # and # units. An order costs #, and keeping a unit for a week costs #", 60, 50, 200, 3), says(r"*Two orders:* #. *One order:* $# + # \cdot # = #$. So one order for # units", 400, 200, 3, 50, 350, 110), given("$200 + 50h$ against 400. Both are equal at $h = 4$", "computed next"), same(200 + 50 * 4, 400)
says(r"$\sigma = #$ per day. The truck always takes # days, and we want $z = #$", 40, 4, 1.96)
says(r"each needs $# \cdot # \cdot \sqrt4 = #$. Together #".replace(r"\sqrt4", r"\sqrt#"), 1.96, 40, 4, round(1.96 * 80, 1), round(9 * 1.96 * 80, 1)), says(r"has $\sigma = #$ per day, so $# \cdot # \cdot # = #$, a third", 120, 1.96, 120, 2, round(1.96 * 240, 1))
says("if one city is # above, all are, and the total is # above. The standard deviations add up, and one warehouse also needs #", 40, 360, round(1.96 * 720, 1))
says("Two weeks need # and # units. At most # can be made", 50, 100, 80), says("Week # needs # but can make only #. So at least # must be made in week # and kept", 2, 100, 80, 20, 1), says("because week # can keep only $# - # = #$. So in week #", 1, 80, 50, 30, 2), says("And week # must", 2), says("would then have # units", 100)
says(r"$\sigma = #$ and $Q = #$. A customer wants #% of all", 78.75, 950, 98)
says(r"#% of #, so # units per round. So $\varphi(z) - z(# - \Phi(z)) = # / # = #$. Trying values gives $z = #$, and the safety stock is $# \cdot # = #$", 2, 950, 19, 1, 19, 78.75, round(19 / spread, 3), round(need, 2), 0.37, 78.75, round(need * spread))
half = brentq(lambda z: spread * miss(z) - 9.5, -1, 3)
says("# per round, so # may be missing. The right side becomes #, which gives $z = #$ and a safety stock of #", 475, 9.5, round(9.5 / spread, 3), round(half, 2), round(half * spread))
