from typing import Dict, List
from fastapi import FastAPI, HTTPException
from ortools.sat.python import cp_model
from pydantic import BaseModel, ConfigDict, Field

class EmployeeSpec(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str
    max_hours: int = Field(default=40, gt=0, le=80)
    avoid_night: bool = False

class ShiftDemand(BaseModel):
    model_config = ConfigDict(extra="forbid")
    day: int = Field(ge=0, le=30)
    shift: str = Field(pattern="^(morning|night)$")
    required: int = Field(ge=0, le=500)

class RosterRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    days: int = Field(ge=1, le=31)
    shift_hours: int = Field(default=8, gt=0, le=16)
    employees: List[EmployeeSpec] = Field(min_length=1)
    demands: List[ShiftDemand]

def solve_roster(req: RosterRequest) -> dict:
    model = cp_model.CpModel()
    shifts = ("morning", "night")
    x = {
        (e.id, d, s): model.NewBoolVar(f"x_{e.id}_{d}_{s}")
        for e in req.employees
        for d in range(req.days)
        for s in shifts
    }
    demand_map: Dict[tuple, int] = {(dm.day, dm.shift): dm.required for dm in req.demands}
    for d in range(req.days):
        for s in shifts:
            # Exactly the required number: with >=, extra shifts would cost nothing
            model.Add(sum(x[e.id, d, s] for e in req.employees) == demand_map.get((d, s), 0))

    emp_hours = []
    for e in req.employees:
        for d in range(req.days):
            model.Add(x[e.id, d, "morning"] + x[e.id, d, "night"] <= 1)
            if d + 1 < req.days:
                model.Add(x[e.id, d, "night"] + x[e.id, d + 1, "morning"] <= 1)
        worked = sum(req.shift_hours * x[e.id, d, s] for d in range(req.days) for s in shifts)
        model.Add(worked <= e.max_hours)
        hv = model.NewIntVar(0, e.max_hours, f"hrs_{e.id}")
        model.Add(hv == worked)
        emp_hours.append(hv)

    max_h = model.NewIntVar(0, 80, "max_h")
    min_h = model.NewIntVar(0, 80, "min_h")
    model.AddMaxEquality(max_h, emp_hours)
    model.AddMinEquality(min_h, emp_hours)
    pref_pen = sum(5 * x[e.id, d, "night"] for e in req.employees if e.avoid_night for d in range(req.days))
    model.Minimize(10 * (max_h - min_h) + pref_pen)

    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 10.0
    status = solver.Solve(model)
    if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        raise ValueError(f"Infeasible roster: {solver.StatusName(status)}")

    assignments = [
        {"employee_id": e.id, "day": d, "shift": s}
        for e in req.employees for d in range(req.days) for s in shifts
        if solver.Value(x[e.id, d, s]) == 1
    ]
    return {"status": solver.StatusName(status), "fairness_spread_hrs": solver.Value(max_h - min_h), "assignments": assignments}

app = FastAPI(title="RosterPulse Micro-SaaS")

@app.post("/v1/roster/solve")
def api_roster(req: RosterRequest):
    try:
        return solve_roster(req)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
