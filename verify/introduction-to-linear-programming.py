import sys
from itertools import product

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

sys.path.append("../code/introduction-to-linear-programming")
from check_plan import APEX, check


def solve(c, up=(), low=(), equal=(), goal="max"):
    """Status, plan and value. Each limit is (row, number)."""
    sign = -1 if goal == "max" else 1
    rows = [list(map(float, row)) for row, _ in up] + [[-float(v) for v in row] for row, _ in low]
    limits = [float(b) for _, b in up] + [-float(b) for _, b in low]
    result = linprog([sign * float(v) for v in c], A_ub=rows or None, b_ub=limits or None,
                     A_eq=[row for row, _ in equal] or None, b_eq=[b for _, b in equal] or None, method="highs")
    if result.status:
        return result.status, None, None
    return 0, result.x + 0.0, sign * result.fun


HOURS = [([2, 1], 100), ([1, 2], 80)]
_, plan, best = solve([40, 50], HOURS)
same([*plan, best], [40, 20, 2600])


def profit(valves, pumps):
    allowed, value, _ = check(APEX, (valves, pumps))
    assert allowed
    return value


# --- The opening
says("A valve earns # USD. It needs # hours on the machines and # hour of assembly. A pump earns # USD. It needs # hour on the machines and # hours of assembly. This week there are # machine hours and # assembly hours", 40, 2, 1, 50, 1, 2, 100, 80)
says("The machines allow $# / # = #$ of them, and assembly would allow #. So # valves are possible, and they earn # USD. But # assembly hours", 100, 2, 50, 80, 50, profit(50, 0), 80 - 50)
says("Assembly allows $# / # = #$, the machines would allow #. So # pumps are possible. They also earn # USD, and this time # machine hours", 80, 2, 40, 100, 40, profit(0, 40), 100 - 40)
says(r"Try # valves and # pumps. The machines need $# \times # + # = #$ hours. Assembly needs $# + # \times # = #$ hours. Nothing is left over, and the profit is $# \times # + # \times # = #$ USD", 40, 20, 2, 40, 20, 100, 40, 2, 20, 80, 40, 40, 50, 20, profit(40, 20))
says("That is # USD more than either simple plan", 2600 - 2000)
whole = [(i, j) for i in range(101) for j in range(101) if 2 * i + j <= 100 and i + 2 * j <= 80]
says("In whole numbers alone there are # that fit", len(whole))
same(max(40 * i + 50 * j for i, j in whole), best)
says(r"# x_1 + x_2 &\le # \\ x_1 + #x_2 &\le #".replace("# x", "#x"), 2, 100, 2, 80)
says("Multiply the first by # and the second by #, and add them. On the left we get $#x_1 + #x_2 + #x_1 + #x_2 = #x_1 + #x_2$, and on the right $# + # = #$", 10, 20, 20, 10, 20, 40, 40, 50, 1000, 1600, 2600)
says(r"$$ #x_1 + #x_2 \le #. $$ The left side", 40, 50, 2600)
says("earns at most # USD, whether", 2600)
says("The plan with # valves and # pumps earns exactly that", 40, 20)
says("Where did the numbers # and # come from", 10, 20)

# --- The algebra
says("Here it is the profit in USD, $#x_1 + #x_2$", 40, 50)
says(r"So $x_1 \ge #$ and $x_2 \ge #$. A person knows", 0, 0)
says(r"\text{maximize } & #x_1 + #x_2 && \text{USD} \\ \text{subject to } & #x_1 + x_2 \le # && \text{machines} \\ & x_1 + #x_2 \le # && \text{assembly} \\ & x_1, x_2 \ge #", 40, 50, 2, 100, 2, 80, 0)
says("In the first constraint, # is hours per valve and $x_1$ is valves, so $#x_1$ is hours", 2, 2)
says(r"If a colleague writes $#x_1 + x_2 \le #$ and the # are pumps", 2, 80, 80)

# --- Slack
says(r"A plan like # valves and # pumps is feasible. It needs $# \times # + # = #$ machine hours, and $# - # = #$ stay unused. In assembly it needs $# + # \times # = #$ hours, and # stay unused", 30, 15, 2, 30, 15, 75, 100, 75, 25, 30, 2, 15, 60, 20)
rows = [(50, 0), (0, 40), (30, 15)]
says("| ---: | " + "| # | # | # | # | # | " * 3 + "| # | # | # | # | not possible | | # | # | # | # | # |",
     *[v for row in rows for v in (*row, *check(APEX, row)[2].values(), check(APEX, row)[1])],
     45, 20, *check(APEX, (45, 20))[2].values(), 40, 20, 0, 0, 2600)
says(r"Now a customer orders # pumps, and they must be delivered. That is a limit of the other kind, $x_2 \ge #$. Our best plan makes # pumps, so it has a surplus of #", 15, 15, 20, 5)
same(solve([40, 50], HOURS, [([0, 1], 15)])[2], 2600)
says(r"no more than # valves may be made. From $#x_1 + x_2 \le #$ and $x_2 \ge #$ we already know $#x_1 \le #$, so $x_1 \le #$", 60, 2, 100, 0, 2, 100, 50)
says(r"the warehouse holds at most # pieces, $x_1 + x_2 \le #$", 65, 65)
says(r"you get $#x_1 + #x_2 \le #$. So no plan has more than # pieces, and the rule of # is redundant", 3, 3, 180, solve([1, 1], HOURS)[2], 65)
says("at most # valves. It forbids the plan with # valves. But at # valves and # pumps it has room", 45, 50, 40, 20)
same(solve([40, 50], [*HOURS, ([1, 0], 45)])[2], 2600)
given("where $t$ goes from 0 to 1", "the ends of a way")
says(r"that $#x \le #$, and that $x$ should be as large as possible. The best is $x = #$. The limit is not binding, since $# < #$. Remove it, and $x$ can be # or #", 2, 3, max(x for x in range(9) if 2 * x <= 3), 2, 3, 5, 5000)

# --- Linear
given("such as 2.2", "an example of a fraction")
says("that costs # USD. The profit from pumps is then $#x_2 - #$ if any are made, and # if none are. One pump brings a loss of # USD, # pumps bring # USD, and # bring # USD. Doubling from # to #", 300, 50, 300, 0, 300 - 50, 20, 700, 40, 1700, 20, 40)
says("# valves and # pumps earn $# - # = #$ USD, and # valves alone still earn #", 40, 20, 2600, 300, 2300, 50, 2000)
says("With a cost of # USD it would not, because # is less than #", 700, 2600 - 700, 2000)
says("needs a variable that is # or #", 0, 1)
says("Suppose the first # pumps earn # USD each, because two loyal customers pay more, and all others earn #. Split the pumps into two variables, $u$ for the first #", 10, 70, 40, 10)
says(r"& #x_1 + #u + #v \\ \text{subject to } & #x_1 + u + v \le # \\ & x_1 + #u + #v \le # \\ & u \le #, \quad x_1, u, v \ge #", 40, 70, 40, 2, 100, 2, 2, 80, 10, 0)
split = [([2, 1, 1], 100), ([1, 2, 2], 80), ([0, 1, 0], 10)]
_, x, value = solve([40, 70, 40], split)
says("The answer is # valves, $u = #$ and $v = #$, for # USD", *x, value)
_, x, value = solve([40, 30, 70], split)
says("The first # pumps earn only # USD, because the team is still learning, and all others earn #. The same trick gives the objective $#x_1 + #u + #v$, and the solver returns # valves, $u = #$ and $v = #$, for # USD", 10, 30, 70, 40, 30, 70, *x, value)
says("The true profit of this plan is $# + # + # = #$ USD", 1600, 10 * 30, 10 * 70, 2600)
says("Say the profit is $#x_1 + #x_2 - #x_1x_2$", 40, 50, 0.5)
says("The plan with # valves and # pumps now earns $# - # = #$ USD instead of #", 40, 20, 2600, 0.5 * 40 * 20, 2200, 2600)

# --- The fleet
fleet = [([2, 7], 17), ([1, 1], 4)]
_, x, value = solve([300, 900], fleet)
says("A van costs # USD and earns # USD a day. A truck costs # USD and earns # USD a day. There are # USD to spend, and there are # drivers. In units of # USD", 20_000, 300, 70_000, 900, 170_000, 4, 10_000)
says(r"& #x_1 + #x_2 \\ \text{subject to } & #x_1 + #x_2 \le # \\ & x_1 + x_2 \le # \\ & x_1, x_2 \ge #. \end{aligned} $$ *Without whole", 300, 900, 2, 7, 17, 4, 0)
says("$x_1 = # - x_2$, so $# + #x_2 = #$ and $x_2 = #$. The best plan is # vans and # trucks, with # USD a day", 4, 8, 5, 17, x[1], x[0], x[1], value)
says("Nobody sells # trucks. The nearest whole plan is # vans and # trucks. It costs # USD, which is too much. Next, # vans and # truck: possible, # USD. Then # vans and # truck: possible, # USD. And # vans and # trucks cost # USD",
     1.8, 2, 2, 180_000, 2, 1, 1500, 3, 1, 1800, 3, 2, 200_000)
whole = {(i, j): 300 * i + 900 * j for i, j in product(range(9), repeat=2) if 2 * i + 7 * j <= 17 and i + j <= 4}
top = max(whole, key=whole.get)
same(list(whole.values()).count(whole[top]), 1)
says("# van and # trucks cost # USD, need # drivers and earn # USD a day. No rounding leads there, because the number of vans is not # or #. The best rounded plan loses # USD a day", *top, 10_000 * (2 * top[0] + 7 * top[1]), sum(top), whole[top], 2, 3, whole[top] - 1800)
given("the plan says 4,012.4 or 4,012 bottles", "an example of a large number")
says("it cannot earn more than # USD", value)

# --- Not certain
_, x, value = solve([40, 50], [([2, 1], 90), ([1, 2], 80)])
same(x, [100 / 3, 70 / 3])
says("The plan needs all # machine hours. What if a machine breaks and there are only #? Then # valves and # pumps cannot be made", 100, 90, 40, 20)
given(r"$33\tfrac{1}{3}$ valves and $23\tfrac{1}{3}$ pumps", "compared with the solver in the line above")
says("pumps, for # USD. So the broken machine itself costs only # USD", value, 2600 - value)

# --- Looks nonlinear
given(r"$x_1 / (x_1 + x_2) \ge \tfrac{1}{3}$", "the sentence, one third")
says("so we may multiply by $#(x_1 + x_2)$", 3)
says(r"#x_1 \ge x_1 + x_2, \quad \text{that is} \quad #x_1 - x_2 \ge #", 3, 2, 0)
says(r"must not be more than #.\"* An absolute value is two limits: $x_1 - x_2 \le #$ and $x_2 - x_1 \le #$".replace("\\\"", '"'), 5, 5, 5)
given("at least 18 percent.", "the sentence of the example")
P, B, C = [8, 48, 16], [2, 7, 10], [0.24, 0.50, 0.16]
says("A mill mixes # kg of feed. It must contain at least # percent protein and at most # percent fiber", 100, 18, 5)
given("| corn | 0.24 | 8% | 2% | | soybean meal | 0.50 | 48% | 7% | | wheat bran | 0.16 | 16% | 10% |", "made-up data, also in feed.py")


def feed(fiber=5, bran=0.16, limit=None):
    return solve([0.24, 0.50, bran], [([v / 100 for v in B], fiber)] + ([([0, 0, 1], limit)] if limit is not None else []), [([v / 100 for v in P], 18)], [([1, 1, 1], 100)], "min")


says("$#x_1 + #x_2 + #x_3$. The batch needs # of its # kg", 0.08, 0.48, 0.16, 18, 100)
says(r"\quad #x_1 + #x_2 + #x_3 \\ & \text{subject to} \\ & \quad x_1 + x_2 + x_3 = # \\ & \quad #x_1 + #x_2 + #x_3 \ge # \\ & \quad #x_1 + #x_2 + #x_3 \le # \\ & \quad x_1, x_2, x_3 \ge #", 0.24, 0.50, 0.16, 100, 0.08, 0.48, 0.16, 18, 0.02, 0.07, 0.10, 5, 0)
_, x, value = feed(limit=0)
same([*x, value], [75, 25, 0, 30.5])
says("With $x_1 = # - x_2$, the protein is $# + #x_2$. It reaches # at $x_2 = #$. So # kg of corn and # kg of soybean meal, for $# + # = #$ USD. The fiber is # kg", 100, 8, 0.40, 18, 25, 75, 25, 18.00, 12.50, value, 0.02 * 75 + 0.07 * 25)
says("Put in # kg of bran, and take out # kg of corn and # kg of soybean meal", 5, 4, 1)
says("The protein changes by $# - # - # = #$. The cost changes by $# - # - # = #$ USD, and the fiber grows by $# - # - # = #$ kg", 0.80, 0.32, 0.48, 0, 0.80, 0.96, 0.50, -0.66, 0.50, 0.08, 0.07, 0.35)
says("Every trade saves # cents", 66)
_, x, value = feed()
says("The fiber has room for $# - # = #$ kg, which is # trades. The result is # kg of corn, # kg of soybean meal and # kg of bran, for $# - # = #$ USD", 5, 3.25, 1.75, round(1.75 / 0.35), *x, 30.50, 5 * 0.66, value)
says("Raise the price of bran to # USD", 0.30)
assert feed(bran=0.30)[1][2] < 1e-9
says("put bran back to # and lower the fiber limit to # kg", 0.16, 3)
same(feed(fiber=3)[0], 2)
says("even without any bran, the feed has # kg of fiber", 3.25)

says("min #corn + #soy + #bran; weight: corn + soy + bran = #; protein: #corn + #soy + #bran >= #; fiber: #corn + #soy + #bran <= #", 0.24, 0.50, 0.16, 100, 0.08, 0.48, 0.16, 18, 0.02, 0.07, 0.10, 5)

# --- Shipping
given("Plant 1 has 50 pallets and plant 2 has 70. Store 1 needs 40 pallets and store 2 needs 80", "data of the example")
given("| | to store 1 | to store 2 |".replace("| |", "| USD per pallet |"), "names")
given("| from plant 1 | 4 | 6 | | from plant 2 | 5 | 3 |", "data of the example")
says("We minimize the cost $$ #x_{11} + #x_{12} + #x_{21} + #x_{22} $$", 4, 6, 5, 3)
given(r"\le 50 && \text{(plant 1)}", "data of the example")
given(r"\le 70 && \text{(plant 2)}", "data of the example")
given(r"\ge 40 && \text{(store 1)}", "data of the example")
given(r"\ge 80 && \text{(store 2)} \\ & x_{ij} \ge 0", "data of the example")
_, x, value = solve([4, 6, 5, 3], [([1, 1, 0, 0], 50), ([0, 0, 1, 1], 70)], [([1, 0, 1, 0], 40), ([0, 1, 0, 1], 80)], goal="min")
same([*x, value], [40, 10, 0, 70, 430])
given("70 pallets from plant 2 to store 2 and 40 from plant 1 to store 1. Store 2 still lacks 10, and plant 1 has exactly 10 left", "compared with the solver in the line above")
says("The cost is $# + # + # = #$ USD", 3 * 70, 4 * 40, 6 * 10, value)
says("Plants and stores have # pallets each", 120)
says("$x_{11} = # - t$, $x_{12} = # + t$ and $x_{22} = # - t$. The cost becomes $# + (# - # + # - #)t = # + #t$. So $t = #$ is best", 40, 10, 70, 430, 5, 4, 6, 3, 430, 5 - 4 + 6 - 3, 0)
given(r"\sum_{i=1}^{m} x_{ij} \ge d_j \quad \text{for each store } j \\ & x_{ij} \ge 0", "zero of the definition")
says("With # plants and # stores, these few lines describe # variables", 100, 1000, 100 * 1000)
given(r"A = \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix}, \quad b = \begin{bmatrix} 100 \\ 80 \end{bmatrix}, \\[6pt] c = \begin{bmatrix} 40 \\ 50 \end{bmatrix}", "the data of the workshop")
given(r"\text{subject to } & Ax \le b, \quad x \ge 0", "zero of the definition")
says("Here $c^T x$ is the sum $#x_1 + #x_2$", 40, 50)
says("the first says that a valve needs # machine hours and a pump #. A *column* is a recipe: the first says that a valve needs # machine hours and # assembly hour", 2, 1, 2, 1)

# --- Endings
says("If a pump earned only # USD, every machine hour would bring # USD in either product. Then # valves earn # USD, and so do # valves and # pumps", 20, 40 / 2, 50, 40 * 50, 40, 20)
same([40 * 40 + 20 * 20, solve([40, 20], HOURS)[2]], [2000, 2000])
says(r"Suppose Apex promised # valves and # pumps. Then assembly needs at least $# + # \times # = #$ hours, and there are #", 30, 30, 30, 2, 30, 90, 80)
same(solve([40, 50], HOURS, [([1, 0], 30), ([0, 1], 30)])[0], 2)
given("Look for the largest $x$ with $x < 1$. There are plans, and none is above 1, and yet no plan is best: after 0.9 comes 0.99, and after that 0.999", "an example")
given('"less than 100 hours"', "an example")
_, x, value = solve([40, 50], [([2, -1], 100), ([1, 2], 80)])
says(r"Someone typed $#x_1 - x_2 \le #$ instead of $#x_1 + x_2 \le #$", 2, 100, 2, 100)
says(r"returns # valves and # pumps with # USD, more than the true best. But this plan needs $# \times # + # = #$ machine hours", *x, value, 2, 56, 12, 124)
same(solve([40, 50], [([2, -1], 100)])[0], 3)
given("a limit of 100 may come out as 100.0000000001", "an example of a rounding error")
says("# valves and # pumps leave # machine hours", 56, 12, check(APEX, (56, 12))[2]["machining hours"])

# --- Practice
says("If rent is # USD and # valves carry # USD each, the model believes that not making a valve saves # USD", 1000, 50, 1000 / 50, 20)
given("coefficients from 0.001 to 1,000,000", "an example")
says("A mixture of # and # percent is not # percent", 8, 48, 28)
says('"# valves and # pumps. Machines and assembly are both full"', 40, 20)
says("The orders need # assembly hours, and there are #", 90, 80)
says("the one with the factors # and #", 10, 20)

# --- Exercises
_, value, left = check(APEX, (30, 25))
says("Someone suggests # valves and # pumps", 30, 25)
says(r"Machines: $# \times # + # = #$ hours, slack #. Assembly: $# + # \times # = #$ hours, slack #.", 2, 30, 25, 85, left["machining hours"], 30, 2, 25, 80, left["assembly hours"])
says("The profit is $# + # = #$ USD", 1200, 1250, value)
says("although # machine hours are idle", 15)
says("one pump less gives back # assembly hours, enough for # valves. The profit changes by $# - # = #$ USD, and the machines need $# - # = #$ hours more. The # idle hours allow # such trades, and they lead to # valves and # pumps", 2, 2, 80, 50, 30, 4, 1, 3, 15, 5, 30 + 2 * 5, 25 - 5)
given("at least 44 USD per piece", "the sentence of the exercise")
given("then at least 10.", "the sentence of the exercise")
given("No more than 30 pieces of the two products together may be left over from the 60", "the sentence of the exercise")
says(r"$x_2 \ge #x_1$, or $#x_1 - x_2 \le #$. It is easy to put the # on the wrong side. Test it with a plan: # valves and # pumps should just be allowed, and $# \times # - # = #$", 2, 2, 0, 2, 10, 20, 2, 10, 20, 0)
says(r"The average is $(#x_1 + #x_2)/(x_1 + x_2)$. The number of pieces is not negative, so multiply: $#x_1 + #x_2 \ge #x_1 + #x_2$, that is $#x_1 + #x_2 \ge #$", 40, 50, 40, 50, 44, 44, -4, 6, 0)
says("They would allow # pumps and # pumps", 0, 10)
says("So # pumps would be allowed as well", 5)
says(r'If # pieces are planned, then $# - x_1 - x_2$ are missing. "At most #" gives $# - x_1 - x_2 \le #$, that is $x_1 + x_2 \ge #$', 60, 60, 30, 60, 30, 30)
_, x, value = solve([5, 4], [([1, 1], 6), ([2, 1], 9)])
says(r"Maximize $#x_1 + #x_2$ subject to $x_1 + x_2 \le #$, $#x_1 + x_2 \le #$ and $x_1, x_2 \ge #$", 5, 4, 6, 2, 9, 0)
says("$x_1 = # - # = #$, and then $x_2 = #$. The value is $# + # = #$", 9, 6, *x, 15, 12, value)
says(r"y_1 + #y_2 &= # \\ y_1 + y_2 &= #", 2, 5, 4)
says("Subtracting gives $y_2 = #$, and then $y_1 = #$", *np.linalg.solve([[2, 1], [1, 1]], [5, 4]))
says(r"#x_1 + #x_2 = #(x_1 + x_2) + (#x_1 + x_2) \le # \times # + # = #", 5, 4, 3, 2, 3, 6, 9, 27)
says("Our plan reaches #", 27)
says(r"A budget allows $x_1 + x_2 \le #$. Two departments insist on $x_1 \ge #$ and $x_2 \ge #$", 4, 3, 2)
says(r"$x_1 + x_2 \ge #$. Together with the budget this says $# \le x_1 + x_2 \le #$", 5, 5, 4)
says("The budget has to be at least #, and with # there is exactly one plan, $(#, #)$", 5, 5, 3, 2)
says(r"$x_1 + x_2 \le # + u$, $x_1 \ge # - v$ and $x_2 \ge # - w$. Adding as before gives $# - v - w \le # + u$, so $u + v + w \ge #$. Any breaches with a total of #", 4, 3, 2, 5, 4, 1, 1)
says(r"Without the line, $x_2 = #$ and the best is # valves for # USD. With the line, the cost is paid whatever the plan is, so the best plan is the old one, for $# - F$. Pumps are worth it as long as $# - F \ge #$, that is, up to $F = #$", 0, 50, 2000, 2600, 2600, 2000, 600)
says(r"both lines for $# - #F$, only valves for $# - F$, only pumps for $# - F$, or nothing for #. Both lines are best while $# - #F \ge # - F$, again up to $F = #$", 2600, 2, 2000, 2000, 0, 2600, 2, 2000, 600)
says("When $F$ is above #, doing nothing", 2000)
says("With # products there are more than a billion", 30)
assert 2**30 > 10**9
says("explains the factors # and #", 10, 20)
