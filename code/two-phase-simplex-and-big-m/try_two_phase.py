from two_phase import two_phase

problems = {
    # own nurses, agency nurses, nurses more than needed, own nurses not called
    "clinic": ([200, 300, 0, 0], [[1, 1, -1, 0], [1, 0, 0, 1]], [6, 4]),
    # large loaves, small loaves, loaves more than needed
    "dough": ([5, 2, 0], [[1, 1, -1], [2, 1, 0]], [4, 6]),
    # tons from tank 1 to tanker 1, 1 to 2, 2 to 1, 2 to 2
    "tankers": (
        [4, 6, 5, 3],
        [[1, 1, 0, 0], [0, 0, 1, 1], [1, 0, 1, 0], [0, 1, 0, 1]],
        [100, 80, 90, 90],
    ),
    "four beds": ([200, 300, 0, 0], [[1, 1, -1, 0], [1, 1, 0, 1]], [6, 4]),
}
for name, (c, A, b) in problems.items():
    answer = two_phase(c, A, b)
    print(f"{name}: {answer.pop('status')}")
    for key, value in answer.items():
        if isinstance(value, list):
            value = [str(v) for v in value]
        print("   ", key, value)

# The proof for the clinic with four beds:
# these multiples of the rows add up to something impossible
c, A, b = problems["four beds"]
y = two_phase(c, A, b)["proof"]
columns = [sum(y[i] * A[i][j] for i in range(2)) for j in range(4)]
total = sum(p * q for p, q in zip(y, b))
print("proof: ", [str(v) for v in columns],
      "times variables that are not negative =", total)
