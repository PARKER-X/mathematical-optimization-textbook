import numpy as np

B = np.array([[2.0, 1.0], [1.0, 2.0]])
b = np.array([100.0, 80.0])
x_B = np.linalg.solve(B, b)
print("Rank:", np.linalg.matrix_rank(B), "| x_B:", x_B)
