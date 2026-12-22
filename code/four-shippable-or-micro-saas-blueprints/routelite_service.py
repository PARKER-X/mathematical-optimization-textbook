from typing import List, Tuple
from fastapi import FastAPI, HTTPException
from ortools.constraint_solver import pywrapcp, routing_enums_pb2
from pydantic import BaseModel, ConfigDict, Field

class RouteRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    time_matrix: List[List[int]]
    time_windows: List[Tuple[int, int]]
    demands: List[int]
    vehicle_capacities: List[int] = Field(min_length=1)
    drop_penalty: int = Field(default=100_000, gt=0)

def solve_vrptw(req: RouteRequest) -> dict:
    n = len(req.time_matrix)
    if n == 0 or len(req.time_windows) != n or len(req.demands) != n:
        raise ValueError("time_matrix, time_windows, and demands must share non-zero length")
    if any(len(row) != n for row in req.time_matrix):
        raise ValueError("time_matrix must be square (N x N)")
    if any(v < 0 for row in req.time_matrix for v in row) or any(d < 0 for d in req.demands):
        raise ValueError("time_matrix and demands must be non-negative")
    if any(low > high for low, high in req.time_windows):
        raise ValueError("Each time_window must satisfy low <= high")

    manager = pywrapcp.RoutingIndexManager(n, len(req.vehicle_capacities), 0)
    routing = pywrapcp.RoutingModel(manager)

    def time_cb(from_idx, to_idx):
        return req.time_matrix[manager.IndexToNode(from_idx)][manager.IndexToNode(to_idx)]

    t_idx = routing.RegisterTransitCallback(time_cb)
    routing.SetArcCostEvaluatorOfAllVehicles(t_idx)
    routing.AddDimension(t_idx, 1440, 1440, False, "Time")
    time_dim = routing.GetDimensionOrDie("Time")
    for node in range(1, n):
        time_dim.CumulVar(manager.NodeToIndex(node)).SetRange(*req.time_windows[node])
    # Every van has its own start and end at the depot, and each must fall in the depot's window
    for v in range(len(req.vehicle_capacities)):
        time_dim.CumulVar(routing.Start(v)).SetRange(*req.time_windows[0])
        time_dim.CumulVar(routing.End(v)).SetRange(*req.time_windows[0])

    def demand_cb(from_idx):
        return req.demands[manager.IndexToNode(from_idx)]

    d_idx = routing.RegisterUnaryTransitCallback(demand_cb)
    routing.AddDimensionWithVehicleCapacity(d_idx, 0, req.vehicle_capacities, True, "Capacity")

    for node in range(1, n):
        routing.AddDisjunction([manager.NodeToIndex(node)], req.drop_penalty)

    search = pywrapcp.DefaultRoutingSearchParameters()
    search.first_solution_strategy = routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    search.local_search_metaheuristic = routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
    search.time_limit.FromSeconds(10)

    sol = routing.SolveWithParameters(search)
    if not sol:
        raise ValueError("No feasible VRPTW solution found")

    dropped_nodes = [
        node
        for node in range(1, n)
        if sol.Value(routing.NextVar(manager.NodeToIndex(node))) == manager.NodeToIndex(node)
    ]
    routes = []
    for v in range(len(req.vehicle_capacities)):
        idx = routing.Start(v)
        stops = []
        while not routing.IsEnd(idx):
            stops.append({"node": manager.IndexToNode(idx), "arrival_min": sol.Min(time_dim.CumulVar(idx))})
            idx = sol.Value(routing.NextVar(idx))
        if len(stops) > 1:
            routes.append({"vehicle": v, "stops": stops})
    return {"total_objective": sol.ObjectiveValue(), "dropped_nodes": dropped_nodes, "routes": routes}

app = FastAPI(title="RouteLite Micro-SaaS")

@app.post("/v1/routes/optimize")
def api_route(req: RouteRequest):
    try:
        return solve_vrptw(req)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
