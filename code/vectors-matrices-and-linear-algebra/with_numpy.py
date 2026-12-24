import numpy as np

bags = np.array([[2, 1],   # kg of nitrogen in one bag A, one bag B
                 [1, 2]])  # kg of potash
order = np.array([10, 8])
print("bags:", np.linalg.solve(bags, order), " rank:",
      np.linalg.matrix_rank(bags))

# Three investments and their correlations, guessed by three people
guessed = np.array([[1.0, 0.9, 0.9],
                    [0.9, 1.0, -0.9],
                    [0.9, -0.9, 1.0]])
values, vectors = np.linalg.eigh(guessed)  # eigh: for symmetric ones
print("eigenvalues:", values.round(2))

x = np.array([1, -1, -1])
print("'variance' of", x, "is", round(x @ guessed @ x, 2))

# The nearest matrix without negative eigenvalues, with 1s again
repaired = vectors @ np.diag(values.clip(min=0)) @ vectors.T
size = np.sqrt(np.diag(repaired))
print((repaired / np.outer(size, size)).round(2))
