from fractions import Fraction

import numpy as np
from scipy.optimize import linprog

from book import given, same, says

# The furniture workshop: maximize c x subject to A x <= b, x >= 0
c = [40, 30]
A = [[2, 1], [1, 2]]
b = [10, 11]


def first_tableau(c, A, b):
    """Rows R0, R1, ... with a slack column per constraint and the right-hand side last."""
    m = len(b)
    slacks = [[Fraction(int(i == j)) for j in range(m)] for i in range(m)]
    zero = [Fraction(0)] * (m + 1)
    return [[Fraction(-v) for v in c] + zero] + [
        [Fraction(v) for v in A[i]] + slacks[i] + [Fraction(b[i])] for i in range(m)
    ]


def pivot(tableau, row, column):
    new_row = [v / tableau[row][column] for v in tableau[row]]
    return [
        new_row if i == row else [v - old[column] * p for v, p in zip(old, new_row)]
        for i, old in enumerate(tableau)
    ]


def ratios(tableau, column):
    return [row[-1] / row[column] if row[column] > 0 else None for row in tableau[1:]]


T0 = first_tableau(c, A, b)
T1 = pivot(T0, row=1, column=0)
T2 = pivot(T1, row=2, column=1)
R0, R1, R2 = 0, 1, 2
x1, x2 = T2[R1][-1], T2[R2][-1]
profit = T2[R0][-1]
y1, y2 = T2[R0][2:4]
B_inverse = [T2[R1][2:4], T2[R2][2:4]]

# The same answers from a solver and from the matrix formulas
solved = linprog([-v for v in c], A_ub=A, b_ub=b, method="highs")
same([x1, x2, profit], [*solved.x, -solved.fun])
same([y1, y2], -solved.ineqlin.marginals)
same(B_inverse, np.linalg.inv(A))
same([y1, y2], np.array(c) @ np.linalg.inv(A))
same(ratios(T0, 0), [5, 11])
same(ratios(T1, 1), [10, 4])
assert all(v >= 0 for v in T2[R0]), "the last tableau is optimal"

# --- The interactive opens on the same problem
(a11, a12), (a21, a22) = A
assert a12 == a21 == 1
says('problem="max #x1 + #x2; #x1 + x2 <= #; x1 + #x2 <= #"', *c, a11, b[0], a22, b[1])

# --- The method
given("$n=1000$", "a size chosen as an example")
given("B^(-1)", "the inverse of B, written as plain text")
for sign in ("<= 0", "> 0", ">= 0", r"\ge 0", r"\le 0"):
    given(sign, "a test of the sign")
given("2x2", "the size of the example")
for label in ("Iteration", "Tableau"):
    for number in range(3):
        given(f"{label} {number}", "a label")
for number in (1, 2):
    given(f"Ratio test {number}", "a label")
    given(f"from Row {number}", "a label")

# --- The problem and its first tableau
says("$Z = #x_1 + #x_2$", c)
says("$$#x_1 + x_2 + s_1 = # ", A[0][0], b[0])
says("x_1 + #x_2 + s_2 = # ", A[1][1], b[1])
says("Z - #x_1 - #x_2 = #$", c, 0)
says("(x_1, x_2, s_1, s_2) = (#, #, #, #)$, $Z = #$", [0, 0, *b, 0], [T1[R1][-1], 0, 0, T1[R2][-1], T1[R0][-1]])

# --- The tableaus, row by row
says("| $Z$ ($R_0$) | $#$ | $#$ | $#$ | $#$ | $#$ |", T0[R0], T1[R0], T2[R0])
says("| $s_1$ ($R_1$) | $#$ | $#$ | $#$ | $#$ | $#$ | $# / # = #$ |", T0[R1], b[0], A[0][0], ratios(T0, 0)[0])
says("| $s_2$ ($R_2$) | $#$ | $#$ | $#$ | $#$ | $#$ | $# / # = #$ |",
     T0[R2], b[1], A[1][0], ratios(T0, 0)[1],
     T1[R2], T1[R2][-1], T1[R2][1], ratios(T1, 1)[1])
says("| $x_1$ ($R_1$) | $#$ | $#$ | $#$ | $#$ | $#$ |", T1[R1], T2[R1])
says("$# / # = #$ | | $s_2$", b[0], A[0][0], ratios(T0, 0)[0], T1[R1][-1], T1[R1][1], ratios(T1, 1)[0])
says("| $x_2$ ($R_2$) | $#$ | $#$ | $#$ | $#$ | $#$ |", T2[R2])

# --- Choosing the pivots
says(r"$\bar{c}_1 = # > 0$ and $\bar{c}_2 = # > 0$", c)
says(r"\min\{#/#, \; #/#\} = \min\{#, #\} = # \implies$",
     b[0], A[0][0], b[1], A[1][0], ratios(T0, 0), min(ratios(T0, 0)),
     T1[R1][-1], T1[R1][1], T1[R2][-1], T1[R2][1], ratios(T1, 1), min(ratios(T1, 1)))
says("Pivot element is $(R_1, x_1) = #$", T0[R1][0])
says("($#$, meaning $\\bar{c}_2 = # > 0$)", T1[R0][1], -T1[R0][1])
says(r"Pivot element is $(R_2, x_2) = # = #$", T1[R2][1], T1[R2][1])

# --- The row operations
ROW = r"[#, \; #, \; #, \; # \mid #]"
TALL_ROW = r"\left[#, \; #, \; #, \; # \;\middle|\; #\right]"
says(r"\leftarrow # R_1$):** $$R_1^{\text{new}} = #\," + ROW + " = " + ROW,
     1 / T0[R1][0], 1 / T0[R1][0], T0[R1], T1[R1])
says(r"\leftarrow R_2 - # \cdot R_1^{\text{new}}$):** $$R_2^{\text{new}} = " + ROW + r" - # \cdot " + ROW + " = " + ROW,
     T0[R2][0], T0[R2], T0[R2][0], T1[R1], T1[R2])
says(r"\leftarrow R_0 + # \cdot R_1^{\text{new}}$):** $$R_0^{\text{new}} = " + ROW + r" + # \cdot " + ROW + " = " + ROW,
     -T0[R0][0], T0[R0], -T0[R0][0], T1[R1], T1[R0])
says(r"\leftarrow # R_2$):** $$R_2^{\text{new}} = #\," + ROW + " = " + TALL_ROW,
     1 / T1[R2][1], 1 / T1[R2][1], T1[R2], T2[R2])
says(r"\leftarrow R_1 - # R_2^{\text{new}}$):** $$R_1^{\text{new}} = " + TALL_ROW + " - #" + TALL_ROW + " = " + TALL_ROW,
     T1[R1][1], T1[R1], T1[R1][1], T2[R2], T2[R1])
says(r"\leftarrow R_0 + # \cdot R_2^{\text{new}}$):** $$R_0^{\text{new}} = " + ROW + " + #" + TALL_ROW + " = " + TALL_ROW,
     -T1[R0][1], T1[R0], -T1[R0][1], T2[R2], T2[R0])

# --- The answer and its checks
says("(x_1^*, x_2^*, s_1^*, s_2^*) = (#, #, #, #)$, $Z^* = #$", x1, x2, 0, 0, profit)
says(r"\bar{c}_{s_1} = # \le 0$ and $\bar{c}_{s_2} = # \le 0", -y1, -y2)
says(r"B^{-1} = \begin{bmatrix} # & # \\ # & # \end{bmatrix}", B_inverse)
says(r"$y_1^* = #, \; y_2^* = #$", y1, y2)
says(r"$#y_1 + y_2 = #, \; y_1 + #y_2 = #$", A[0][0], c[0], A[1][1], c[1])
same([A[0][0] * y1 + A[1][0] * y2, A[0][1] * y1 + A[1][1] * y2], c)
says("$#(#) + # = #$, $# + #(#) = #$, $Z^* = #(#) + #(#) = #$",
     A[0][0], x1, x2, A[0][0] * x1 + A[0][1] * x2,
     x1, A[1][1], x2, A[1][0] * x1 + A[1][1] * x2,
     c[0], x1, c[1], x2, profit)

# --- The degenerate corner: three constraints meet at one point of the plane
A3, b3 = [[1, 0], [1, 1], [2, 1]], [4, 4, 8]
corner = pivot(first_tableau([0, 0], A3, b3), row=1, column=0)
slacks = [b_i - a @ np.array([corner[1][-1], 0]) for a, b_i in zip(np.array(A3), b3)]
same(slacks, [0, 0, 0])
same(sum(row[-1] == 0 for row in corner[1:]), 2)  # basic variables at zero
step = min(r for r in ratios(corner, 1) if r is not None)
given("2D", "the plane")
says("$(#, #)$: $x_1 \\le #$, $x_1 + x_2 \\le #$, and $#x_1 + x_2 \\le #$", corner[1][-1], 0, b3[0], b3[1], A3[2][0], b3[2])
says("vertex $(#, #)$", corner[1][-1], 0)
says("$s_1 = #$, $s_2 = #$ and $s_3 = #$", slacks)
says("next to $x_1 = #$ it must contain two of these slacks, both at value $#$", corner[1][-1], corner[2][-1])
says(r"$\theta^* = # / # = #$: the basis", corner[2][-1], corner[2][1], step)
says("degenerate bases at $(#, #)$", corner[1][-1], 0)
