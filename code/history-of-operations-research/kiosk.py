"""One kiosk, ten days, three questions."""

demand = [42, 47, 38, 55, 61, 44, 50, 72, 36, 55]
COST, PRICE = 1, 5  # USD per sandwich; unsold ones are thrown away

# Describe: what happened?
print("quietest day", min(demand), " busiest day", max(demand))

# Predict: what will tomorrow be like?
forecast = sum(demand) / len(demand)
print("average demand", forecast)


# Decide: how many should we order?
def profit(order):
    """Average profit per day if every day had this order."""
    sold = [min(order, wanted) for wanted in demand]
    return PRICE * sum(sold) / len(sold) - COST * order


best = max(range(101), key=profit)
print("order the forecast: ", round(profit(50), 2), "USD a day")
print("order", best, "sandwiches:", round(profit(best), 2), "USD a day")
