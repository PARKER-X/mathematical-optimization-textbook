from itertools import combinations, product
from math import comb, floor, sqrt

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

lines = lambda name: open(f"../code/{name}.py.out", encoding="utf-8").read().splitlines()[1:]


def lp(c, A, b, **k):
    r = linprog([-v for v in c], A_ub=A, b_ub=b, **k)
    return round(-r.fun, 6), [round(float(v), 6) + 0.0 for v in r.x]


# --- parity
given(r"with $2z_1 + \dots + 2z_n = n$", "from the chapter before")
says("For # variables, the tree had # boxes", 11, int(lines("branch-and-bound/worst_case")[-1].split()[1]))
says("it can divide by #:", 2)
given(r"z_1 + \dots + z_n = \tfrac{n}{2}", "a formula"), given("and $n/2$ is not", "a formula")

# --- the carpenter
A, b, c = [[3, 5], [3, 1]], [21, 18], [3, 4]
says("A bench needs # boards and # hours, a table # boards and # hour. There are # boards and # hours. A bench brings # hundred USD, a table # hundred", 3, 3, 5, 1, 21, 18, 3, 4)
says(r"\max\ & #x_1 + #x_2 \\ \text{s.t.}\ & #x_1 + #x_2 \le # \\ & #x_1 + x_2 \le # \\ & x_1, x_2 \ge #", 3, 4, 3, 5, 21, 3, 18, 0)
value, x = lp(c, A, b)
says("The relaxation makes # benches and # tables, worth #", *x, value)
given(r"x_1 + x_2 \le \tfrac{21}{6} + \tfrac{18}{6} = 6.5", "computed next")
same((21 + 18) / 6, 6.5)
says(r"so $x_1 + x_2 \le #$. The relaxation has $# + # = #$ and", 6, 5.75, 0.75, 6.5)
given(r"Since $x_j \ge 0$, a smaller", "a formula")
says(r"$x_1 + x_2 \le #$ and $#x_1 + #x_2 \le #$. After them the best corner is # benches and # table, worth #", 6, 2, 3, 13, 5, 1, 19)
same(lp(c, A + [[1, 1], [2, 3]], b + [6, 13])[1], [5, 1])
plans = [p for p in product(range(9), repeat=2) if all(np.dot(r, p) <= s for r, s in zip(A, b))]
same(max(3 * p + 4 * q for p, q in plans), 19)

# --- the rounding error
says(r"A limit says $#x \le #$, and the program divides by # to get $x \le #$", 0.1, 0.3, 0.1, 3)
says("`# / #` is #. Rounded down, that is #. The program adds $x \\le #$, and every plan with $x = #$", 0.3, 0.1, 2.9999999999999996, 2, 2, 3)
assert repr(0.3 / 0.1) == "2.9999999999999996" and floor(0.3 / 0.1) == 2
says("a tiny error becomes an error of #", 1)

# --- Gomory
says("In # Ralph", 1958)
inverse = np.linalg.inv(np.array(A, float))
same([round(v * 12, 9) for v in inverse[0]], [-1, 5])
given(r"x_1 - \tfrac{1}{12}s_1 + \tfrac{5}{12}s_2 = 5.75", "the inverse above")
says("plus a rest between # and #. So $# = # + #$", 0, 1, 5.75, 5, 0.75)
given(r"and $-\frac{1}{12} = -1 + \frac{11}{12}$", "a split")
given(r"x_1 - s_1 - 5 = 0.75 - \tfrac{11}{12}s_1 - \tfrac{5}{12}s_2", "tried below")
for s1, s2 in [(0, 0), (3, 1), (2.5, 7)]:
    x1 = 5.75 + s1 / 12 - 5 * s2 / 12
    same(round(x1 - s1 - 5, 9), round(0.75 - 11 / 12 * s1 - 5 / 12 * s2, 9))
says("It is at most #, since the slacks are not negative. It equals the left side, so it is whole. A whole number that is at most # is at most #", 0.75, 0.75, 0)
given(r"\tfrac{11}{12}s_1 + \tfrac{5}{12}s_2 \ge 0.75", "from the split")
says(r"At the corner both slacks are #, and $# \ge #$ is false", 0, 0, 0.75)
says(r"Put $s_1 = # - #x_1 - #x_2$ and $s_2 = # - #x_1 - x_2$ into it, and you get $#x_1 + #x_2 \le #$", 21, 3, 5, 18, 3, 4, 5, 26)
mix = lambda u, v: [round(u * 3 + v * 3, 9), round(u * 5 + v, 9), round(u * 21 + v * 18, 9)]
same(mix(11 / 12, 5 / 12), [4, 5, 26.75])
given(r"as mixing $\frac{11}{12}$ and $\frac{5}{12}$", "from the row")
rounds = [float(r.split()[1]) for r in lines("cutting-plane-methods/gomory")]
given("But it needed four cuts, where two would do. Look at the third bound, 19.8. Then a cut comes that brings it down to 19.0", "the output")
same([rounds[2], rounds[3], len(rounds) - 1], [19.8, 19, 4])

# --- measuring
cuts = [([1, 1], 6), ([3, 2], 18), ([4, 5], 26)]
says("the first corner $(#, #)$", 5.75, 0.75)
says(r"$#x_1 + #x_2 \le #$ says the same as $x_1 + x_2 \le #$ and is", 2, 2, 12, 6)
far = [np.dot(r, [5.75, 0.75]) - s for r, s in cuts]
says(r"- $x_1 + x_2 \le #$: the corner has #. The distance is $#/\sqrt{#} \approx #$", 6, 6.5, far[0], 2, round(far[0] / sqrt(2), 2))
given("$3x_1 + 2x_2 \\le 18$: the corner has 18.75. The distance is $0.75/\\sqrt{13} \\approx 0.21$", "computed next")
given("$4x_1 + 5x_2 \\le 26$: the corner has 26.75. The distance is $0.75/\\sqrt{41} \\approx 0.12$", "computed next")
same([far[1], far[2]], [0.75, 0.75])
same([round(far[1] / sqrt(13), 2), round(far[2] / sqrt(41), 2)], [0.21, 0.12])
same(mix(1 / 4, 3 / 4), [3, 2, 18.75])
buys = [lp(c, A + [r], b + [s])[0] for r, s in cuts]
says("the bound falls from # to #. With the second it falls to #, and with the third to #", value, *buys)
touch = [[p for p in plans if np.dot(r, p) == s] for r, s in cuts]
says("goes through the plans $(#, #)$ and $(#, #)$. The second goes through one plan, $(#, #)$", 6, 0, 5, 1, 6, 0)
assert sorted(touch[0]) == [(5, 1), (6, 0)] and touch[1] == [(6, 0)] and touch[2] == []
given("a piece with $n - 1$ dimensions", "a formula")
says("the line $x_1 + x_2 = #$ is a facet", 6)

# --- covers
given(r"\sum_{i \in C} z_i \le |C| - 1", "a formula")
says("A drone can carry # kg. The parcels weigh #, # and # kg", 10, 6, 6, 5)
given(r"since $6 + \frac{2}{3} \times 6 = 10$", "computed next")
same(round(6 + 2 / 3 * 6, 9), 10)
says(r"The first two weigh # kg. They do not fit together, so $z_1 + z_2 \le #$", 12, 1)
given(r"The relaxation has $1 + \frac{2}{3}$", "from above")
says("Then # kg are left", 5)
says(r"z_1 + z_2 + z_3 \le #. $$ This", 1)
says("A limit with # items can have", 100)
assert comb(100, 50) > 1e28
given(r"write the cut as $\sum_{i \in C}(1 - z_i) \ge 1$. In words: the items of the cover lack at least 1 together", "a formula")
given(r"& \sum_i (1 - \hat z_i)\,u_i \\ \text{s.t.}\ & \sum_i w_i u_i \ge W + 1 \\ & u_i \in \{0, 1\}", "a formula")
says("If the minimum is less than #, you have a broken cover. If it is # or more", 1, 1)
out = lines("cutting-plane-methods/covers")
bounds = [(float(r.split()[3]), int(r.split()[-1])) for r in out if r.startswith("round")]
says("These are the # projects from the last chapter. The bound begins at #, and the best value is #. In four rounds, # cuts bring the bound down to #, and the tree shrinks from # boxes to #",
     14, round(bounds[0][0], 1), int(out[0].split()[2]), sum(n for _, n in bounds), round(bounds[-1][0], 1), int(out[0].split()[3]), int(out[-1].split()[3]))
says("The gap was #, and", round(bounds[0][0] - 252, 1))
assert 0.08 < (bounds[0][0] - bounds[-1][0]) / (bounds[0][0] - 252) < 0.12

# --- lots
says("had the weak bound #, and the true cost is #. A model with # variables", 80, 335, 6 * 7 // 2 + 6)
says(r"any set of weeks from # to $\ell$", 1)
given(r"\ge d_{1,\ell}. $$ </Theorem>", "a formula"), given(r"the first sum alone is at least $d_{1,\ell}$", "a formula")
given("covers the demand up to week $t - 1$", "a formula"), given(r"Together that is at least $d_{1,\ell}$", "a formula")
says("there are $# + # + # + # + # + # = #$ such limits", 2, 4, 8, 16, 32, 64, 126)
given(r"even this sum is at least $d_{1,\ell}$", "a formula")
rounds = [(float(r.split()[3]), int(r.split()[-1])) for r in lines("cutting-plane-methods/lot_cuts") if r.startswith("round")]
same([rounds[0][0], len(rounds) - 1], [80, 5])
says("Five rounds, # cuts, and the bound is #. The switches are whole, and nothing was split. We used # of # limits", sum(n for _, n in rounds), rounds[-1][0], 20, 126)
# every cut holds for every plan in a small case, and one of them is broken without the theorem
need = np.array([20, 60, 10, 50, 70, 15])
rng = np.random.default_rng(0)
for _ in range(300):
    y = rng.integers(0, 2, 6)
    y[0] = 1
    x, stock = np.zeros(6), 0
    for t in range(6):
        later = [k for k in range(t + 1, 6) if y[k]]
        must = need[t:(later[0] if later else 6)].sum() - stock
        x[t] = y[t] * max(0, must + rng.integers(0, 40))
        stock += x[t] - need[t]
        assert stock >= 0
    for last in range(6):
        useful = [need[t:last + 1].sum() for t in range(last + 1)]
        assert sum(min(x[t], useful[t] * y[t]) for t in range(last + 1)) >= need[:last + 1].sum() - 1e-9

# --- trucks
given("title=\"2.4 truckloads\"", "the title")
says(r"You have to move # truckloads. Your own trucks $y$ cost # USD each, full or not. A forwarder takes any amount $s$ for # USD per truckload. So $y + s \ge #$", 2.4, 500, 700, 2.4)
says("sends # trucks for # USD", 2.4, 2.4 * 500)
says("With two, it is at least #. So for each truck below three, the forwarder gets at least #", 0.4, 0.4)
says(r"s \ge #\,(# - y)", 0.4, 3)
says(r"For $y = #$ it says $s \ge #$, and for $y = #$ it says $s \ge #$. Both are right. For $y = #$ it says #, and the truth is #", 3, 0, 2, 0.4, 1, 0.8, 1.4)
says(r"two trucks and # with the forwarder, for $# + # = #$ USD", 0.4, 1000, 280, 1280)
r = linprog([500, 700], A_ub=[[-1, -1], [-0.4, -1]], b_ub=[-2.4, -1.2])
same([round(r.fun, 6), *r.x.round(6)], [1280, 2, 0.4])
same(min(500 * y + 700 * max(0, 2.4 - y) for y in range(5)), 1280)
says("and $f > #$. Then", 0), says(r"with whole $y$ and $s \ge #$ implies", 0)
says(r"the right side is at most #. Otherwise", 0)
says(r"is a whole number and at least #. Then $s \ge b - y = f + (k - #)$. Since $f \le #$, this is at least $f + f(k - #) = fk$", 1, 1, 1, 1)
given("x_0 + \\sum_j a_j x_j", "a name")
says(r"with $# < f < #$", 0, 1)
given(r"write $a_j = \lceil a_j \rceil - (1 - f_j)$. All whole parts and $x_0$ go", "a formula")
says("with $c_k > #$. And $M$", 0), given(r"$(1 - f_j)x_j$ for the large rests", "a formula"), says("with $c_k < #$. Both are at least #", 0, 0)
given(r"If $z \le 0$, then $P = f - z + M \ge f$. If $z \ge 1$, then $M = P + z - f \ge 1 - f$", "a formula")
given(r"In the first case $P/f \ge 1$, in the second $M/(1 - f) \ge 1$", "a formula")
given(r"\frac{P}{f} + \frac{M}{1 - f} \ge 1", "a formula")
says("all the other variables are #, so the left side is #", 0, 0)

given(r"x_1 + 0.2x_2 + 1.8x_3 & \\ {} + 0.6s_1 - 0.5s_2 &= 2.4", "an example")
says("Here $f = #$ and $# - f = #$", 0.4, 1, 0.6)
says("- $x_2$ has the rest #, which is at most #. Coefficient $#/# = #$", 0.2, 0.4, 0.2, 0.4, 0.5)
given(r"$x_3$ has the rest 0.8, which is more. Coefficient $(1 - 0.8)/0.6 = \frac{1}{3}$", "computed next")
given(r"Coefficient $0.6/0.4 = 1.5$", "computed next"), given(r"Coefficient $0.5/0.6 = \frac{5}{6}$", "computed next")
same([round(0.2 / 0.6, 9), round(0.6 / 0.4, 9), round(0.5 / 0.6, 9)], [round(1 / 3, 9), 1.5, round(5 / 6, 9)])
given(r"0.5x_2 + \tfrac{1}{3}x_3 + 1.5s_1 + \tfrac{5}{6}s_2 \ge 1", "from the list")
says("With $x_1 = #$ and $s_2 = #$, the row holds", 3, 1.2)
given(r"the cut gives $\frac{5}{6} \times 1.2 = 1$", "computed next")
says("With $x_1 = #$, $x_3 = #$ and $s_2 = #$, it gives", 1, 1, 0.8)
given(r"it gives $\frac{1}{3} + \frac{2}{3} = 1$", "computed next")
same([round(3 - 0.5 * 1.2, 9), round(1 + 1.8 - 0.5 * 0.8, 9)], [2.4, 2.4])
same([round(5 / 6 * 1.2, 9), round(1 / 3 + 5 / 6 * 0.8, 9)], [1, 1])
for x2, x3, x1 in product(range(6), range(4), range(-8, 9)):  # the cut holds for all plans with one tons variable at a time
    rest = 2.4 - x1 - 0.2 * x2 - 1.8 * x3
    s1, s2 = (rest / 0.6, 0) if rest >= 0 else (0, -rest / 0.5)
    assert 0.5 * x2 + x3 / 3 + 1.5 * s1 + 5 / 6 * s2 >= 1 - 1e-9
says("In the # s they were".replace("# s", "#s"), 1990)

# --- flow cover
says(r"each has a switch: $# \le x_j \le u_jy_j$", 0)
says(r"with $\lambda > #$. Write $(v)^+$ for the larger one of $v$ and #", 0, 0)
given(r"(u_j - \lambda)^+ (1 - y_j) \le b", "a formula")
says("the second sum is #, and the limit", 0)
says(r"two pipes can carry # and # units into a tank that takes #. Then $\lambda = #$, and $x_1 + x_2 + #(# - y_1) + #(# - y_2) \le #$", 6, 7, 10, 3, 3, 1, 4, 1, 10)
says("may carry at most $# - # = #$", 10, 3, 7)
for y1, y2 in product((0, 1), repeat=2):
    assert min(10, 6 * y1 + 7 * y2) + 3 * (1 - y1) + 4 * (1 - y2) <= 10
for _ in range(500):
    u = rng.integers(1, 10, 4)
    room = int(rng.integers(1, max(2, u.sum())))
    if (lam := u.sum() - room) > 0:
        for y in product((0, 1), repeat=4):
            assert min(room, np.dot(u, y)) + sum(max(0, u[j] - lam) * (1 - y[j]) for j in range(4)) <= room

says("See the example with # and #", 0.3, 0.1)
says(r"I take $#x_1 + #x_2 \le #$, divide by #, and get $x_1 + x_2 \le #$. The left side is whole, so it is at most #", 2, 2, 5, 2, 2.5, 2)

# --- exercises
says(r"by rounding from $#x_1 + #x_2 \le #$? What follows from $#z_1 + #z_2 + #z_3 \le #$", 2, 2, 5, 4, 4, 4, 9)
says(r"*First:* divide by #. From $x_1 + x_2 \le #$ we get $x_1 + x_2 \le #$. The point $(#, #)$ is", 2, 2.5, 2, 2.5, 0)
says(r"*Second:* divide by #. From $z_1 + z_2 + z_3 \le #$ we get $z_1 + z_2 + z_3 \le #$. The point $(#, #, #)$ is removed. In words: of three things of size #, only two fit into #", 4, 2.25, 2, 1, 1, 0.25, 4, 9)
says(r"minimal covers of $#z_1 + #z_2 + #z_3 \le #$", 5, 4, 3, 6)
says("The pairs weigh $# + # = #$, $# + # = #$ and $# + # = #$, all more than #", 5, 4, 9, 5, 3, 8, 4, 3, 7, 6)
says(r"$z_1 + z_2 \le #$, $z_1 + z_3 \le #$ and $z_2 + z_3 \le #$", 1, 1, 1)
says(r"at most one can be taken: $z_1 + z_2 + z_3 \le #$. It is stronger, because $(#, #, #)$", 1, 0.5, 0.5, 0.5)
says("stands $x_2 + #s_1 + #s_2 = #$", 0.25, 0.5, 2.75)
says(r"Split $# = # + #$. Then $x_2 - # = # - #s_1 - #s_2$. The left side is whole and the right side at most #, so both are at most #. That gives $#s_1 + #s_2 \ge #$, or times four, $s_1 + #s_2 \ge #$",
     2.75, 2, 0.75, 2, 0.75, 0.25, 0.5, 0.75, 0, 0.25, 0.5, 0.75, 2, 3)
says(r"since $x_2 \le #$ and whole, $x_2 \le #$", 2.75, 2)
says("here $f = #$, and both", 0.75)
given(r"The coefficients are $0.25/0.75 = \frac{1}{3}$ and $0.5/0.75 = \frac{2}{3}$. So $\frac{1}{3}s_1 + \frac{2}{3}s_2 \ge 1$", "fractions")
says(r"Times three, this is $s_1 + #s_2 \ge #$ again", 2, 3)
says(r"For $#z_1 + #z_2 + #z_3 + #z_4 \le #$ with zeros and ones, items # and # are a minimal cover. Can item # join the limit, so that $z_1 + z_2 + z_3 \le #$? What if the room were only #", 7, 5, 4, 3, 11, 1, 2, 3, 1, 10)
says("*Room #.* Put item # in, and $# - # = #$ units are left. Item # fits exactly. So items # and # together are a plan, and it has $z_1 + z_2 + z_3 = #$", 11, 3, 11, 4, 7, 1, 1, 3, 2)
says("Item # gets the coefficient #", 3, 0)
says(r"*Room #.* Now # units are left beside item #. Item # does not fit, but item # does, since $# \le #$. So $z_1 + z_2 + z_3 \le #$ is still wrong. It would need a room of less than $# + # = #$", 10, 6, 3, 1, 2, 5, 6, 1, 5, 4, 9)
assert 7 + 5 > 11 and 7 <= 11 and 7 + 4 <= 11 and 5 + 4 <= 10
says("has the weights #, #, #, # and the room #", 8, 7, 6, 4, 14)
given(r"$\hat z = (1, \frac{6}{7}, 0, 0)$", "computed next")
W = [8, 7, 6, 4]
same(8 + 6 / 7 * 7, 14)
given(r"The lacks are $1 - \hat z = (0, \frac{1}{7}, 1, 1)$", "computed next")
given(r"\min\ & \tfrac{1}{7}u_2 + u_3 + u_4 \\ \text{s.t.}\ & 8u_1 + 7u_2 + 6u_3 + 4u_4 \ge 15", "from the weights")
lack = [0, 1 / 7, 1, 1]
found = min((sum(lack[i] for i in s), s) for r in range(5) for s in combinations(range(4), r) if sum(W[i] for i in s) >= 15)
assert found[1] == (0, 1)
same(round(found[0], 9), round(1 / 7, 9))
says("Item # costs nothing, so take it. Then # more units are needed. Item # gives", 1, 7, 2)
given(r"for $\frac{1}{7}$. Without item 2, items 3 and 4 are needed, for 2. So the best cover is items 1 and 2, and it lacks $\frac{1}{7} < 1$. The cut is $z_1 + z_2 \le 1$, and $\hat z$ has $\frac{13}{7}$", "computed next")
same(round(1 + 6 / 7, 9), round(13 / 7, 9))
assert 8 + 6 < 15 and 8 + 4 < 15 and 8 + 6 + 4 >= 15
