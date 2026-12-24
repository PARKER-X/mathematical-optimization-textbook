from itertools import combinations
from math import comb

from book import given, same, says
from scipy.stats import norm

lines = lambda name: open(f"../code/stochastic-and-robust-optimization/{name}.py.out", encoding="utf-8").read().splitlines()[1:]
flexible, samples, risk, robust = map(lines, ("flexible", "samples", "risk", "robust"))

given('"We expect to sell 150"', "an example")

# The bakery
earn = lambda bake, come, old=0: 5 * min(bake, come) + old * max(0, bake - come) - 2 * bake
mean = lambda bake, old=0: (earn(bake, 100, old) + earn(bake, 200, old)) / 2
says("costs # USD to make and sells for # USD. Tomorrow # or # people", 2, 5, 100, 200)
says("bake #, for # USD. On a slow day you take in # and earn #. On a busy day you sell all #, take in # and earn #. On average, this is #", 150, 300, 500, earn(150, 100), 150, 750, earn(150, 200), mean(150))
says("bake #, for # USD. On a slow day you earn only #, on a busy day #. On average #", 200, 400, earn(200, 100), earn(200, 200), mean(200))
crystal = (earn(100, 100) + earn(200, 200)) / 2
says("bake # before slow days and earn #, and bake # before busy days and earn #. On average #", 100, 300, 200, 600, crystal)
same(max(mean(b) for b in range(301)), 350)
says("$# - # = #$ USD a day is what you win", 350, 325, 25), says("$# - # = #$ USD a day is what a *perfect", 450, 350, 100), says("better forecast for # USD", 120)
given(r"$\frac{3}{3 + 2} = 0.6$. With 100 loaves we cover only one half of the days, so we need 200", "computed next"), same(3 / 5, 0.6)

# The machine for both
prices, futures = (10, 10, 13), [(100, 20), (60, 60), (20, 100)]


def profit(machines, demand):
    own = [min(m, d) for m, d in zip(machines, demand)]
    more = min(machines[2], sum(demand) - sum(own))
    return 30 * (sum(own) + more) - sum(p * m for p, m in zip(prices, machines))


def best(some):
    plans = [(a, b, c) for a in range(0, 121, 10) for b in range(0, 121, 10) for c in range(0, 121, 10)]
    return max(plans, key=lambda plan: sum(profit(plan, f) for f in some))


says("costs # USD per unit that it can make, and so does a machine for chairs. A machine that makes *both* costs #. Each table or chair earns #. Next year, people want # tables and # chairs, or # and #, or # and #", 10, 13, 30, 100, 20, 60, 60, 20, 100)
assert all(best([f]) == (*f, 0) and profit((*f, 0), f) == 2400 for f in futures)
says("and they earn # USD. *The plan", 2400), says("is # and #. It promises # as well. But in two of three futures, # machines stand still while # customers go home. It earns only # on average", 60, 60, 2400, 40, 40, round(sum(profit((60, 60, 0), f) for f in futures) / 3))
plan = best(futures)
says("is # for tables, # for chairs and # for both. The machines cost $# + # + # = #$. In every future all # are sold, for #. So it earns #, always", *plan, 200, 200, 13 * 80, 1440, 120, 3600, 2160), same([profit(plan, f) for f in futures], [2160] * 3)
says("is worth $# - # = #$ USD. A perfect forecast would add at most $# - # = #$", 2160, 1600, 560, 2400, 2160, 240)
assert flexible[1].endswith("1600.0") and flexible[2] == "plan for all futures: [20. 20. 80.] earns 2160.0"

given(r"y_\omega \ge 0. $$ The same", "a formula")

# Samples
says("each with a mean of # and a standard deviation of #. We draw # futures", 60, 25, 3), says("on # fresh futures. All of this # times", 200000, 20)
rows = {}
for row in samples[:3]:
    n, rest = row.split(" futures: promises ")
    rows[int(n)] = tuple(int(v) for v in rest.split(", earns "))
for n, (promised, kept) in rows.items():
    given(f"| {n} | {promised:,} | {kept:,} |", "read from the program")
simple = int(samples[3].split()[-1])
says("the average, # and #, earns #", 60, 60, simple)
assert rows[3][1] < simple < rows[10][1]
says("With # futures the two numbers are # and #", 100, *rows[100])

# Risk
says("A plan that earns # on # days and loses # on one day", 10, 19, 100), given('"On 95% of all days', "an example"), given(r"Let $z_\omega = 1$ if", "a definition"), given(r"M_\omega(1 - z_\omega), \\ & \textstyle\sum_\omega p_\omega z_\omega \ge 0.95", "the example")
says(r"$\mu(x) + #\,\sigma(x)", round(norm.ppf(0.95), 3))
calm, wild = [0, 1, 1, 2, 2, 3, 3, 4, 10, 11], [-3, -3, -2, -2, -1, -1, 0, 0, 10, 40]
says("- *Calm:* " + ", ".join("#" * 10) + ". The average is #", *calm, sum(calm) / 10), says("- *Wild:* " + ", ".join("#" * 10) + ". The average is #", *wild, sum(wild) / 10)
says("It is # for both", sorted(calm)[-2]), same(sorted(wild)[-2], 10), says("It is # for the calm plan and # for the wild one", sum(sorted(calm)[-2:]) / 2, sum(sorted(wild)[-2:]) / 2)
assert "worst fifth 10.50 = 10.50" in risk[0] and "worst fifth 25.00 = 25.00" in risk[1]
given(r"\zeta + \frac1\alpha", "a formula"), given(r"\quad u_\omega \ge 0. \end{aligned} $$ *Why", "a formula"), given(r"enlarged by $\frac1\alpha$. Raise the line by a little. That costs 1 per unit, and it saves $\frac1\alpha$", "derived in the text")
says("The first always gives #. The second gives # on average and varies. The third gives # in most cases, and loses # in one of twenty", 2, 6, 13, 60), says("With a little care, #% goes to the second", 90)
assert "[0. 0. 1.]" in risk[2] and "[0.  0.9 0.1]" in risk[3] and "[1. 0. 0.]" in risk[4]

# Robust
given('takes 10 hours, at most 16."', "the example")
tasks, longer = (10, 8, 6), (4, 3, 1)
says("Three tasks take #, # and # hours. They may take up to #, # and # hours longer", *tasks, *longer)
worst = [sum(tasks) + max(sum(c) for c in combinations(longer, k)) for k in range(4)]
says("*Nothing goes wrong:* # hours. - *One task goes wrong:* at worst the first, so #. - *Two:* #. - *All three:* #", *worst), says("you plan # hours", worst[2])
given(r"fixed plan $x \ge 0$", "a formula"), given(r"\quad 0 \le \delta_j \le 1. \end", "a formula"), given(r"limits $\delta_j \le 1$, the dual", "a formula"), given(r"\hat a_j x_j, \quad z, p \ge 0. \end{aligned} $$ Both", "a formula"), given(r"\hat a_j x_j, \quad z, p \ge 0. \end{aligned} $$ </Step", "a formula")
says("for a day of # hours", 60)
value = {int(row.split()[0]): (float(row.split("value ")[1].split(",")[0]), row.split()[-1]) for row in robust}
says("the plan is worth #, and it is too long on every second day", value[0][0]), same(value[0][1] == "50.0%", True)
says("costs #% of the value, and then only #% of the days", round(100 * (1 - value[3][0] / value[0][0])), float(value[3][1][:-1])), says("against all ten costs #%", round(100 * (1 - value[10][0] / value[0][0])))
given('"Only 5% of the days"', "an example"), given('"Between 1,400 and 2,300, on average 1,900."', "an example"), given("that you promised 1,900", "an example"), given('whether "95%" was 95%', "an example"), given("not a 95% limit", "an example")

# Exercises
says("offers a forecast for # USD", 60), says("old bread can be sold for # USD", 1), says("is worth # USD, so yes. It leaves #", crystal - 350, 100 - 60)
says("*With old bread at # USD:* baking # gives, on a slow day, $# + # - # = #$, and on a busy day #. The average is #. The crystal ball still gives #, because nothing is left over then. So the forecast is worth only #, and # is", 1, 200, 500, 100, 400, earn(200, 100, 1), 600, max(mean(b, 1) for b in range(301)), 450, 50, 60)
given(r"$d_1, \dots, d_{10}$", "names"), given(r"M_\omega(1 - z_\omega) \\", "a formula"), given(r"\sum_\omega z_\omega \ge 9, \quad z_\omega \in \{0, 1\}", "the exercise"), given(r"If $z_\omega = 0$, the line must allow any $x \ge 0$", "the case")
given(r"$a_1x_1 + a_2x_2 \le 50$ with $x_1, x_2 \ge 0$. Here $a_1$ lies between 3 and 5, and $a_2$ between 2 and 4", "the exercise"), says("if $x_1 = #$? <Exp", 5)
given(r"$5x_1 + 4x_2 \le 50$. With $x_1 = 5$: $4x_2 \le 25$, so $x_2 \le 6.25$", "computed next"), same((50 - 25) / 4, 6.25)
says("the usual values are # and #, and each can deviate by #", 4, 3, 1), given(r"5x_1 + 3x_2 \le 50, \qquad 4x_1 + 4x_2 \le 50", "the exercise"), given(r"With $x_1 = 5$: $3x_2 \le 25$ gives 8.33, and $4x_2 \le 30$ gives 7.5. So $x_2 \le 7.5$. Allowing only one deviation gives 1.25 units more", "computed next"), same([round(25 / 3, 2), 30 / 4, 7.5 - 6.25], [8.33, 7.5, 1.25])
says("With # numbers and a budget of #, there are hundreds of millions", 40, 10), same(100e6 < comb(40, 10) < 1e9, True)
says("A loan of # USD is lost completely with a chance of #%", 100, 4), says("not exceeded in #% of all cases, and the average of the worst #%", 95, 5)
says("*One loan:* with #% nothing is lost. So the #% limit is #. The worst #% consist of #% with a loss of # and #% with #", 96, 95, 0, 5, 4, 100, 1, 0), given(r"$\frac{4 \cdot 100 + 1 \cdot 0}{5} = 80$", "computed next"), same(400 / 5, 80)
given(r"both fail with $0.04^2 = 0.16\%$, for a loss of 100. Exactly one fails with $2 \cdot 0.04 \cdot 0.96 = 7.68\%$, for a loss of 50. So the 95% limit is 50. The worst 5% are 0.16% with 100 and 4.84% with 50: $\frac{0.16 \cdot 100 + 4.84 \cdot 50}{5} = 51.6$", "computed next")
same([round(4 * 4 / 100, 2), round(2 * 4 * 0.96, 2), round(5 - 0.16, 2), round((16 + 4.84 * 50) / 5, 1)], [0.16, 7.68, 4.84, 51.6]), says("0 becomes 50. *The second* says the opposite: 80 becomes 51.6".replace("0 becomes 50", "# becomes #").replace("80 becomes 51.6", "# becomes #"), 0, 50, 80, 51.6)
