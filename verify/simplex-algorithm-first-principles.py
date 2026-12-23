import re
from fractions import Fraction as F
from math import comb

import numpy as np
from scipy.optimize import linprog

from book import given, same, says


class Equations:
    """Each basic variable, and Z, as a constant plus multiples of the nonbasic variables."""

    def __init__(self, objective, limits):
        """`limits` holds, for each slack, its right-hand side and what each variable uses."""
        zero = {name: F(0) for name in objective}
        self.rows = {"Z": (F(0), {**zero, **{k: F(v) for k, v in objective.items()}})}
        for slack, (rhs, uses) in limits.items():
            self.rows[slack] = (F(rhs), {**zero, **{k: -F(v) for k, v in uses.items()}})

    def ratios(self, enter):
        found = {k: start / -row[enter] for k, (start, row) in self.rows.items() if k != "Z" and row[enter] < 0}
        return found

    def pivot(self, enter, leave):
        assert self.ratios(enter)[leave] == min(self.ratios(enter).values()), "the first to run out leaves"
        start, row = self.rows.pop(leave)
        a = row[enter]
        new = {k: -v / a for k, v in row.items() if k != enter} | {leave: 1 / a}
        self.rows[enter] = (-start / a, new)
        for k, (other, old) in list(self.rows.items()):
            if k != enter:
                f = old[enter]
                self.rows[k] = (other + f * self.rows[enter][0],
                                {j: old.get(j, F(0)) + f * v for j, v in new.items()})
        return self

    def start(self, name):
        return self.rows[name][0]

    def of(self, name, *others):
        return [self.rows[name][0], *(self.rows[name][1][k] for k in others)]

    def value(self, name):
        return self.rows[name][0] if name in self.rows else F(0)


def line(name, equations, *others):
    """`x_2 = 40 - \\tfrac{1}{2}x_1 ...` with a # for each number, and the numbers. A factor 1 is not written."""
    start, *factors = equations.of(name, *others)
    words, values = f"{tex(name)} &= #", [start]
    for other, factor in zip(others, factors):
        if factor == 0:
            continue
        words += " + " if factor > 0 else " - "
        if abs(factor) != 1:
            words += "#"
            values.append(abs(factor))
        words += tex(other)
    return words, values


def tex(name):
    return re.sub(r"(\d)", r"_\1", name)


def block(equations, names, *others):
    for name in names:
        words, values = line(name, equations, *others)
        says(words + (r" \end{aligned}" if name == names[-1] else r" \\"), values)


def solver(c, A, b):
    answer = linprog([-v for v in c], A_ub=A, b_ub=b, method="highs")
    return answer


# --- The Apex workshop, by hand
valve, pump = 40, 50
machining, assembly = 100, 80
c, A, b = [valve, pump], [[2, 1], [1, 2]], [machining, assembly]
says("A valve earns # USD and needs # hours of machining and # hour of assembly. A pump earns # USD and needs # hour of machining and # hours of assembly. This week there are # machining hours and # assembly hours.",
     valve, A[0][0], A[1][0], pump, A[0][1], A[1][1], machining, assembly)
says("The profit is # USD, and all # machining hours and # assembly hours are idle", 0, b)
pumps = F(assembly, A[1][1])
says("would last for # pumps. The assembly hours last for only # / # = #.", F(machining, A[0][1]), assembly, A[1][1], pumps)
idle = machining - pumps * A[0][1]
says("so we make # pumps. The profit is # USD, and # machining hours are still idle", pumps, pumps * pump, idle)
half = F(A[1][0], A[1][1])
trade = valve - half * pump
says("One valve needs # assembly hour, which is half a pump. So a valve brings in # USD and costs us half a pump, # USD. The trade earns # USD.",
     A[1][0], valve, half * pump, trade)
same(half, F(1, 2))
says("On paper a valve is worth # USD. In this plan it is worth # USD", valve, trade)
net = A[0][0] - half * A[0][1]
valves = idle / net
says("Each one uses # machining hours", A[0][0])
says("so it takes # of the # idle hours. They last for # / # = # valves", net, idle, idle, net, valves)
says("at half a pump per valve, # pumps are enough for # valves", pumps, pumps / half)
says("after # valves. We now make # valves and # pumps, and the profit is # + # × # = # USD",
     valves, valves, pumps - half * valves, pumps * pump, valves, trade, pumps * pump + valves * trade)
left = [F(v).limit_denominator(100) for v in np.linalg.solve(np.array(A, float), [-1, 0])]
right = [F(v).limit_denominator(100) for v in np.linalg.solve(np.array(A, float), [0, -1])]
says("machining needs # × # − # = # hour less", 2, -left[0], left[1], 2 * -left[0] - left[1])
same(1 * -left[0], 2 * left[1])
says("Leave # machining hour idle and keep assembly full. That means # of a valve less and # of a pump more.", 1, -left[0], left[1])
says("The profit changes by # + # = # USD",
     left[0] * valve, left[1] * pump, left[0] * valve + left[1] * pump)
says("The profit changes by # − # = # USD", right[0] * valve, -right[1] * pump, right[0] * valve + right[1] * pump)
says("Leave # assembly hour idle and keep machining full. In the same way, that means # of a valve more and # of a pump less.", 1, right[0], -right[1])

# --- The same as equations
apex = lambda: Equations({"x1": valve, "x2": pump}, {"s1": (machining, {"x1": 2, "x2": 1}), "s2": (assembly, {"x1": 1, "x2": 2})})
E0, E1, E2 = apex(), apex().pivot("x2", "s2"), apex().pivot("x2", "s2").pivot("x1", "s1")
says("Z &= #x_1 + #x_2 \\\\ s_1 &= # - #x_1 - x_2 \\\\ s_2 &= # - x_1 - #x_2 \\end", valve, pump, 100, 2, 80, 2)
says("$s_1 = #$, $s_2 = #$ and $Z = #$", E0.start("s1"), E0.start("s2"), E0.start("Z"))
says(r"$x_2 = # - #x_1 - #s_2$, and put", E1.start("x2"), [-v for v in E1.of("x2", "x1", "s2")[1:]])
block(E1, ["Z", "s1", "x2"], "x1", "s2")
says("$s_1 = #$, $x_2 = #$ and $Z = #$", E1.start("s1"), E1.start("x2"), E1.start("Z"))
says("The # USD that we worked out for a valve stands in the first line. The # machining hours", E1.of("Z", "x1")[1], -E1.of("s1", "x1")[1])
block(E2, ["Z", "x1", "x2"], "s1", "s2")
says("It is the equation $Z = #x_1 + #x_2$", c)
other = [30, 25]
says("Take # valves and # pumps. That plan leaves # machining hours and # assembly hours idle, and the line gives # − # × # = # USD. Counting directly gives # × # + # × # = # USD",
     other, machining - 2 * other[0] - other[1], assembly - other[0] - 2 * other[1],
     E2.start("Z"), -E2.of("Z", "s1")[1], machining - 2 * other[0] - other[1], E2.start("Z") - 10 * (machining - 2 * other[0] - other[1]),
     other[0], valve, other[1], pump, other[0] * valve + other[1] * pump)
says("So every plan earns # USD", E2.start("Z"))
says("No plan can earn more than # USD", E2.start("Z"))
says("make # valves and # pumps. What we have", E2.start("x1"), E2.start("x2"))
solved = solver(c, A, b)
same([E2.start("x1"), E2.start("x2"), E2.start("Z")], [*solved.x, -solved.fun])
prices = [-v for v in E2.of("Z", "s1", "s2")[1:]]
same(prices, -solved.ineqlin.marginals)

# --- Corners
says("(#, #), then (#, #), then (#, #)", 0, 0, E1.value("x1"), E1.value("x2"), E2.value("x1"), E2.value("x2"))
given(r"x \ge 0", "a test of the sign")
says("For the workshop $m = #$ and $n = #$", len(b), len(c) + len(b))
given("has $x_B \\ge 0$", "a test of the sign")
given("with $B^{-1}b \\ge 0$", "a test of the sign")
given(r"some $w \ne 0$", "a test of the sign")
given(r"$\varepsilon > 0$", "a test of the sign")
given("$Aw = 0$", "an equation without data")
full = [[2, 1, 1, 0], [1, 2, 0, 1]]
names = ["x_1", "x_2", "s_1", "s_2"]
for i, j in [(2, 3), (1, 2), (0, 3), (0, 1), (1, 3), (0, 2)]:
    basic = np.linalg.solve(np.array([[row[i], row[j]] for row in full], float), b)
    point = np.zeros(4)
    point[[i, j]] = basic
    row = f"| ${names[i]}, {names[j]}$ | $(#, #)$ | $(#, #)$ |"
    if (point >= -1e-9).all():
        says(row + " # |", point, float(np.dot(c, point[:2])))
    else:
        says(row + " not feasible |", point)
same(comb(4, 2), 6)
ways = comb(100, 50)
says("A problem with # products and # limits has # variables, and the number of ways to choose # of them is about $#$", 50, 50, 100, 50, ways)
says("would need about $#$ years", ways / 1e9 / (365.25 * 24 * 3600))

# --- Reduced costs and prices
says("In the workshop we found the # USD by thinking", trade)
given("At the corner $x_N = 0$", "what nonbasic means")
B = np.array([[1, 1], [0, 2]], float)
y = np.array([0, pump]) @ np.linalg.inv(B)
says("At the corner with # pumps, the basic variables are $s_1$ and $x_2$, and the formula gives $y = (#, #)$", pumps, y)
says("An assembly hour is worth # USD to this plan", y[1])
says("A machining hour is worth # USD", y[0])
says("# × # + # × # = # USD. It earns # USD, so # USD are left", 2, y[0], 1, y[1], 2 * y[0] + y[1], valve, valve - 2 * y[0] - y[1])
says("At the last corner they are $y = (#, #)$", prices)

# --- The ratio test
for words in (r"$\bar{c}_j > 0$", "$d_i > 0$", "$d_i = 0$", "$d_i < 0$", r"d_i > 0}", r"$\theta \ge 0$", r"$\theta^* > 0$",
              r"$0 \le \theta \le \theta^*$", "$d_r > 0$", "Z(0)", r"\bar{c}_j > 0", "$Ar = 0$", "$r \\ge 0$", "$c^T r > 0$", r"$t \ge 0$", "= b + 0"):
    given(words, "a test of the sign, or an equation without data")
says("For a valve at the corner with # pumps, $d = (#, #)$: each valve takes # idle machining hours and half a pump. The ratios are # / # = # and # / # = #.",
     pumps, [-v for v in (E1.of("s1", "x1")[1], E1.of("x2", "x1")[1])], net,
     E1.start("s1"), net, E1.ratios("x1")["s1"], E1.start("x2"), half, E1.ratios("x1")["x2"])
far = E1.ratios("x1")["x2"]
says(r"would mean # valves, and then $s_1 = # - # \times # = #$. The plan would use # machining hours",
     far, E1.start("s1"), net, far, E1.start("s1") - net * far, net * far - E1.start("s1"))
for part in (1, 2, 3):
    given(f"Part {part}.", "a label")
given("of part 1", "a label")
given("by part 1", "a label")
given("$m - 1$", "one column less")

# --- Optimality
says("The workshop ended with $Z = # - #s_1 - #s_2$", E2.start("Z"), prices)
P1 = Equations({"x1": 40, "x2": 80}, {"s1": (100, {"x1": 2, "x2": 1}), "s2": (80, {"x1": 1, "x2": 2})}).pivot("x2", "s2")
says("Suppose a pump earned # USD instead of # USD. After the first step, with # pumps, the profit is # USD, an assembly hour is worth # USD, and a valve has the reduced cost # − # × # = #.",
     80, pump, P1.start("x2"), P1.start("Z"), -P1.of("Z", "s2")[1], valve, 1, -P1.of("Z", "s2")[1], P1.of("Z", "x1")[1])
says("the # valves and # pumps at the other end of that edge also earn # × # + # × # = # USD",
     E2.start("x1"), E2.start("x2"), 40, 40, 20, 80, 40 * 40 + 20 * 80)

# --- Tableaus: Z - sum(reduced cost × variable) = value, and basic + sum(-factor × nonbasic) = value
def tableau_row(equations, name, columns=("x1", "x2", "s1", "s2")):
    start, row = equations.rows[name]
    return [F(int(k == name)) if k not in row else -row[k] for k in columns] + [start]


says("$Z = #x_1 + #x_2$ becomes $Z - #x_1 - #x_2 = #$", c, c, 0)
given("hold a single 1", "a unit column")
CELLS = "| $#$ | $#$ | $#$ | $#$ | $#$ |"
says("| $Z$ " + CELLS, *(tableau_row(E, "Z") for E in (E0, E1, E2)))
says("| $s_1$ " + CELLS + " $# / # = #$ |", tableau_row(E0, "s1"), 100, 1, E0.ratios("x2")["s1"])
says("| $s_2$ " + CELLS + " $# / # = #$ |", tableau_row(E0, "s2"), 80, 2, E0.ratios("x2")["s2"])
says("| $s_1$ " + CELLS + " $# / (#) = #$ |", tableau_row(E1, "s1"), 60, F(3, 2), E1.ratios("x1")["s1"])
says("| $x_2$ " + CELLS + " $# / (#) = #$ |", tableau_row(E1, "x2"), 40, F(1, 2), E1.ratios("x1")["x2"])
says("| $x_1$ " + CELLS, tableau_row(E2, "x1"))
says("| $x_2$ " + CELLS, tableau_row(E1, "x2"), tableau_row(E2, "x2"))
says("The entry $#$ is the most negative, so $x_2$ enters. Its column holds $d = (#, #)$. The smallest ratio is #, in the row of $s_2$",
     -pump, A[0][1], A[1][1], min(E0.ratios("x2").values()))
says("is the pivot, here #.", A[1][1])
given("with the factor 1", "what a pivot does")

rows0 = {k: np.array(tableau_row(E0, k)) for k in ("Z", "s1", "s2")}
new_x2 = rows0["s2"] / 2
same(new_x2, tableau_row(E1, "x2"))
same(rows0["s1"] - 1 * new_x2, tableau_row(E1, "s1"))
same(rows0["Z"] + 50 * new_x2, tableau_row(E1, "Z"))
says("the row of $s_2$ divided by #", 2)
says("the old one minus # times the new row of $x_2$", 1)
says("the old one plus # times the new row of $x_2$", 50)
new_x1 = np.array(tableau_row(E1, "s1")) * F(2, 3)
same(new_x1, tableau_row(E2, "x1"))
same(np.array(tableau_row(E1, "x2")) - F(1, 2) * new_x1, tableau_row(E2, "x2"))
same(np.array(tableau_row(E1, "Z")) + 15 * new_x1, tableau_row(E2, "Z"))
says("The smallest ratio is #, so $s_1$ leaves. The pivot is #.", min(E1.ratios("x1").values()), net)
says("the row of $s_1$ times #", 1 / net)
says("the old one minus # times the new row of $x_1$", half)
says("the old one plus # times the new row of $x_1$", trade)
says("this is the optimum: $x_1 = #$, $x_2 = #$ and $Z = #$", E2.start("x1"), E2.start("x2"), E2.start("Z"))
given("a slack has $c_j = 0$", "an idle hour earns nothing")
inverse = [tableau_row(E2, "x1")[2:4], tableau_row(E2, "x2")[2:4]]
same(inverse, np.linalg.inv(np.array(A, float)))
says(r"B^{-1} = \begin{bmatrix} # & # \\ # & # \end{bmatrix}, \qquad y = (#, #)", inverse, prices)
says("it does: # × # + # × # = # USD", prices[0], 100, prices[1], 80, prices[0] * 100 + prices[1] * 80)

# --- Matrices, at the corner where only pumps are made
inv = np.linalg.inv(B)
x_B = inv @ b
says(r"B &= \begin{bmatrix} # & # \\ # & # \end{bmatrix}, \quad B^{-1} = \begin{bmatrix} # & # \\ # & # \end{bmatrix}", B, inv)
says(r"\begin{bmatrix} # - # \\ # \end{bmatrix} = \begin{bmatrix} # \\ # \end{bmatrix} \\ y^T", 100, 40, 40, x_B)
says(r"\begin{bmatrix} # & # \end{bmatrix} B^{-1} = \begin{bmatrix} # & # \end{bmatrix}", 0, pump, y)
says(r"\bar{c}_1 &= # - (# \times # + # \times #) = #", valve, y[0], 2, y[1], 1, valve - y @ [2, 1])
says(r"\bar{c}_{s_2} &= # - (# \times # + # \times #) = #", 0, y[0], 0, y[1], 1, 0 - y @ [0, 1])
says(r"\begin{bmatrix} # - # \\ # \end{bmatrix} = \begin{bmatrix} # \\ # \end{bmatrix} \end{aligned}", 2, half, half, inv @ [2, 1])

# --- Three products
three = lambda: Equations({"x1": 40, "x2": 50, "x3": 60},
                          {"s1": (100, {"x1": 2, "x2": 1, "x3": 2}), "s2": (80, {"x1": 1, "x2": 2, "x3": 2}), "s3": (30, {"x1": 1, "x3": 1})})
T0, T1 = three(), three().pivot("x3", "s3")
T2 = three().pivot("x3", "s3").pivot("x2", "s2")
T3 = three().pivot("x3", "s3").pivot("x2", "s2").pivot("x1", "x3")
says("A manifold earns # USD, more than either other product. It needs # hours of machining and # hours of assembly. Valves and manifolds must also be tested, # hour each, on a test bench that is free for # hours.",
     60, 2, 2, 1, 30)
says("Z &= #x_1 + #x_2 + #x_3 \\\\ s_1 &= # - #x_1 - x_2 - #x_3 \\\\ s_2 &= # - x_1 - #x_2 - #x_3 \\\\ s_3 &= # - x_1 - x_3",
     40, 50, 60, 100, 2, 2, 80, 2, 2, 30)
says("The largest reduced cost is #, so $x_3$ enters. The ratios are # / # = #, # / # = # and # / # = #.", 60,
     100, 2, T0.ratios("x3")["s1"], 80, 2, T0.ratios("x3")["s2"], 30, 1, T0.ratios("x3")["s3"])
says("$x_3 = # - x_1 - s_3$", T1.start("x3"))
block(T1, ["Z", "s1", "s2", "x3"], "x1", "x2", "s3")
says("The plan is # manifolds for # USD. A valve now has the reduced cost #: it would take a bench hour away from a manifold, and lose # USD to earn # USD",
     T1.start("x3"), T1.start("Z"), T1.of("Z", "x1")[1], 60, 40)
says("It shrinks $s_1$ by # and $s_2$ by # for each pump", -T1.of("s1", "x2")[1], -T1.of("s2", "x2")[1])
says("The ratios are # / # = # and # / # = #. So $s_2$ leaves, with $x_2 = # + #x_1 - #s_2 + s_3$",
     40, 1, T1.ratios("x2")["s1"], 20, 2, T1.ratios("x2")["s2"], T2.start("x2"), T2.of("x2", "x1")[1], -T2.of("x2", "s2")[1])
block(T2, ["Z", "s1", "x2", "x3"], "x1", "s2", "s3")
says("Its reduced cost has gone from # to #.", T1.of("Z", "x1")[1], T2.of("Z", "x1")[1])
says("still loses # USD directly, but the assembly hour that becomes free makes half a pump, worth # USD", 60 - 40, F(50, 2))
same(-20 + F(50, 2), T2.of("Z", "x1")[1])
says("It shrinks $s_1$ by # and $x_3$ by # per valve", -T2.of("s1", "x1")[1], -T2.of("x3", "x1")[1])
assert T2.of("x2", "x1")[1] > 0
says("The ratios are # / (#) = # and # / # = #. The manifolds", 30, F(1, 2), T2.ratios("x1")["s1"], 30, 1, T2.ratios("x1")["x3"])
says("with $x_1 = # - x_3 - s_3$", T3.start("x1"))
block(T3, ["Z", "s1", "x2", "x1"], "x3", "s2", "s3")
says("The best plan is # valves, # pumps and no manifolds, for # USD, with # machining hours idle", T3.start("x1"), T3.start("x2"), T3.start("Z"), T3.start("s1"))
solved = solver([40, 50, 60], [[2, 1, 2], [1, 2, 2], [1, 0, 1]], [100, 80, 30])
same([T3.start("x1"), T3.start("x2"), 0, T3.start("Z")], [*solved.x, -solved.fun])
bench, hour = -T3.of("Z", "s3")[1], -T3.of("Z", "s2")[1]
same([0, hour, bench], -solved.ineqlin.marginals)
bill = 2 * hour + bench
says("An assembly hour is worth # USD, a bench hour # USD", hour, bench)
says("A manifold uses hours worth # × # + # × # = # USD and earns # USD. To enter the plan it would have to earn more than # USD",
     2, hour, 1, bench, bill, 60, bill)

# --- Entering rules
V1, V2 = three().pivot("x1", "s3"), three().pivot("x1", "s3").pivot("x2", "s2")
assert all(v <= 0 for v in V2.rows["Z"][1].values()), "two pivots are enough"
says("although # is the smallest of the three numbers, two pivots are enough: # valves for # USD, then # pumps for # USD",
     40, V1.start("x1"), V1.start("Z"), V2.start("x2"), V2.start("Z"))
says("the reduced cost of a box is # USD", 10 * valve)

# --- Unbounded
overtime = lambda: Equations({"x1": 40, "x2": 50, "u": -8, "v": -15},
                             {"s1": (100, {"x1": 2, "x2": 1, "u": -1}), "s2": (80, {"x1": 1, "x2": 2, "v": -1})})
O2 = overtime().pivot("x2", "s2").pivot("x1", "s1")
O3 = overtime().pivot("x2", "s2").pivot("x1", "s1").pivot("v", "x1")
given("the entry of $x_j$ is 1, the basic variables have the entries $-d$, and all others are 0", "what the theorem says")
given("A_j - A_j = 0", "an equation without data")
says("An extra machining hour costs # USD and an extra assembly hour costs # USD", 8, 15)
says(r"& #x_1 + #x_2 - #u - #v \\ \text{subject to } & #x_1 + x_2 - u \le # \\ & x_1 + #x_2 - v \le # \\ & x_1, x_2, u, v \ge #",
     40, 50, 8, 15, 2, 100, 2, 80, 0)
says("lead to # valves and # pumps. At this corner the hours are worth # USD and # USD", O2.start("x1"), O2.start("x2"), prices)
says("are # − # = # for $u$ and # − # = # for $v$", prices[0], 8, O2.of("Z", "u")[1], prices[1], 15, O2.of("Z", "v")[1])
says("Each hour of it means # of a pump more and # of a valve less, so the valves run out after # / (#) = # hours",
     O2.of("x2", "v")[1], -O2.of("x1", "v")[1], 40, F(1, 3), O2.ratios("v")["x1"])
block(O3, ["Z", "x2", "v"], "x1", "s1", "s2", "u")
says("The plan is now # pumps with # hours of assembly overtime, for # USD. Machining overtime has the reduced cost #",
     O3.start("x2"), O3.start("v"), O3.start("Z"), O3.of("Z", "u")[1])
assert O3.ratios("u") == {}, "nothing runs out"
more = [O3.of("x2", "u")[1], F(1), O3.of("v", "u")[1]]
says("# more pump, # more hour of machining overtime, # more hours of assembly overtime. The hours cost # + # × # = # USD, the pump earns # USD, and # USD remain",
     more, 8, more[2], 15, 8 + more[2] * 15, 50, 50 - 8 - more[2] * 15)
same(50 - 8 - more[2] * 15, O3.of("Z", "u")[1])
says('model="max #x1 + #x2 - #u - #v; machining: #x1 + x2 - u <= #; assembly: x1 + #x2 - v <= #"', 40, 50, 8, 15, 2, 100, 2, 80)
says("costs # × # + # = # USD in extra hours and earns # USD", 2, 8, 15, 2 * 8 + 15, 40)
no_pumps = solver([40, 50, -8, -15], [[2, 1, -1, 0], [1, 2, 0, -1], [0, 1, 0, 0]], [100, 80, 40])
assert no_pumps.status == 3, "still unbounded with a limit on the pumps"
recipe = np.array([1 / 3, 1 / 3, 1, 1])  # what the solver on the page answers
same(np.array([[2, 1, -1, 0], [1, 2, 0, -1]]) @ recipe, [0, 0])
says("a third of a pump and one hour of each kind of overtime. That brings in # USD and costs # USD", recipe[:2] @ [40, 50], recipe[2:] @ [8, 15])
capped = solver([40, 50, -8, -15], [[2, 1, -1, 0], [1, 2, 0, -1], [0, 0, 0, 1]], [100, 80, 30])
says("Add the line `v <= #` and solve again", 30)
says("# valves, no pumps and # hours of machining overtime, for # USD", capped.x[0], capped.x[2], -capped.fun)
same([capped.x[1], capped.x[3]], [0, 30])

# --- Degeneracy
tie = lambda: Equations({"x1": 40, "x2": 50}, {"s1": (100, {"x1": 2, "x2": 1}), "s2": (80, {"x1": 1, "x2": 2}), "s3": (40, {"x2": 1})})
D0, D1 = tie(), tie().pivot("x2", "s3")
D2 = tie().pivot("x2", "s3").pivot("x1", "s2")
D3 = tie().pivot("x2", "s3").pivot("x1", "s2").pivot("s3", "s1")
says(r"Suppose Apex has casings for only # pumps. The new limit $x_2 \le #$ passes through the corner (#, #)", 40, 40, 0, 40)
says("Z &= #x_1 + #x_2 \\\\ s_1 &= # - #x_1 - x_2 \\\\ s_2 &= # - x_1 - #x_2 \\\\ s_3 &= # - x_2", 40, 50, 100, 2, 80, 2, 40)
says("When $x_2$ enters, the ratios are #, # and #", D0.ratios("x2")["s1"], D0.ratios("x2")["s2"], D0.ratios("x2")["s3"])
block(D1, ["Z", "s1", "s2", "x2"], "x1", "s3")
says("$x_1$ enters with the reduced cost #, and the ratio in the row of $s_2$ is # / # = #", D1.of("Z", "x1")[1], D1.start("s2"), 1, D1.ratios("x1")["s2"])
block(D2, ["Z", "s1", "x1", "x2"], "s2", "s3")
says("The plan is still # pumps for # USD", D2.start("x2"), D2.start("Z"))
says("$s_3$ can rise by # / # = #, and the next corner is # valves and # pumps, for # + # × # = # USD",
     60, 3, D2.ratios("s3")["s1"], D3.start("x1"), D3.start("x2"), 2000, 30, 20, D3.start("Z"))

# --- Code, cost and practice
says("with the reduced cost #. Assembly and the test bench are used up, and their prices are # and #", T3.of("Z", "x3")[1], hour, bench)
says("With # limits and # variables that is about ten million multiplications", 1000, 10000)
same(1000 * 10000, 10**7)
given("the summer of 1947", "from the source cottle-johnson-wets-2007")
listing = {int(row[0]): row for row in (line.split() for line in open("../code/simplex-algorithm-first-principles/count_pivots.py.out", encoding="utf-8")) if row and row[0].isdigit()}
last = listing[80]
says("With # products and # limits there are about $#$ ways to choose a basis. The method needs # pivots on average, and # in the worst of # problems",
     80, 80, 10 ** round(np.log10(float(comb(160, 80)))), F(last[1]), int(last[4]), 100)
averages = [float(listing[size][1]) for size in (5, 10, 20, 40, 80)]
assert all(b < 2 * a for a, b in zip(averages, averages[1:])), "less than a factor of two each time"
given("both tolerances are $10^{-7}$", "from the source highs-options")
given("$10^{-7}$ of one is not like $10^{-7}$ of the other", "the same tolerance")
dearer = Equations({"x1": 40, "x2": 50, "x3": 70}, {"s1": (100, {"x1": 2, "x2": 1, "x3": 2}), "s2": (80, {"x1": 1, "x2": 2, "x3": 2}), "s3": (30, {"x1": 1, "x3": 1})})
dearer.pivot("x1", "s3").pivot("x2", "s2")
says("rises from # to # USD", 60, 70)
says("The manifold now has # − # = # USD, so it enters, valves run out after #", 70, bill, dearer.of("Z", "x3")[1], dearer.ratios("x3")["x1"])
dearer.pivot("x3", "x1")
assert all(v <= 0 for v in dearer.rows["Z"][1].values())
says("the new optimum is # manifolds and # pumps for # USD", dearer.start("x3"), dearer.start("x2"), dearer.start("Z"))
says("One earns # USD, but it takes # assembly hours and # bench hour. The present plan uses those hours for pumps and valves, where they are worth # USD. Manifolds would be worth making if they earned more than # USD",
     60, 2, 1, bill, bill)
says("still earns # USD, and nothing in the model limits the overtime", O3.of("Z", "u")[1])
says("For the workshop: # × # + # × # = # USD, and # × # + # × # = # USD", 40, 40, 50, 20, 2600, 10, 100, 20, 80, 2600)
