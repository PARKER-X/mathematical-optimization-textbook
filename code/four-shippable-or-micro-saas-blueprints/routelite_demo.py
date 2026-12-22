from routelite_service import RouteRequest, solve_vrptw

# The worked example, in minutes after midnight. Leaving a stop takes 15 minutes of
# service and then 20 minutes of driving; leaving the depot takes 20 minutes of driving.
TRAVEL, SERVICE = 20, 15
nodes = range(4)
request = RouteRequest(
    time_matrix=[[0 if i == j else TRAVEL + (SERVICE if i else 0) for j in nodes] for i in nodes],
    time_windows=[(480, 1080), (480, 720), (480, 525), (495, 525)],
    demands=[0, 3, 3, 3],
    vehicle_capacities=[10, 10],
)


def clock(minutes):
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


result = solve_vrptw(request)
print("Stops dropped:", result["dropped_nodes"], "| Vans used:", len(result["routes"]))
for route in result["routes"]:
    stops = [("depot" if s["node"] == 0 else f"stop {s['node']}") + " " + clock(s["arrival_min"]) for s in route["stops"]]
    print(f"  Van {route['vehicle'] + 1}:", " -> ".join(stops))
