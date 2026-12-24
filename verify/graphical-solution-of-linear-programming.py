import sys
from fractions import Fraction as F
from itertools import combinations
from math import comb

from book import given, same, says

sys.path.append("../code/graphical-solution-of-linear-programming")
from corners import corners, crossing, solve, way_out, with_axes

MACHINES, ASSEMBLY = (2, 1, 100), (1, 2, 80)
APEX = [MACHINES, ASSEMBLY]
status, plan, best = solve((40, 50), APEX)
assert [status, *plan, best] == ["optimal", 40, 20, 2600]


def low(limits):
    """Limits with >= as limits with <=."""
    return [(-a, -b, -e) for a, b, e in limits]


# --- A plan is a point
says(r"& #x_1 + #x_2 \\ \text{subject to } & #x_1 + x_2 \le # && \text{machines} \\ & x_1 + #x_2 \le # && \text{assembly} \\ & x_1, x_2 \ge #", 40, 50, 2, 100, 2, 80, 0)
says("the plan with # valves and # pumps by trying", 40, 20)
says("Which plans use exactly # of them? Those with $#x_1 + x_2 = #$", 100, 2, 100)
says("With $x_2 = #$ we get $x_1 = #$, and with $x_1 = #$ we get $x_2 = #$. Connect $(#, #)$ and $(#, #)$", 0, 50, 0, 100, 50, 0, 0, 100)
says("The other plans use more than # hours or fewer", 100)
says("To get from below # to above # you must pass #", 100, 100, 100)
says(r"the easiest point is $(#, #)$, where nothing is made. It uses # hours, and $# \le #$ is true", 0, 0, 0, 0, 100)
says("Its line goes from $(#, #)$ to $(#, #)$", 80, 0, 0, 40)

# --- Sliding
says("# valves alone and # pumps alone. Both earned # USD. On the picture they are $(#, #)$ and $(#, #)$. Which other plans earn exactly # USD", 50, 40, 2000, 50, 0, 0, 40, 2000)
says("$$ #x_1 + #x_2 = #, $$", 40, 50, 2000)
same(40 * 25 + 50 * 20, 2000)
assert 2 * 25 + 20 < 100 and 25 + 2 * 20 < 80
says("So there are plans that earn # USD and still have hours left in both departments, for example # valves and # pumps", 2000, 25, 20)
says("we know that # USD is not the best. What about # USD? The line $#x_1 + #x_2 = #$ meets the axes at $(#, #)$ and $(#, #)$", 2000, 1000, 40, 50, 1000, 1000 / 40, 0, 0, 1000 / 50)
says("The value changes by $#d_1 + #d_2$", 40, 50)
says("Along $(#, #)$ the change is $# - # = #$", 50, -40, 2000, 2000, 0)
says("Along $(#, #)$ the change is $# + # = #$", 40, 50, 1600, 2500, 40**2 + 50**2)
says("Notice that $(#, #)$ are the two profits", 40, 50)
says("lay a ruler along the line for #", 2000)
given("$(40, 20)$ and $(39.5, 20.3)$ look the same", "an example")
says("#x_1 + x_2 &= # \\\\ x_1 + #x_2 &= #", 2, 100, 2, 80)
says("$x_2 = # - #x_1$. Put this into the second: $x_1 + # - #x_1 = #$, so $#x_1 = #$ and $x_1 = #$. Then $x_2 = #$, and the value is $# + # = #$", 100, 2, 200, 4, 80, 3, 120, *plan[:1], plan[1], 1600, 1000, best)

# --- Corners
lines = with_axes(APEX)
says("The workshop has four lines, two from the hours and two axes. Four lines have # pairs", comb(len(lines), 2))
assert len([p for a, b in combinations(lines, 2) if (p := crossing(a, b))]) == 6
says("| both axes | $(#, #)$ | yes | # | | machines, $x_2 = #$ | $(#, #)$ | yes | # | | machines, $x_1 = #$ | $(#, #)$ | no, # assembly hours | | | assembly, $x_2 = #$ | $(#, #)$ | no, # machine hours | | | assembly, $x_1 = #$ | $(#, #)$ | yes | # | | machines, assembly | $(#, #)$ | yes | # |",
     0, 0, 0, 0, 50, 0, 2000, 0, 0, 100, 2 * 100, 0, 80, 0, 2 * 80, 0, 0, 40, 2000, 40, 20, 2600)
assert corners(APEX) == [(0, 0), (0, 40), (40, 20), (50, 0)]
says("$(#, #)$ would earn # USD", 80, 0, 80 * 40)

# --- The clinic
CLINIC = low([(1, 1, 5), (2, 1, 7)])
says("at least # people on a shift, and at least # points of experience. A nurse from the pool gives # points and costs # USD. A student gives # point and costs # USD", 5, 7, 2, 600, 1, 400)
says(r"& #x_1 + #x_2 \\ \text{subject to } & x_1 + x_2 \ge # \\ & #x_1 + x_2 \ge # \\ & x_1, x_2 \ge #", 6, 4, 5, 2, 7, 0)
given(r"since $0 \ge 5$ is false", "the test of the origin")
assert corners(CLINIC) == [(0, 7), (2, 3), (5, 0)]
says("On the axes, $(#, #)$ gives # points and is allowed, while $(#, #)$ has too few people. $(#, #)$ has # people and is allowed, while $(#, #)$ has only # points. The two lines cross where $x_1 = #$ and $x_2 = #$. So there are three corners, and they cost #, # and #. The cheapest is # nurses and # students for # USD",
     5, 0, 10, 3.5, 0, 0, 7, 7, 0, 5, 5, 2, 3, 30, 28, 24, 2, 3, 2400)
assert solve((-6, -4), CLINIC) == ("optimal", (2, 3), -24)
says(r"#x_1 + #x_2 \ge # \times # + # \times # = #", 6, 4, 2, 5, 2, 7, 24)
says("the best of them is $(#, #)$ with #", 5, 0, 30)
assert solve((6, 4), CLINIC)[0] == "unbounded"

# --- When is a corner best
says("Suppose you stand in the corner $(#, #)$", 40, 20)
says("you lose # pumps for each valve: its slope is $#$", 2, -2)
given(r"The assembly line has the slope $-\tfrac{1}{2}$. The lines of equal profit have the slope $-\tfrac{40}{50} = -\tfrac{4}{5}$", "minus the ratio of the two numbers in each row")
assert F(1, 2) < F(40, 50) == F(4, 5) < 2
says("the last touch would be at $(#, #)$. If it were flatter than both, the last touch would be at $(#, #)$", 50, 0, 0, 40)
assert [solve((101, 50), APEX)[1], solve((24, 50), APEX)[1]] == [(50, 0), (0, 40)]
says("keep # USD for a pump", 50)
given(r"\tfrac{1}{2} \le \frac{c_1}{50} \le 2", "the slopes above")
says(r"\quad # \le c_1 \le #", 50 / 2, 50 * 2)
assert [solve((c, 50), APEX)[2] for c in (25, 100)] == [40 * 25 + 20 * 50, 40 * 100 + 20 * 50]
says("A valve can lose # USD of its profit, or earn # USD more, and Apex should make the same # valves and # pumps", 40 - 25, 100 - 40, 40, 20)
says(r"\begin{bmatrix} # \\ # \end{bmatrix} = # \begin{bmatrix} # \\ # \end{bmatrix} + # \begin{bmatrix} # \\ # \end{bmatrix}", 40, 50, 10, 2, 1, 20, 1, 2)
same([10 * 2 + 20 * 1, 10 * 1 + 20 * 2], [40, 50])
says("here are the # and the # that fell", 10, 20)
given(r"Here $x_1 \ge 0$ and $x_2 \ge 0$ count as limits too, written as $-x_1 \le 0$ and $-x_2 \le 0$", "the axes")
given(r"with $y_1 \ge 0$ and $y_2 \ge 0$. </Theorem>", "the condition of the theorem")
given("Suppose $y_1 < 0$", "the case of the proof")
given("$a_1^T d = -1$ and $a_2^T d = 0$", "the choice of the proof")
given(r"y_1 \times (-1) + y_2 \times 0 = -y_1 > 0", "the choice of the proof")
given("The same works for $y_2 < 0$", "the case of the proof")
says(r"take the corner $(#, #)$. There the machine limit and $x_2 \ge #$ are binding. Write the second as $-x_2 \le #$", 50, 0, 0, 0)
says(r"\begin{bmatrix} # \\ # \end{bmatrix} = y_1 \begin{bmatrix} # \\ # \end{bmatrix} + y_2 \begin{bmatrix} # \\ # \end{bmatrix}, $$ so $y_1 = #$ and $y_2 = # - # = #$. The factor of $x_2 \ge #$", 40, 50, 2, 1, 0, -1, 20, 20, 50, -30, 0)
same([20 * 2, 20 - (-30)], [40, 50])
says("The next corner on this way is $(#, #)$", 40, 20)

# --- What else
says("If a pump earned only # USD, the profit would be $#x_1 + #x_2$", 20, 40, 20)
says("the whole edge from $(#, #)$ to $(#, #)$. Every plan on it earns # USD", 50, 0, 40, 20, solve((40, 20), APEX)[2])
says(r"The limits $x_1 + x_2 \le #$ and $#x_1 + #x_2 \ge #$ describe two sides that face away from each other. The first allows at most # pieces, the second asks for at least #", 4, 2, 2, 12, 4, 12 / 2)
assert solve((3, 2), [(1, 1, 4), (-2, -2, -12)])[0] == "infeasible"
OPEN = [(-1, 1, 2), (1, -2, 2)]
says(r"Maximize $#x_1 + #x_2$ subject to $x_2 - x_1 \le #$ and $x_1 - #x_2 \le #$. Go from the origin in the direction $(#, #)$. After $t$ steps, the left sides are $#$ and $-t$, so both limits hold for every $t$, and the value is $#t$", 2, 3, 2, 2, 2, 1, 1, 0, 5)
assert solve((2, 3), OPEN)[0] == "unbounded"
says(r"The limit $x_1 + x_2 \le #$ lies", 65)
says(r"What about $x_1 + x_2 \le #$? Its line passes exactly through $(#, #)$", 40 + 20, 40, 20)
assert corners([*APEX, (1, 1, 60)]) == corners(APEX)

# --- The feed mill
says("a mill mixed # kg of feed", 100)
says(r"\quad #x_1 + #x_2 + #x_3 \\ & \text{subject to} \\ & \quad x_1 + x_2 + x_3 = # \\ & \quad #x_1 + #x_2 + #x_3 \ge # \\ & \quad #x_1 + #x_2 + #x_3 \le # \\ & \quad x_1, x_2, x_3 \ge #",
     0.24, 0.50, 0.16, 100, 0.08, 0.48, 0.16, 18, 0.02, 0.07, 0.10, 5, 0)
says("The batch weighs # kg, so $x_1 = # - x_2 - x_3$. Put this in everywhere. The cost becomes $# + #x_2 - #x_3$", 100, 100, 24, 0.50 - 0.24, 0.24 - 0.16)
says("start with # kg of corn for # USD, and each kilogram of soybean meal that replaces corn costs # cents more, while each kilogram of bran saves # cents", 100, 24, 26, 8)
says(r"#x_2 + #x_3 &\ge # && \text{protein} \\ #x_2 + #x_3 &\le # && \text{fiber} \\ x_2 + x_3 &\le # && \text{corn} \ge #", 0.48 - 0.08, 0.16 - 0.08, 18 - 8, 0.07 - 0.02, 0.10 - 0.02, 5 - 2, 100, 0)
FEED = [(-40, -8, -1000), (5, 8, 300), (1, 1, 100)]
says("The protein line meets the $x_2$ axis at # and the $x_3$ axis at #. The fiber line meets them at # and #", 1000 / 40, 1000 / 8, 300 / 5, 300 / 8)
assert corners(FEED) == [(20, 25), (25, 0), (60, 0)]
says("On the axis they are $(#, #)$ and $(#, #)$", 25, 0, 60, 0)
says("$#x_2 = #$, so $x_2 = #$, and then $#x_3 = #$ gives $x_3 = #$", 0.35, 7, 20, 0.08, 2, 25)
says("$# + # = #$, $# + # = #$, and $# + # - # = #$ USD. The best is the third, with # kg of corn", 24, 6.50, 30.50, 24, 15.60, 39.60, 24, 5.20, 2.00, 27.20, 100 - 20 - 25)
says("the constant # is missing from the value, so the last touch is at #", 24, -solve((-26, 8), FEED)[2] / F(100))

# --- What survives
says("each between # and #. The region is a cube in # dimensions, described by only # limits, and it has $#^{#} = #$ corners. With # decisions it is $#^{#}$, more than $#^{#}$", 0, 1, 10, 2 * 10, 2, 10, 2**10, 100, 2, 100, 10, 30)
says("Take # decisions", 10)
assert 10**30 < 2**100
years = 2**100 / 1e9 / (365.25 * 24 * 3600)
assert 40e12 < years < 41e12
given("more than 40 trillion years", "2 to the power of 100, divided by a billion a second, in the lines above")
given("$n + 2$", "the count proved in the exercise")
near = [(100, 100, 1000), (101, 100, 1003)]
assert crossing(*near) == (3, 7)
assert crossing(near[0], (101, 100, 1004)) == (4, 6)
says(r"x_1 + x_2 &\le # \\ #x_1 + x_2 &\le #", 10, 1.01, 10.03)
says("$#x_1 = #$, so $x_1 = #$ and $x_2 = #$", 0.01, 0.03, 3, 7)
says("finds # instead of #", 10.04, 10.03)
assert 0.00095 < 0.01 / 10.03 < 0.00105
says("The lines cross at $#x_1 = #$, so at $(#, #)$", 0.01, 0.04, 4, 6)
says("both corners are worth # pieces", 10)

# --- Code, practice, whiteboard
given("so $(100/3, 70/3)$ stays what it is", "an example")
assert crossing((2, 1, 90), ASSEMBLY) == (F(100, 3), F(70, 3))
says("makes # small random problems", 500)
says(r"$x_1 - x_2 \le #$ keeps the upper one", 2)
says("With # USD for a valve, the best corner of the workshop is $(#, #)$", 120, *solve((120, 50), APEX)[1])
says("A cube with # dimensions has only # limits and more than $#^{#}$ corners", 100, 200, 10, 30)

# --- Exercises
THREE = [(1, 1, 4), (1, 3, 6), (1, 0, 3)]
says(r"Maximize $#x_1 + #x_2$ subject to $x_1 + x_2 \le #$, $x_1 + #x_2 \le #$, $x_1 \le #$ and $x_1, x_2 \ge #$", 3, 2, 4, 3, 6, 3, 0)
assert corners(THREE) == [(0, 0), (0, 2), (3, 0), (3, 1)]
says("The lines $x_1 = #$ and $x_1 + #x_2 = #$ cross at $(#, #)$. The line $x_1 + x_2 = #$ passes through the same point. The corners are $(#, #)$, $(#, #)$, $(#, #)$ and $(#, #)$, and they are worth #, #, # and #. So the best plan is $(#, #)$",
     3, 3, 6, 3, 1, 4, 0, 0, 3, 0, 3, 1, 0, 2, 0, 9, 11, 4, *solve((3, 2), THREE)[1])
assert solve((3, 2), THREE[:2]) == ("optimal", (4, 0), 12)
assert solve((3, 2), THREE[1:]) == ("optimal", (3, 1), 11)
says(r"But without $x_1 \le #$ the plan $(#, #)$ is allowed and worth #. Without $x_1 + #x_2 \le #$ the plan $(#, #)$ is allowed. Only $x_1 + x_2 \le #$ is redundant", 3, 4, 0, 12, 3, 6, 0, 4, 4)
says(r"two thirds of $x_1 \le #$ plus one third of $x_1 + #x_2 \le #$", 3, 3, 6)
given(r"\tfrac{2}{3}x_1 + \tfrac{1}{3}x_1 + x_2 \le 2 + 2", "two thirds of 3 and one third of 6")
says(r"which is $x_1 + x_2 \le #$", 4)

SMALL = [(1, 1, 6), (2, 1, 9)]
assert solve((5, 4), SMALL) == ("optimal", (3, 3), 27)
says(r"maximized $#x_1 + #x_2$ subject to $x_1 + x_2 \le #$ and $#x_1 + x_2 \le #$, and the best plan was $(#, #)$ with #. Keep the # and let the # change to $c_1$. For which $c_1$ is $(#, #)$", 5, 4, 6, 2, 9, 3, 3, 27, 4, 5, 3, 3)
says("have the slopes $#$ and $#$", -1, -2)
given("the lines of equal value have $-c_1/4$", "the profit of the second product")
says(r"while $# \le c_1/# \le #$, that is $# \le c_1 \le #$", 1, 4, 2, 4, 8)
says("$y_1 + #y_2 = c_1$ and $y_1 + y_2 = #$, so $y_2 = c_1 - #$ and $y_1 = # - c_1$. Both are at least zero exactly for $# \\le c_1 \\le #$", 2, 4, 4, 8, 4, 8)
assert [solve((9, 4), SMALL)[1], solve((3, 4), SMALL)[1]] == [(F(9, 2), 0), (0, 6)]
says("Above #, $y_1$ is negative. Leave the first limit along the edge of the second, and you reach $(#, #)$. Below #, $y_2$ is negative, and the way along the first limit leads to $(#, #)$. At $c_1 = #$ and at $c_1 = #$", 8, 4.5, 0, 4, 0, 6, 4, 8)

says(r"the open region $x_2 - x_1 \le #$, $x_1 - #x_2 \le #$, $x_1, x_2 \ge #$ from the text. For which profits $c_1x_1 + c_2x_2$ does a best plan exist? Test your rule with $x_1 - #x_2$ and with", 2, 2, 2, 0, 2)
says(r"$d_2 \le d_1$, $d_1 \le #d_2$, and both numbers at least zero. So $d$ lies between $(#, #)$ and $(#, #)$", 2, 1, 1, 2, 1)
says(r"c_1 + c_2 \le # \quad \text{and} \quad #c_1 + c_2 \le #", 0, 2, 0)
assert corners(OPEN) == [(0, 0), (0, 2), (2, 0)]
says("The corners are $(#, #)$, $(#, #)$ and $(#, #)$", 0, 0, 2, 0, 0, 2)
for a in range(-6, 7):
    for b in range(-6, 7):
        assert (way_out((a, b), OPEN) is None) == (a + b <= 0 and 2 * a + b <= 0)
assert solve((1, -2), OPEN) == ("optimal", (2, 0), 2)
says("*For $x_1 - #x_2$* we get $# - # = #$ and $# - # = #$. A best plan exists. The value at the corners is #, # and $#$, so $(#, #)$ is best with #. That agrees with the second limit, which says that $x_1 - #x_2$ is at most #. The whole open edge from $(#, #)$ in the direction $(#, #)$",
     2, 1, 2, -1, 2, 2, 0, 0, 2, -4, 2, 0, 2, 2, 2, 2, 0, 2, 1)
assert solve((1, -1), OPEN)[0] == "unbounded"
says("we get $#$ and $# - # = #$, so the value grows for ever along $(#, #)$. The table of corners would have said #", 0, 2, 1, 1, 2, 1, 2)

says("Find five limits that reach the number #", 5 + 2)
square = [(2, 0, 8), (0, 2, 8), (2, 2, 14), (4, 2, 21)]
six, seven = corners([*square, (2, 4, 21)]), corners([*square, (10, 20, 108)])
assert [len(corners(square[:2])), len(six), len(seven)] == [4, 6, 7]
says(r"Start with a square, $x_1 \le #$ and $x_2 \le #$, which has # corners", 4, 4, 4)
says(r"$x_1 + x_2 \le #$ replaces $(#, #)$ by $(#, #)$ and $(#, #)$. Then $#x_1 + x_2 \le #$ replaces $(#, #)$ by $(#, #)$ and $(#, #)$. And $x_1 + #x_2 \le #$ replaces $(#, #)$ by $(#, #)$ and $(#, #)$, which is already there. That gives only #",
     7, 4, 4, 4, 3, 3, 4, 2, 10.5, 4, 3, 4, 2.5, 3.5, 3.5, 2, 10.5, 3, 4, 2.5, 4, 3.5, 3.5, 6)
says(r"With $x_1 + #x_2 \le #$ the new points are $(#, #)$ and $(#, #)$, and there are #", 2, 10.8, 2.8, 4, 3.2, 3.8, 7)
for point in [(4, 3), (3, 4)]:
    assert point in corners(square[:3])
for point in [(4, F(5, 2)), (F(7, 2), F(7, 2)), (F(5, 2), 4)]:
    assert point in six
for point in [(F(14, 5), 4), (F(16, 5), F(19, 5))]:
    assert point in seven
says("a cube has # sides and # corners", 6, 8)

says(r"add $x_1 + x_2 \le #$, so that three limits are binding at $(#, #)$", 60, 40, 20)
says(r"#y_1 + y_2 + y_3 &= # \\ y_1 + #y_2 + y_3 &= #", 2, 40, 2, 50)
says("$y_2 = y_1 + #$, and then $y_3 = # - #y_1$. Every $y_1$ from # to # gives", 10, 30, 3, 0, 10)
for y in range(11):
    same([2 * y + (y + 10) + (30 - 3 * y), y + 2 * (y + 10) + (30 - 3 * y)], [40, 50])
says(r"At one end are $(#, #, #)$, which we know, and at the other $(#, #, #)$. Both prove the same bound: $# \times # + # \times # + # \times # = #$", 10, 20, 0, 0, 10, 30, 0, 100, 10, 80, 30, 60, 2600)
says("so $y_2 = #$. Then $y_1 = #$ and $y_3 = #$", 0, -10, 60)
same([2 * -10 + 60, -10 + 60], [40, 50])
