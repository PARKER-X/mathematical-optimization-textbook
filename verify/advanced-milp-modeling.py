from itertools import combinations, product
from math import factorial

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

lines = lambda name: open(f"../code/advanced-milp-modeling/{name}.py.out", encoding="utf-8").read().splitlines()[1:]

says("goods from # plants to # cities. Freight has a discount: the first # tons cost the most per ton, the next # a little less, then #, then #. So each of the # roads", 5, 5, 10, 15, 25, 40, 25)
curves = {r.split()[0]: list(map(int, r.split()[1:])) for r in lines("five_curves")[1:]}
says("the same everywhere, #. But the first model needs # boxes", curves["big_m"][3], curves["big_m"][4])
assert len({v[3] for v in curves.values()}) == 1 and curves["one_piece"][4] == curves["fill_up"][4] == 1
assert len({v[2] for k, v in curves.items() if k != "big_m"}) == 1 and curves["big_m"][2] < curves["fill_up"][2]
given("the corners $(a_0, f_0), (a_1, f_1)", "names")
given("piece $k$ goes from $a_{k-1}$ to $a_k$ with", "a name")
for n, words in enumerate(["Big M", "Neighbors", "Two bits", "One piece", "Fill up"], 1):
    given(f"### {n}. {words}", "a heading")

given("If $z_k = 1$, then $x$ lies between", "a switch")
given(r"\sum_j w_j = 1, \quad w \ge 0", "a formula")
says("special ordered set of type #**, or SOS#. (In a set of type #", 2, 2, 1)
given(r"exactly one $z_k$ is 1, and corner $j$ may be used only if a piece beside it is chosen, so $w_j \le z_j + z_{j+1}$", "a formula")

# --- 150 tons
given('title="150 tons by hand"', "the title"), given("*150 tons* lie", "the title")
says("costs # USD per ton for the first # tons and # USD after that, up to # tons. The corners are $(#, #)$, $(#, #)$ and $(#, #)$", 5, 100, 3, 300, 0, 0, 100, 500, 300, 500 + 200 * 3)
says(r"The weights are # and #, since $# \times # + # \times # = #$. The cost is $# \times # + # \times # = #$ USD", 0.75, 0.25, 0.75, 100, 0.25, 300, 150, 0.75, 500, 0.25, 1100, 650)
says(r"Check it directly: $# \times # + # \times # = #$. *Without".split(". *")[0], 100, 5, 50, 3, 650)
says(r"with # each. That also makes # tons, for $# \times # = #$ USD", 0.5, 150, 0.5, 1100, 550)

# --- two bits: try all four combinations
given("| 1 | 1 | 0 | $w_0, w_1$ | | 2 | 1 | 1 | $w_1, w_2$ | | 3 | 0 | 1 | $w_2, w_3$ | | 4 | 0 | 0 |", "tried next")
allowed = {(1, 0): [0, 1], (1, 1): [1, 2], (0, 1): [2, 3], (0, 0): [3, 4]}
for (p, q), corners in allowed.items():
    limits = [p, 1 - p, q, 1 - q]
    rules = [(0, 1), (3, 4), (2,), (0, 4)]
    top = [min([1] + [limits[r] for r, rule in enumerate(rules) if j in rule]) for j in range(5)]
    same([j for j in range(5) if top[j]], corners)
given(r"w_3 + w_4 &\le 1 - p", "a formula"), given(r"w_0 + w_4 &\le 1 - q", "a formula")
says("For # pieces that is # instead of #", 1024, 10, 1024)
same(2**10, 1024)
given("exactly one $z_k$ is 1, and the cost", "a formula"), given("a_{k-1} z_k", "a formula")
says("Let $d_k$ between # and # say", 0, 1)
given("all $d_k(a_k - a_{k-1})$, and $c$ the sum of all $d_k(f_k - f_{k-1})$", "a formula"), given("d_{k+1} ", "a formula")
says("If $z_k = #$, piece $k$ is full. If $z_k = #$, piece $k + #$ is empty", 1, 0, 1)
says("The models # to # reach it", 2, 5), says("In the models # and #, the weights", 2, 3)
says("In model #, take the pieces with $z_k > #$", 4, 0)
given(r"In model 5, the numbers $1 \ge d_1 \ge d_2 \ge \dots \ge d_K \ge 0$ get smaller", "a formula")
given("Use the weight $d_j - d_{j+1}$ for corner $j$, with $d_0 = 1$ and $d_{K+1} = 0$. They are not negative, they add up to 1", "tried next")
d, a = np.array([1, 0.8, 0.8, 0.3, 0.1, 0]), np.array([0, 10, 25, 50, 90])
w = d[:-1] - d[1:]
same([round(w.sum(), 9), round(w @ a, 9)], [1, round(d[1:5] @ np.diff(a), 9)])

# --- two suppliers
given('title="200 tons from two suppliers"', "the title")
says("A plant needs # tons. Supplier A has a discount: # USD per ton for the first # tons, # USD up to #, and # USD up to #. Supplier B takes # USD per ton and # USD for each delivery, and delivers either nothing or between # and # tons",
     200, 6, 100, 4, 250, 2.5, 400, 3.5, 80, 80, 120)
given(r"$80y \le x_B \le 120y$", "from the rule")
A = lambda x: np.interp(x, [0, 100, 250, 400], [0, 600, 1200, 1575])
says(r"# tons cost $# + # \times # = #$ USD", 200, 600, 100, 4, float(A(200)))
best = min((float(A(200 - x)) + 80 + 3.5 * x, x) for x in range(80, 121))
says("A costs # USD and B # USD. So take as much as B gives, # tons for $# + # = #$ USD. The other # tons from A cost # USD. Together # USD", 6, 3.5, best[1], 80, 420, 500, 80, float(A(80)), best[0])
says("mix the corners # and #, and sell # tons for half of #, which is # USD. The best real plan costs #", 0, 400, 200, 1575, 787.5, 980)

# --- rooms
given(r"for $k = 1, \dots, K$", "a name"), given(r"\sum_k z_k = 1, \\", "a formula"), given(r"z_k \in \{0, 1\}. \end", "a formula")
says("factors that add up to #. Put", 1)
says("If $z_k > #$, the point", 0)
says(r"If $z_k = #$, then $A_kx^k \le #$", 0, 0), says("So $x^k = #$. Therefore $x = \\sum z_kp^k$ over the regions with $z_k > #$", 0, 0)

# --- names
says("share # jobs. How", 11)
teams = [r.split() for r in lines("same_trucks")[1:]]
best = int(teams[0][-2])
says("ends after # minutes. Now exchange the names of teams # and #", best, 1, 2)
says("exists in $#! = #$ versions. If the search has to prove that no plan ends after # minutes, it must prove this for all # versions", 4, factorial(4), best - 1, 24)
counts = [int(r[-1]) for r in teams]
assert 1200 <= counts[0] < 1300 and counts[0] > counts[1] > counts[2] == counts[3]
jobs = sorted([97, 91, 83, 79, 73, 71, 67, 61, 59, 53, 47], reverse=True)
states = {(0, 0, 0, 0)}
for m in jobs:
    states = {tuple(sorted(s[:t] + (s[t] + m,) + s[t + 1:])) for s in states for t in range(4) if s[t] + m <= 199}
same(min(max(s) for s in states), best)
given("x_{k,t-1}", "a formula")
says('call the first team that appears "team #", the first new one after it "team #"', 1, 2)
given("after the first job of team $t - 1$", "a formula")
for n in range(1, 5):
    pass
says('"team # has the longest day"', 1)
says("There are two teams and four jobs of #, #, # and # minutes", 97, 61, 53, 47)
says("- *Rule #:* job # belongs to team #", 1, 1, 1), says("- *Rule #:* team # finishes last", 2, 1)


def split(first, rule=False):
    rest, options = [61, 53, 47], []
    for r in range(4):
        for with_first in combinations(rest, r):
            one = first + sum(with_first)
            two = sum(rest) - sum(with_first)
            if not rule or one >= two:
                options.append((max(one, two), one, two))
    return min(options)


says("The best split is # and # against # and #, so # and # minutes", 97, 47, 61, 53, *split(97)[1:])
says("$# + # = #$ is worse. Only # alone remains, against $# + # + # = #$", 97, 53, 150, 97, 61, 53, 47, 161)
says("So # is the best, and team # finishes last", split(97)[0], 1)
says("# instead of #. The total is #. The best split is $# + # = #$ against $# + # = #$", 70, 97, 70 + 161, 70, 47, split(70)[1], 61, 53, split(70)[2])
says("a job of # instead of #. Then the total is #, and the best split is $# + # = #$ against $# + # = #$", 58, 70, 58 + 161, 58, 53, split(58)[1], 61, 47, split(58)[2])
says("with # for the first job, $# + # = #$ against $# + # = #$ is the best, and *team # finishes last*. Rule # forbids", 50, 50, 53, split(50)[1], 61, 47, split(50)[2], 2, 2)
same(split(50, True), [111, 111, 100])
says("The model answers #, with $# + #$ against $# + #$", split(50, True)[0], 50, 61, 53, 47)
says("and rule # is a real limit", 2)

# --- the round trip
says("A technician visits # customers", 25)
says("Let $x_{ij} = #$ if the road", 1), given(r"x_{ij} = 2 \quad", "a formula"), given(r"x_{ij} \ge 2. $$ There", "a formula")
says("With # places, that makes more than # million", 26, 33)
assert 33e6 < 2**25 - 1 - 26 < 34e6
trip = lines("round_trip")
says("Four rounds and # limits", int(trip[-1].split()[0]))
assert trip[-2].startswith("round 4") and trip[-1].split()[-1] == f"{2**25 - 27:,}"

# --- goals
says("three technicians with # hours each", 8)
goals = [r.split() for r in lines("two_goals")]
km = [int(r[r.index("km") + 1]) for r in goals]
says("With the weight #, three jobs are left undone, because driving far costs more than # km. With # there are two, and with # one", 20, 20, 40, 60)
same([len(r[r.index("done:") + 1:]) for r in goals], [3, 2, 1, 1, 1])
says("a plan with # km, although # are enough", km[3], km[4])
says("more than # km, and none less than #. So the second goal can differ by at most #. Take a weight of # per job", 400, 60, 340, 341)
says("With a relative gap of # percent, the solver may stop as soon as it is within # of a sum", 0.01, 1e6 * 1e-4)
says("worth # kilometers, from # to #", km[2] - km[1], km[1], km[2])
says("An error of # percent in the curve does not matter if the prices are guessed with an error of #", 1, 5)
says("as soon as you buy #, needs", 100)
says('"from # tons on, # USD"', 100, 4), says("Inside, teams # to # are the same", 1, 4)
says("*What is SOS#?*", 2)

# --- exercises
says("the corners $(#, #)$, $(#, #)$ and $(#, #)$. The weights are #, # and #. Which amount", 0, 0, 10, 50, 30, 90, 0, 0.5, 0.5)
says("a set of type # and one of type #", 1, 2)
says(r"is $# \times # + # \times # = #$, and the cost $# \times # + # \times # = #$", 0.5, 10, 0.5, 30, 20, 0.5, 50, 0.5, 90, 70)
given(r"For 20 units, the last one needs the weight $20/30 = 2/3$, and the cost is $2/3 \times 90 = 60$. It lies below the curve by 10", "computed next")
same([round(20 / 30 * 90, 9), 70 - 60], [60, 10])
says("*The types:* in type #", 1), says("In type #, there may be two", 2)
says("(a) the first # kWh cost # USD each, all others # USD. (b) A printer takes # USD per page up to # pages and # USD after that. (c) Repairs cost # USD per hour, plus # USD", 100, 0.2, 0.35, 0.1, 500, 0.06, 40, 90)
says(r"$x_1 \le #$ and $x_2$, with # and # as costs", 100, 0.2, 0.35), says("would print page # before page #", 501, 1), says("$#x + #z$ with", 40, 90)
says("$y_j = #$ means that bin $j$ is used, and $x_{ij} = #$ that item", 1, 1), says("if # of # bins are used", 3, 5)
says("*Rule #:* used bins come first", 1), says("*Rule #:* item $i$ is not in a bin", 2), says("so $x_{ij} = #$ for $j > i$", 0)
says(r"has # bins to choose from, the second #, the third #. That makes $# \times # \times # = #$", 5, 4, 3, 5, 4, 3, 60)
says("It costs #. The relaxation at the root gives #", 10400, 10000), says("has the reduced cost # in the root's relaxation and the value #", 450, 0)
says(r"with a bound of # or more is closed at once. The gap is known, $#/# \approx #$ percent", 10400, 400, 10400, round(40000 / 10400, 1))
says("the bound stays at #. If the best value is close to #", 10000, 10400)
says("by at least #, to #. That is more than #. So in any better plan, this switch is off, and it can be fixed at #", 450, 10450, 10400, 0)
says(r"$x_1 \le #$, $x_2 \le #$ and $x_1 + x_2 \le #$. When it is off, both are #. Each unit brings #, and switching on costs #", 6, 6, 8, 0, 1, 6)
says("On, the machine makes # units for $# - # = #$. Off, it makes #. So the best is #", 8, 8, 6, 2, 0, 2)
says(r'Let $z = #$ mean "on". The first two limits get $x_1 \le #z$ and $x_2 \le #z$. The third one, $x_1 + x_2 \le #$, is satisfied anyway when the machine is off. So its smallest $M$ is #', 1, 6, 6, 8, 0)
loose = linprog([-1, -1, 6], A_ub=[[1, 0, -6], [0, 1, -6], [1, 1, 0]], b_ub=[0, 0, 8], bounds=[(0, None), (0, None), (0, 1)])
tight = linprog([-1, -1, 6], A_ub=[[1, 0, -6], [0, 1, -6], [1, 1, -8]], b_ub=[0, 0, 0], bounds=[(0, None), (0, None), (0, 1)])
same([round(-loose.fun, 6), round(-tight.fun, 6), round(loose.x[2], 6)], [4, 2, round(2 / 3, 6)])
given("the smaller one of $12z$ and 8. The value is that minus $6z$. It is largest where the two meet, at $z = 2/3$: $8 - 4 = 4$", "computed above")
given(r"& x_1 \le 6z, \quad x_2 \le 6z, \\ & x_1 + x_2 \le 8z", "a model")
says("Now at most $#z$ units are possible, and the value is $#z - #z = #z$. The best is #, with $z = #$", 8, 8, 6, 2, 2, 1)
