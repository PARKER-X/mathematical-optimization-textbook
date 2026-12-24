import math
import sys
from fractions import Fraction as F

import numpy as np

from book import given, same, says

sys.path.append("../code/vectors-matrices-and-linear-algebra")
from by_hand import dot, reduce, solve, times

S = np.array([[2, 1], [1, 2]])
order = np.array([10, 8])
x = np.linalg.solve(S, order).round(9)


def rank(rows): return len(reduce(rows)[1])


# --- The shop
says("exactly # kg of nitrogen and # kg of potash", *order)
says("| nitrogen, kg | # | # | # | | potash, kg | # | # | # |", 2, 1, 10, 1, 2, 8)
says(r"#x_1 + x_2 &= # \\ x_1 + #x_2 &= #", 2, 10, 2, 8)
says("is $#x_1 = #$. So $x_1 = #$, and then $x_2 = #$", 3, 2 * 10 - 8, *x)
given("What if there are 50 nutrients and 300 kinds of bags?", "an example of a size")
says("Bag A is the vector (#, #), and bag B is (#, #)", 2, 1, 1, 2)
says(r"a = \begin{bmatrix} # \\ # \end{bmatrix}, \quad b = \begin{bmatrix} # \\ # \end{bmatrix}", 2, 1, 1, 2)
says("# steps to the right and # step up", 2, 1)
says("Multiplying by # means", 3)
says(r"#\begin{bmatrix} # \\ # \end{bmatrix} + #\begin{bmatrix} # \\ # \end{bmatrix} = \begin{bmatrix} # \\ # \end{bmatrix}", 4, 2, 1, 2, 1, 2, *(4 * S[:, 0] + 2 * S[:, 1]))
says(r"Bag A costs # USD and bag B # USD. What do # and # bags cost? $# \times # + # \times # = #$ USD", 7, 5, 4, 2, 7, 4, 5, 2, dot([7, 5], [4, 2]))
rng = np.random.default_rng(1)
for a, b in rng.normal(size=(50, 2, 3)):
    assert math.isclose((a + b) @ (a + b), a @ a + b @ b + 2 * a @ b)
    assert (a @ b > 0) == ((a + b) @ (a + b) > a @ a + b @ b)
says("a^Ta + b^Tb + #a^Tb", 2)
says(r"\begin{bmatrix} # & # \\ # & # \end{bmatrix} \begin{bmatrix} x_1 \\ x_2 \end{bmatrix} = \begin{bmatrix} # \\ # \end{bmatrix}", *S.flat, *order)
says("since $#x_1 + x_2$ is the first entry", 2)

says("A customer wants # kg of nitrogen and # kg of potash", 10, 2)
y = np.linalg.solve(S, [10, 2]).round(9)
says("gives $#x_1 = #$, so $x_1 = #$. Then $x_2 = # - # = #$", 3, 18, y[0], 10, 12, y[1])
says("Six bags of A hold # kg of nitrogen and # kg of potash. To come back to # and #", *(6 * S[:, 0]), 10, 2)
same(2 / 1, 1 / (1 / 2))
same(10 / 2, 5)
says("reports $(#, #)$ without any complaint. The check $x \\ge #$", *y, 0)

# --- Independence, null space, rank
says("+ x_na_n = #$ only if all", 0)
says("bag C holds # kg of nitrogen and # of potash", *(S[:, 0] + S[:, 1]))
says("flows in through pipes # and # flows out through pipe #, so $x_1 + x_2 - x_3 = #$. Now $x = (#, #, #)$ is a possible flow. Which changes keep it possible? For example, $d = (#, #, #)$", 1, 2, 3, 0, 10, 10, 20, 1, 1, 2)
pipes = [1, 1, -1]
same([dot(pipes, [10, 10, 20]), dot(pipes, [1, 1, 2])], [0, 0])
says(r"$A = \begin{bmatrix} # & # & # \end{bmatrix}$, and $Ad = # + # - # = #$", 1, 1, -1, 1, 1, 2, 0)
says(r"Ax + t \cdot Ad = # + #", 0, 0)
says("all $d$ with $Ad = #$", 0)
says("If $Ad = #$, then $A(x + d) = b + #$", 0, 0)
says("Then $A(y - x) = b - b = #$", 0)
says(r"If the null space contains only #, a solution is the only one. If it contains some $d \ne #$, it also contains $#d$, $#d$ and", 0, 0, 2, 3)
says("In the junction, $n = #$ and $r = #$", 3, rank([pipes]))
says("choose the flows in pipes # and #", 1, 2)
for _ in range(50):
    m = rng.integers(-2, 3, (3, 4)) @ np.diag([1, 1, 0, 1]) if _ % 2 else rng.integers(-1, 2, (4, 3))
    same(rank(m.tolist()), rank(m.T.tolist()))

says("*Case #.* A model contains $x_1 + #x_2 = #$ and $#x_1 + #x_2 = #$", 1, 2, 10, 2, 4, 20)
says("The rank is #, not #", rank([[1, 2], [2, 4]]), 2)
assert solve([[1, 2], [2, 4]], [10, 20]) == "infinitely many, with 1 free" and solve([[1, 2], [2, 4]], [10, 25]) == "no solution"
says("*Case #.* The second equation is $#x_1 + #x_2 = #$. Subtract twice the first, and the unknowns vanish: $# = #$", 2, 2, 4, 25, 0, 25 - 2 * 10)
says("case # becomes case #. A model with # + # + # on one side and # on the other", 1, 2, 33.3, 33.3, 33.3, 100)

# --- The inverse
says("$Ax = #$ only for $x = #$; $Ax = b$ has exactly one", 0, 0)
says("because the null space contains only #. If each", 0)
given(r"right sides $(1, 0, \dots, 0)$, $(0, 1, 0, \dots, 0)$ and so on", "columns of the unit matrix")
says("$Ax = #$ gives $x = A^{-1}# = #$", 0, 0, 0)
says(r"^{-1} = \frac{#}{ad - bc}", 1)
a, b, c, d = 2., 5., 3., 4.
assert np.allclose(np.linalg.inv([[a, b], [c, d]]), np.array([[d, -b], [-c, a]]) / (a * d - b * c))
says(r"it is $# \times # - # \times # = #$, and", 2, 2, 1, 1, round(np.linalg.det(S)))
inverse = np.linalg.inv(S)
says(r"&= \frac{1}{3} \begin{bmatrix} # & # \\ # & # \end{bmatrix} \begin{bmatrix} # \\ # \end{bmatrix} \\ &= \frac{1}{3} \begin{bmatrix} # \\ # \end{bmatrix} = \begin{bmatrix} # \\ # \end{bmatrix}", *(3 * inverse).round(9).flat, *order, *(3 * x), *x)
given(r"\frac{1}{3} \begin{bmatrix} 2 & -1", "one over the determinant")
given(r"\frac{1}{3} \begin{bmatrix} 12", "one over the determinant")
says("the first column: $#$ of a bag A more and $#$ of a bag B less", F(2, 3), F(1, 3))
same(inverse[:, 0].round(9).tolist(), [round(2 / 3, 9), round(-1 / 3, 9)])

# --- Products
says("go into # kg of each nutrient", 1)
says("# kg of nitrogen takes # kg of X, and # kg of potash takes # kg of X and # kg of Y", 1, 1, 1, 2, 3)
raw = [[1, 2], [0, 3]]
both = times(raw, S.tolist())
says(r"\begin{bmatrix} # & # \\ # & # \end{bmatrix} \begin{bmatrix} # & # \\ # & # \end{bmatrix} = \begin{bmatrix} # & # \\ # & # \end{bmatrix}", 1, 2, 0, 3, *S.flat, *both[0], *both[1])
says(r"One bag A needs $# \times # + # \times # = #$ kg of X", 1, 2, 2, 1, both[0][0])
says(r"# bags of A and # of B need $# \times # + # \times # = #$ kg of X. The other way: # kg of nitrogen and # of potash need $# \times # + # \times # = #$", 4, 2, 4, 4, 5, 2, dot(both[0], [4, 2]), 10, 8, 1, 10, 2, 8, dot(raw[0], [10, 8]))
A, B = [[1, 2], [0, 3]], [[2, -1], [4, 1]]
says(r"A = \begin{bmatrix} # & # \\ # & # \end{bmatrix}, \quad B = \begin{bmatrix} # & # \\ # & # \end{bmatrix}", *A[0], *A[1], *B[0], *B[1])
same(sum(p == q for r, s in zip(times(A, B), times(B, A)) for p, q in zip(r, s)), 1)
assert (np.array(times(A, B)).T == np.array(B).T @ np.array(A).T).all()

# --- Eigenvalues
says(r"Take $H = \begin{bmatrix} # & # \\ # & # \end{bmatrix}$. Then $Hx = (#x_1 + x_2, \; x_1 + #x_2)$", *S.flat, 2, 2)
says("x^THx = #x_1^2 + #x_1x_2 + #x_2^2", 2, 2, 2)
for p in rng.normal(size=(20, 2)):
    assert math.isclose(p @ S @ p, p[0] ** 2 + p[1] ** 2 + (p[0] + p[1]) ** 2)
says(r"for some $v \ne #$, then", 0)
says(r"if $x^THx \ge #$ for every $x$. It is **positive definite** if $x^THx > #$ for every $x \ne #$", 0, 0, 0)
says("$(#, #)$ becomes $(#, #)$, and $(#, #)$ stays as it is. The eigenvalues are # and #", 1, 1, *(S @ [1, 1]), 1, -1, 3, 1)
same([*(S @ [1, -1])], [1, -1])
same(np.linalg.eigvalsh(S).round(9).tolist(), [1, 3])
says(r"turns $v \ne #$ into nothing", 0)
says(r"(# - \lambda)(# - \lambda) - # = \lambda^2 - #\lambda + # = #", 2, 2, 1, 4, 3, 0)
says("The solutions are # and #. In general, the sum of both eigenvalues is the sum of the diagonal, and their product is the determinant. Here these are # and #", 1, 3, 1 + 3, 1 * 3)
says("a direction with $v^THv < #$, and an eigenvalue of zero gives one with $v^THv = #$", 0, 0)
says("of length # that are at right angles", 1)
says("exactly if $a > #$ and $ad - b^2 > #$. The reason is the square that we completed in", 0, 0)
says("for $a > #$, $$", 0)
says("& ax_1^2 + #bx_1x_2 + dx_2^2", 2)
for a, b, d, p, q in rng.normal(size=(20, 5)):
    assert math.isclose(a * p * p + 2 * b * p * q + d * q * q, a * (p + b / a * q) ** 2 + (a * d - b * b) / a * q * q, rel_tol=1e-6)
    m = np.array([[a, b], [b, d]])
    assert (np.linalg.eigvalsh(m).min() > 0) == (a > 0 and a * d - b * b > 0)

H = np.array([[1, .9, .9], [.9, 1, -.9], [.9, -.9, 1]])
says("# and # move together (#), # and # move together (#), and # and # move against each other ($#$)", 1, 2, 0.9, 1, 3, 0.9, 2, 3, -0.9)
says(r"H = \begin{bmatrix} # & # & # \\ # & # & # \\ # & # & # \end{bmatrix}", *H.flat)
v = np.array([1, -1, -1])
says(r"For $x = (#, #, #)$, which means buying the first and betting against the others, the risk is $# - # \times # = #$", *v, 3, 3, 1.8, round(v @ H @ v, 9))
says("If # follows # closely, and # follows # closely, then # and # cannot be opposites", 2, 1, 3, 1, 2, 3)
says("$#$, # and #. *What to do", *np.linalg.eigvalsh(H).round(9))
says("scale the diagonal back to #. The second program does it, and gets #, # and $#$", 1, 0.5, 0.5, -0.5)

# --- Practice
given("if every entry of a 100 by 100 matrix is multiplied by 0.1", "0.1 to the power 100")
given("5,000 bags of one kind and minus 4,990 of the other", "an example of large numbers that cancel")
says("A model with # limits and # variables has a table with # million places. If each variable appears in five limits, only # of them", 12000, 50000, 12000 * 50000 / 1e6, 5 * 50000)
m = np.array([[1, 2], [2, 1]])
says(r"The matrix $\begin{bmatrix} # & # \\ # & # \end{bmatrix}$ has only positive entries and gives $#$ for $x = (#, #)$", *m.flat, v[:2] @ m @ v[:2], 1, -1)
says("a matrix has rank #", 2)

# --- Exercises
says("sells # lamps and # clocks and takes back # old lamps. A lamp earns # USD, taking back an old lamp costs # USD, and a clock earns # USD", 3, 2, 4, 12, 5, 8)
c, p = [12, -5, 8], [3, 4, 2]
says("With $c = (#, #, #)$ and $x = (#, #, #)$, the total is $c^Tx = # - # + # = #$ USD", *c, *p, 36, 20, 16, dot(c, p))
long = [math.sqrt(dot(z, z)) for z in (c, p)]
says(r"$\sqrt{# + # + #} \approx #$ and $\sqrt{# + # + #} \approx #$", 144, 25, 64, long[0], 9, 16, 4, long[1])
says("the product of the lengths, about #. We have #", round(long[0] * long[1]), 32)
says("The angle is about # degrees", round(math.degrees(math.acos(32 / long[0] / long[1]))))
says(r"Take $A = \begin{bmatrix} # & # \\ # & # \end{bmatrix}$. What", 1, 2, 2, 4)
says("so if $a^Tb = #$", 0)
says(r"The rank is #. The determinant is $# \times # - # \times # = #$", 1, 1, 4, 2, 2, 0)
says("Every combination is $(x_1 + #x_2)$ times $(#, #)$. So exactly the points on the line through $(#, #)$ can be reached", 2, 1, 2, 1, 2)
says("The right side $(#, #)$ has no solution. The right side $(#, #)$ has infinitely many: $x_1 = # - #x_2$ with any $x_2$, for example $(#, #)$ and $(#, #)$. Their difference, $(#, #)$, is", 1, 0, 3, 6, 3, 2, 3, 0, 1, 1, 2, -1)
R = np.array([[1, 2], [2, 4]])
same([*(R @ [3, 0]), *(R @ [1, 1]), *(R @ [2, -1])], [3, 6, 3, 6, 0, 0])
assert solve(R.tolist(), [1, 0]) == "no solution"
M = np.array([[3, 1], [1, 2]])
says("Solve $#x_1 + x_2 = #$ and $x_1 + #x_2 = #$, first with the inverse and then as a walk along the columns. What changes in the answer if the first right side becomes #", 3, 11, 2, 7, 12)
says(r"*Inverse.* The determinant is $# \times # - # \times # = #$", 3, 2, 1, 1, 5)
s = np.linalg.solve(M, [11, 7])
says(r"\begin{bmatrix} # & # \\ # & # \end{bmatrix}\begin{bmatrix} # \\ # \end{bmatrix} \\ &= \frac{1}{5}\begin{bmatrix} # \\ # \end{bmatrix} = \begin{bmatrix} # \\ # \end{bmatrix}", *(5 * np.linalg.inv(M)).round(9).flat, 11, 7, *(5 * s).round(9), *s.round(9))
given(r"x &= \frac{1}{5}\begin", "one over the determinant")
given(r"&= \frac{1}{5}\begin{bmatrix} 15", "one over the determinant")
says("Three times $(#, #)$ leads to $(#, #)$. Two times $(#, #)$ adds $(#, #)$, and we are at $(#, #)$", 3, 1, 9, 3, 1, 2, 2, 4, 11, 7)
says("the first column of the inverse, $(#, #)$. It becomes $(#, #)$", *np.linalg.inv(M)[:, 0].round(9), *np.linalg.solve(M, [12, 7]).round(9))
says("Find all $d$ with $#d_1 - #d_2 + d_3 = #$", 2, 4, 0)
says("A plan $x = (#, #, #)$ satisfies $#x_1 - #x_2 + x_3 = #$", 5, 3, 4, 2, 4, dot([2, -4, 1], [5, 3, 4]))
says("three unknowns and rank #", rank([[2, -4, 1]]))
says("and $d_3 = #d_1 + #d_2$ follows. With $d_1 = #$, $d_2 = #$ we get $(#, #, #)$, and with $d_1 = #$, $d_2 = #$ we get $(#, #, #)$", -2, 4, 1, 0, 1, 0, -2, 0, 1, 0, 1, 4)
same([dot([2, -4, 1], [1, 0, -2]), dot([2, -4, 1], [0, 1, 4])], [0, 0])
says("bring $x_3$ from # to #, take the first direction twice: $(#, #, #) + #(#, #, #) = (#, #, #)$. Check: $# - # + # = #$. Or take the second direction backward once: $(#, #, #)$, with $# - # + # = #$",
     4, 0, 5, 3, 4, 2, 1, 0, -2, 7, 3, 0, 14, 12, 0, 2, 5, 2, 0, 10, 8, 0, 2)
says("has $m = #$ equations and $n = #$ variables. A basic solution comes from choosing # independent columns", 4, 10, 4)
says("What is the number for $m = #$ and $n = #$", 50, 100)
given(r"\frac{10 \times 9 \times 8 \times 7}{4 \times 3 \times 2 \times 1}", "worked out in the next line")
says("= #$ ways to choose # columns of #", math.comb(10, 4), 4, 10)
same(10 * 9 * 8 * 7 / 24, 210)
says(r"which breaks $x \ge #$", 0)
says("For # of # the number has # digits", 50, 100, len(str(math.comb(100, 50))))
same(f"{math.comb(100, 50):.1e}" == "1.0e+29", True)
given(r"about $1.0 \times 10^{29}$", "tested in the line above")
