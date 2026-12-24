import numpy as np
from scipy.optimize import linear_sum_assignment, linprog
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import (dijkstra, maximum_flow,
                                  minimum_spanning_tree)

roads = np.zeros((5, 5), dtype=int)  # S, A, B, C, T
for u, v, length in [(0, 1, 4), (0, 2, 2), (2, 1, 1), (2, 3, 5), (1, 3, 3),
                     (1, 4, 8), (3, 4, 2)]:
    roads[u, v] = length
print("lengths from S:", dijkstra(csr_matrix(roads), indices=0))

pipes = np.zeros((4, 4), dtype=np.int32)  # S, A, B, T
for u, v, most in [(0, 1, 6), (0, 2, 8), (1, 2, 6), (1, 3, 6), (2, 3, 8)]:
    pipes[u, v] = most
print("most water:", maximum_flow(csr_matrix(pipes), 0, 3).flow_value)

cables = np.array([[0, 4, 5], [0, 0, 4], [0, 0, 0]])  # A, B, C
print("cheapest net:", minimum_spanning_tree(csr_matrix(cables)).sum())

work = np.array([[8, 4, 2, 6], [0, 9, 5, 5], [3, 8, 9, 2], [4, 3, 1, 0]])
people, jobs = linear_sum_assignment(work)
print("people to jobs:", work[people, jobs].sum())

arcs = [("S", "A", 2, 6), ("S", "B", 4, 8), ("A", "B", 1, 3),
        ("A", "T", 5, 4), ("B", "T", 3, 7)]
balance = np.array([[(n == u) - (n == v) for u, v, _, _ in arcs]
                    for n in "SABT"], dtype=int)
print("the matrix, one row per place, one column per arc:")
print(balance)
r = linprog([cost for *_, cost, _ in arcs], A_eq=balance, b_eq=[10, 0, 0, -10],
            bounds=[(0, most) for *_, most in arcs])
print("cost and capacity:", r.fun, r.x)
