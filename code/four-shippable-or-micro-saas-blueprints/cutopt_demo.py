from cutopt_service import CutItem, CutOptRequest, solve_cutopt

# The worked example: 100-inch bars, no saw kerf
request = CutOptRequest(
    stock_length=100,
    items=[
        CutItem(sku="45 in", length=45, demand=3),
        CutItem(sku="36 in", length=36, demand=4),
        CutItem(sku="31 in", length=31, demand=5),
    ],
)
result = solve_cutopt(request)
print("Bars:", result["total_bars"], "| Fewest possible:", result["lower_bound"], "| Scrap:", result["scrap_pct"], "%")
for pattern in result["patterns"]:
    print(f"  {pattern['bars']} bar(s) cut into {pattern['cuts']}, {pattern['trim_waste']} in left over each")
