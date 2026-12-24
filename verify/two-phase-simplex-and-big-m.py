import sys
from fractions import Fraction as F
from itertools import combinations

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

sys.path.append("../code/two-phase-simplex-and-big-m")
from two_phase import two_phase


def dot(u, v):
    return sum(F(p) * F(q) for p, q in zip(u, v, strict=True))


def solve(rows, right):
    """The solution of a square system, exactly, or None."""
    T = [[F(v) for v in row] + [F(r)] for row, r in zip(rows, right)]
    for j in range(len(T)):
        found = next((i for i in range(j, len(T)) if T[i][j] != 0), None)
        if found is None:
            return None
        T[j], T[found] = T[found], T[j]
        T[j] = [v / T[j][j] for v in T[j]]
        for i in range(len(T)):
            if i != j:
                T[i] = [v - T[i][j] * p for v, p in zip(T[i], T[j])]
    return [row[-1] for row in T]


def tableau(c, A, b, basis):
    """The objective row (signs as on the page), the rows, and the values, worked out from the basis and not by pivots."""
    columns = list(zip(*A))
    B = [[columns[j][i] for j in basis] for i in range(len(A))]
    solved = [solve(B, column) for column in columns]
    values = solve(B, b)
    top = [dot([c[j] for j in basis], column) - cost for column, cost in zip(solved, c)]
    return top, dot([c[j] for j in basis], values), [list(row) for row in zip(*solved)], values


# --- The clinic
says("A clinic needs at least # nurses for the night shift. Its own nurses cost # USD per shift, and # of them are free tonight. An agency sends nurses for # USD", 6, 200, 4, 300)
clinic = linprog([200, 300], A_ub=[[-1, -1], [1, 0]], b_ub=[-6, 4], method="highs")
same(clinic.x, [4, 2])
says("Call the # nurses of the clinic, because they are cheaper, and ask the agency for # more. That costs # USD", clinic.x, clinic.fun)
says(r"& #x_1 + #x_2 \\ \text{subject to } & x_1 + x_2 \ge # \\ & x_1 \le # \\ & x_1, x_2 \ge #", 200, 300, 6, 4, 0)
says("beyond the # needed", 6)
says(r"x_1 + x_2 - e_1 &= # \\ x_1 + s_2 &= #", 6, 4)
A, b = [[1, 1, -1, 0], [1, 0, 0, 1]], [6, 4]
found = [(basis, solve([[row[j] for j in basis] for row in A], b)) for basis in combinations(range(4), 2)]
feasible = [basis for basis, x in found if x and min(x) >= 0]
says("and there are # choices", len(found))
says("then $x_1 = #$ and $s_2 = #$, which is not feasible", dict(found)[(0, 3)])
says("calling nobody: $e_1 = #$. If you go through all #, only # are feasible", dict(found)[(2, 3)][0], len(found), len(feasible))
given("with 50 limits", "a size to think of")

says("say: # nurses are missing", 6)
says(r"x_1 + x_2 - e_1 + a_1 = #, \qquad a_1 \ge #.", 6, 0)
says("let $a_1 = #$. The basic variables are $a_1$ and $s_2$, with the values # and #", 6, 6, 4)
says("Forget the # USD and the # USD", 200, 300)
says("W = a_1 = # - x_1 - x_2 + e_1.", 6)
says("makes $W$ smaller by #,", 1)
says("It can grow to #, because then nobody of the clinic is left, and $s_2$ is zero. With $x_1 = # - s_2$ we get $$ W = # - x_2 + s_2 + e_1.", 4, 4, 6 - 4)
says("It grows to #, and $a_1$ reaches zero. We are at $x_1 = #$ and $x_2 = #$", 2, 4, 2)
says("are $x_1 = # - s_2$ and $x_2 = # + s_2 + e_1$", 4, 2)
top, value, rows, values = tableau([200, 300, 0, 0], A, b, (0, 1))
same(rows, [[1, 0, 0, 1], [0, 1, -1, -1]])
says(r"Z &= #x_1 + #x_2 \\ &= # + #s_2 + #e_1.", 200, 300, value, -top[3], -top[2])
says("would cost # USD more, and calling a seventh nurse # USD more", -top[3], -top[2])

# --- Which rows
given(r"| Row, with $b_i \ge 0$ |", "the sign of the right-hand side")
says("multiply the row by # first", -1)
says("with the factor #, so that its value", 1)
says("It has the factor #, so", -1)
given(r"$x_B = b \ge 0$", "the sign of the start")

# --- The theorems
for words in [r"subject to $Ax = b$ and $x \ge 0$, where $b \ge 0$", r"& x \ge 0, \quad a \ge 0. \end{aligned} $$ <Theorem label=\"phase-one\"".replace('\\"', '"'), "exactly when $W^* = 0$. </Theorem>", "The point $x = 0$, $a = b$ is feasible", "If $W^* = 0$, the sum", "together with $a = 0$ is feasible in phase one and has $W = 0$",
              "ends with $W^* > 0$, and let", r"that no $x \ge 0$ can satisfy: every coefficient on the left is at most 0, and the right side is $W^* > 0$", r"the cost 0. At its end", r"$0 - y^T A_j \ge 0$, so $y^T A_j \le 0$", r"If some $x \ge 0$ satisfied", "y^T A x = W^* > 0$. But the left side is a sum of products of a number that is at most 0 and a number that is at least 0",
              "ends with $W^* = 0$ and an artificial", "has the factor 1 there", "gives $0 = 0$. Hence"]:
    given(words, "zeros and ones of the theorem")

# --- Four beds
c4, A4, b4 = [200, 300, 0, 0], [[1, 1, -1, 0], [1, 1, 0, 1]], [6, 4]
beds = two_phase(c4, A4, b4)
same(beds["status"] == "infeasible", True)
y = beds["proof"]
says(r"has only # beds, and a new rule says that everyone on the night shift must have one. So $x_1 + x_2 \le #$, while # nurses are needed", 4, 4, 6)
says(r"x_1 + x_2 - e_1 + a_1 &= # \\ x_1 + x_2 + s_2 &= #", b4)
says("run out: $x_1 = #$ and $a_1 = #$", 4, 2)
says("a_1 = # + e_1 + s_2. $$ Neither $e_1$ nor $s_2$ can be negative, so at least # nurses", 6 - 4, beds["missing"])
says("and stops with $W^* = #$. The prices are $y = (#, #)$", beds["missing"], y)
same([dot(y, column) for column in zip(*A4)], [0, 0, -1, -1])
says("The result is $-e_1 - s_2 = #$: something that is at most zero equals #", dot(y, b4), dot(y, b4))
says("*the night shift needs # nurses, the beds allow #, and that leaves # nurses short", 6, 4, 2)

# --- The tankers
costs, flows, tons = [4, 6, 5, 3], [[1, 1, 0, 0], [0, 0, 1, 1], [1, 0, 1, 0], [0, 1, 0, 1]], [100, 80, 90, 90]
says("Two tanks hold # and # tons. Two tankers take # tons each. A ton from tank # costs # USD to load into the first tanker and # USD into the second. From tank # it costs # USD and # USD", 100, 80, 90, 1, 4, 6, 2, 5, 3)
says(r"x_{11} + x_{12} &= # \\ x_{21} + x_{22} &= # \\ x_{11} + x_{21} &= # \\ x_{12} + x_{22} &= #", tons)
says("$W = # + # + # + # = #$", tons, sum(tons))
tanks = two_phase(costs, flows, tons)
same(tanks["dropped"], [4])
says("The point is $x_{11} = #$, $x_{12} = #$, $x_{21} = #$", tanks["first"][:3])
same(tanks["first"][3], 0)
same(np.array(flows)[3], np.array(flows)[0] + np.array(flows)[1] - np.array(flows)[2])
says("-a_1 - a_2 + a_3 + a_4 = #.", 0)
full = [row + [int(i == k) for k in range(4)] for i, row in enumerate(flows)]
top, value, rows, values = tableau([0] * 4 + [1] * 4, full, tons, (0, 1, 2, 7))
same(rows[3], [0, 0, 0, 0, -1, -1, 1, 1])
same(values, [10, 90, 80, 0])
says("ends with #, #, # and # tons for # USD", tanks["x"], tanks["value"])
same(linprog(costs, A_eq=flows, b_eq=tons, method="highs").fun, 660)
says("if the second tanker took # tons, the same row would have the right-hand side #. Phase one would stop with $W^* = #$", 95, 95 - (100 + 80 - 90), two_phase(costs, flows, [100, 80, 90, 95])["missing"])

# --- The dough
says("A bakery has # kg of dough left, which must be used up today. A large loaf takes # kg and # minutes of work, a small loaf # kg and # minutes. At least # loaves", 6, 2, 5, 1, 2, 4)
says(r"x_1 + x_2 - e_1 + a_1 &= # \\ #x_1 + x_2 + a_2 &= #", 4, 2, 6)
says(r"W &= (# - x_1 - x_2 + e_1) \\ &\quad + (# - #x_1 - x_2) \\ &= # - #x_1 - #x_2 + e_1.", 4, 6, 2, 10, 3, 2, 5, 8, 2, 13, 3, 2)  # the dough, and the second exercise
says("$W + #x_1 + #x_2 - e_1 = #$", 3, 2, 10)
A5, b5 = [[1, 1, -1, 1, 0], [2, 1, 0, 0, 1]], [4, 6]
names = ["x_1", "x_2", "e_1", "a_1", "a_2"]


def compare(c, basis, letter, columns, entering=None):
    """Every entry of one tableau on the page. The table is checked in one piece, because its rows look like those of others."""
    top, value, rows, values = tableau(c, A5, b5, basis)
    blank = " | ".join("#" for _ in columns)
    words = [f"| ${letter}$ | {blank} | # |" + (" |" if entering is not None else "")]
    numbers = [*(top[j] for j in columns), value]
    for i, j in enumerate(basis):
        words.append(f"| ${names[j]}$ | {blank} | # |")
        numbers += [*(rows[i][k] for k in columns), values[i]]
        if entering is not None:
            fits = rows[i][entering] > 0
            words[-1] += " # |" if fits else " – |"
            numbers += [values[i] / rows[i][entering]] if fits else []
    says(" ".join(words), numbers)


phase_one = [0, 0, 0, 1, 1]
compare(phase_one, (3, 4), "W", range(5), 0)
compare(phase_one, (3, 0), "W", range(5), 1)
compare(phase_one, (1, 0), "W", range(5))
says("Divide its row by #", 2)
says("The first corner is # large and # small loaves", 2, 2)
says("The rows say $x_2 = # + #e_1$ and $x_1 = # - e_1$", 2, 2, 2)
says(r"Z &= #(# - e_1) + #(# + #e_1) \\ &= # - e_1.", 5, 2, 2, 2, 2, 5 * 2 + 2 * 2)
says("The plan takes # minutes, and a loaf more than ordered would save # minute", 14, 1)
compare([5, 2, 0, 0, 0], (1, 0), "Z", range(3), 2)
compare([5, 2, 0, 0, 0], (1, 2), "Z", range(3))
says("the plan is optimal: # small loaves and no large ones, in # minutes. Check: they use # kg, and # loaves are at least #", 6, 12, 6, 6, 4)
dough = linprog([5, 2], A_ub=[[-1, -1]], b_ub=[-4], A_eq=[[2, 1]], b_eq=[6], method="highs")
same(dough.x, [0, 6])
same(dough.fun, 12)
says("Phase one ended at # and #, which", 2, 2)
says("add up to $-e_1 - s_2 = #$", 2)


# --- The price of a gap
def clinic_with(M):
    return linprog([200, 300, M], A_ub=[[-1, -1, -1], [1, 0, 0]], b_ub=[-6, 4], method="highs")


given(r"& x \ge 0, \quad a \ge 0. \end{aligned} $$ If $M$ is large enough", "the signs of the variables")
same(clinic_with(100).x, [0, 0, 6])
says("With $M = #$ an empty place costs less than any nurse. The cheapest \"plan\" is to call nobody and pay # USD", 100, clinic_with(100).fun)
same(clinic_with(250).x, [4, 0, 2])
says("With $M = #$ an own nurse is cheaper than an empty place, and an agency nurse is not. The # own nurses come, # places stay empty, and the total is # + # = # USD", 250, 4, 2, 4 * 200, 2 * 250, clinic_with(250).fun)
same(clinic_with(350).x, [4, 2, 0])
says("With $M = #$ both kinds of nurses are cheaper than a gap. All places are filled, for # USD", 350, clinic_with(350).fun)
says("So the threshold is # USD", 300)
same(clinic_with(299).x, [4, 0, 2])
same(clinic_with(301).x, [4, 2, 0])
for words in ["the penalized problem has $a = 0$, and is", r"Take any $x \ge 0$ and $a \ge 0$ with", "The original best plan, with $a = 0$, reaches", "only plans with $a = 0$ can be best"]:
    given(words, "zeros of the theorem")
says("For the clinic it is # USD per nurse", 300)

says("For the dough, with $M = #$, the same three steps", 100)
M = 100
for basis, note in [((3, 4), "$x_1$ enters, $a_2$ leaves"), ((3, 0), "$x_2$ enters, $a_1$ leaves"), ((1, 0), "$e_1$ enters, $x_1$ leaves"), ((1, 2), "optimal")]:
    top, value, _, _ = tableau([5, 2, 0, M, M], A5, b5, basis)
    says(f"| ${names[basis[0]]}, {names[basis[1]]}$ | #, #, # | # | {note} |", top[:3], value)
says(r"The first entry is $# = # \times # - #$. That is # times the entry # of phase one, minus the cost # of phase two", 295, 3, 100, 5, 100, 3, 5)

# --- Rounding
says("the reason is the number #", 295)
says("$#M$ and $#$. A computer", 3, -5)
given("about 16 decimal digits", "a double has 53 binary digits")
assert 15 < np.finfo(float).nmant * np.log10(2) < 16.5
says("If $M$ is $#$, then $#M - #$ needs # digits", 1e17, 3, 5, len(str(3 * 10**17 - 5)))
same(3e17 - 5, 3e17)
says("and the # with them", 5)
import big_m_danger as danger

cases = {M: danger.big_m([5.0, 2.0, 0.0], *danger.dough, M, 2) for M in (1, 3, 100, 1e6, 1e12, 1e16, 1e17)}
same(cases[1][0][3:], [4, 6])
says("With $M = #$ the penalty is too small", 1)
for M in (3, 100, 1e6, 1e12):
    same(cases[M][0][:2], [0, 6])
    same(cases[M][1], 12)
says("From # up to $#$ all is well", 3, 1e12)
same(cases[1e16][0][:2], [0, 6])
says("With $#$ the plan is right, but the tableau says that it takes # minutes instead of #", 1e16, cases[1e16][1], cases[1e16][2])
says("With $#$ the method stops at # and # loaves, for # minutes", 1e17, cases[1e17][0][:2], cases[1e17][2])
plan, bill, really = danger.big_m([200.0, 300.0, 0.0, 0.0], *danger.clinic, 1e17, 1)
same(plan[:2], [4, 2])
same(really, 1400)
says("but the bill of # USD does not match the plan", bill)
given("such as $10^{-7}$", "HiGHS's tolerance, in the source")
says("With $M = #$ this tiny gap is worth # USD", 1e12, 1e12 * 1e-7)

# --- Other starts
says("the second row gives $x_2 = #$ and the first gives $e_1 = #$", solve([[1, -1], [1, 0]], [4, 6]))
given("limits like 0.0000001 in one row and 1,000,000 in another", "an example of sizes")
says("when # nurses are needed and # beds are there", 6, 4)

# --- The product
says("Say # USD.", 2000)
needed, own, agency = [6, 6, 7, 6, 8, 9, 7], [4, 5, 5, 4, 4, 3, 3], [3] * 7
gaps = [max(0, n - o - a) for n, o, a in zip(needed, own, agency)]
says("with # places still to find", sum(gaps))
says("an agency nurse costs # USD, so # USD is plenty", 300, 2000)
nurses = sum(200 * min(o, n) + 300 * min(a, max(0, n - o)) for n, o, a in zip(needed, own, agency))
same(nurses, 10400)
says("\"# places still to find on Saturday\"", gaps[5])
says("A total cost of # USD, half of it penalties", nurses + 2000 * sum(gaps))
assert 0.45 < 2000 * sum(gaps) / (nurses + 2000 * sum(gaps)) < 0.55

# --- Exercises
says(r"has the limits $x_1 + x_2 \le #$, $#x_1 - x_2 = #$ and $-x_1 - #x_2 \le #$, with $x_1, x_2 \ge #$", 10, 2, 5, 3, -8, 0)
says("Suppose phase one ends with a total of #", 2.5)
says(r"Multiplied by # it is $x_1 + #x_2 \ge #$", -1, 3, 8)
says(r"x_1 + x_2 + s_1 &= # \\ #x_1 - x_2 + a_2 &= # \\ x_1 + #x_2 - e_3 + a_3 &= #", 10, 2, 5, 3, 8)
says("with the values #, # and #, and $W = #$", 10, 5, 8, 5 + 8)
says("If the total stopped at #, there would be no plan", 2.5)
says("leave at least # units missing", 2.5)
says(r"The point $x_1 = #$, $x_2 = #$ satisfies them: $# \le #$, $# - # = #$ and $# + # = # \ge #$", 4, 3, 7, 10, 8, 3, 5, 4, 9, 13, 8)

says(r"Find a first corner for $x_1 + x_2 \ge #$, $#x_1 + x_2 = #$ and $x_1, x_2 \ge #$", 5, 2, 8, 0)
says("The rows are $x_1 + x_2 - e_1 + a_1 = #$ and $#x_1 + x_2 + a_2 = #$", 5, 2, 8)
given("The ratios are $5/1 = 5$ and $8/2 = 4$, so $a_2$ leaves at $x_1 = 4$", "5 divided by 1 and 8 divided by 2")
says(r"With $x_1 = # - #x_2$, leaving out $a_2$, the total is $W = # - #x_2 + e_1$", 4, F(1, 2), 5 - 4, F(1, 2))
given(r"The first row is now $\tfrac{1}{2}x_2 - e_1 + a_1 = 1$, with the ratio 2. The second is $x_1 + \tfrac{1}{2}x_2 = 4$, with the ratio 8. So $a_1$ leaves at $x_2 = 2$, and $x_1 = 3$", "checked by the next line")
hand = tableau([0, 0, 0, 1, 1], A5, [5, 8], (3, 0))
same([hand[1], hand[2][0][1], hand[3][0], hand[3][0] / hand[2][0][1], hand[3][1] / hand[2][1][1]], [1, F(1, 2), 1, 2, 8])
corner = two_phase([0, 0, 0], [[1, 1, -1], [2, 1, 0]], [5, 8])["first"]
says("The first corner is $(#, #)$: $# + # = #$ and $# + # = #$", corner[:2], 3, 2, 5, 6, 2, 8)

says(r"minimize $#x_1 + #x_2$ subject to $x_1 + x_2 = #$ and $x_1, x_2 \ge #$", 4, 7, 10, 0)
says("With $x_1 + x_2 + a_1 = #$ the objective", 10)
says(r"Z &= #x_1 + #x_2 + M(# - x_1 - x_2) \\ &= #M + (# - M)x_1 + (# - M)x_2.", 4, 7, 10, 10, 4, 7)
says("If $M < #$, both factors are positive. The method stops at once with everything missing. If $M > #$,", 4, 4)
says("The ratio is #, and $a_1$ leaves. With $x_1 = # - x_2 - a_1$ the objective becomes $# + #x_2 + (M - #)a_1$. Both factors are positive, so $x_1 = #$ is optimal, with the value #", 10, 10, 40, 3, 4, 10, 40)
says("So every $M > #$ works", 4)
says("the price of the row is $y = #$", 4)
says("The cost # does not matter", 7)
same(linprog([4, 7, 3.9], A_eq=[[1, 1, 1]], b_eq=[10], method="highs").x, [0, 0, 10])
same(linprog([4, 7, 4.1], A_eq=[[1, 1, 1]], b_eq=[10], method="highs").x, [10, 0, 0])

says(r"Run phase one for $x_1 \ge #$ and $x_1 \le #$", 5, 3)
last = two_phase([0, 0, 0], [[1, -1, 0], [1, 0, 1]], [5, 3])
says("The rows are $x_1 - e_1 + a_1 = #$ and $x_1 + s_2 = #$. The variable $x_1$ enters, the ratios are # and #, and $s_2$ leaves. Now $x_1 = # - s_2$, and the first row gives $a_1 = # + e_1 + s_2$. Nothing can lower this, so $W^* = #$", 5, 3, 5, 3, 3, 2, last["missing"])
says("The prices are $y = (#, #)$: the first row minus the second. The sum is $-e_1 - s_2 = #$", last["proof"], 2)
says(r"we have $-x_1 \le #$ and $x_1 \le #$. Their sum is $# \le #$", -5, 3, 0, 3 - 5)
says("The number # is the same in both", 2)

says("Run phase one for $x_1 + x_2 = #$ and $x_1 - x_2 = #$", 2, 2)
says("we have $W = # - #x_1$. The variable $x_1$ enters, and both ratios are #", 4, 2, 2)
says("The rows become $x_1 + x_2 + a_1 = #$ and $#x_2 - a_1 + a_2 = #$, with $W = # + #x_2 + #a_1$", 2, -2, 0, 0, 2, 2)
square = [[1, 1, 1, 0], [1, -1, 0, 1]]
top, value, rows, values = tableau([0, 0, 1, 1], square, [2, 2], (0, 3))
same(rows, [[1, 1, 1, 0], [0, -2, -1, 1]])
same(values, [2, 0])
same(top, [0, -2, -2, 0])
says("with the factor #, which is not zero", -2)
says("because the right-hand side is zero: $x_1 = #$ and $x_2 = #$. The first corner is $(#, #)$", 2, 0, 2, 0)
says("only $x_1 + x_2 = #$ would be left. Minimizing $-x_2$ would then give $x_2 = #$ and $x_1 = #$. But $# - #$ is $#$ and not #", 2, 2, 0, 0, 2, -2, 2)
says("what happens when the #, the # or the # USD change", 6, 4, 200)
