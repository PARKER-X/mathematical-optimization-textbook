cost = [[4, 6, 9],  # USD per box from plant 1 to shops 1, 2, 3
        [5, 3, 7]]  # and from plant 2
sent = [[30, 0, 10],
        [0, 20, 15]]
plants, shops = range(2), range(3)

# The sum over i and j of cost[i][j] * sent[i][j]
print("cost:", sum(cost[i][j] * sent[i][j] for i in plants for j in shops))

# "for all j" is not a sum. It gives one line for each j.
for j in shops:
    print(f"shop {j + 1} receives", sum(sent[i][j] for i in plants))
for i in plants:
    print(f"plant {i + 1} sends", sum(sent[i][j] for j in shops))
