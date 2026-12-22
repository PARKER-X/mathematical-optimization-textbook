from rosterpulse_service import EmployeeSpec, RosterRequest, ShiftDemand, solve_roster

# The worked example: 4 clinicians, 2 days, one person needed on every shift
request = RosterRequest(
    days=2,
    employees=[EmployeeSpec(id=f"E{i}", max_hours=16) for i in range(4)],
    demands=[ShiftDemand(day=d, shift=s, required=1) for d in range(2) for s in ("morning", "night")],
)
result = solve_roster(request)
hours = {e.id: 8 * sum(a["employee_id"] == e.id for a in result["assignments"]) for e in request.employees}
print("Status:", result["status"], "| Largest difference in hours:", result["fairness_spread_hrs"])
print("Hours worked:", hours)
