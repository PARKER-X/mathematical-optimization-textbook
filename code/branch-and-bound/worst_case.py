from math import comb

from scipy.optimize import linprog


def nodes(n, zeros=0, ones=0):
    """2 (z1 + ... + zn) = n with an odd n. Count the search tree."""
    fixed = [(0, 0)] * zeros + [(1, 1)] * ones
    limits = fixed + [(0, 1)] * (n - len(fixed))
    if linprog([0] * n, A_eq=[[2] * n], b_eq=[n], bounds=limits).status == 2:
        return 1
    return 1 + nodes(n, zeros + 1, ones) + nodes(n, zeros, ones + 1)


print(" n   nodes")
for n in (3, 5, 7, 9, 11):
    print(f"{n:2} {nodes(n):7}   formula: {2 * comb(n + 1, (n + 1) // 2) - 1}")
