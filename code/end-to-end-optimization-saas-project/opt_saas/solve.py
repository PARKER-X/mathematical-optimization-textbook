"""Order in, answer out. Runs as a process of its own: python solve.py - < order.json"""
import json
import sys

import highspy

OUTCOMES = {"Optimal": "best plan", "Infeasible": "no plan exists"}


def solve(order):
    solver = highspy.Highs()
    solver.setOptionValue("output_flag", False)
    solver.setOptionValue("time_limit", float(order.get("seconds", 30)))
    solver.setOptionValue("threads", 1)

    kind = highspy.HighsVarType.kInteger if order.get("whole_units") else highspy.HighsVarType.kContinuous
    make = {}
    for name, product in order["products"].items():
        most = product.get("at_most")
        make[name] = solver.addVariable(
            lb=product.get("at_least", 0),
            ub=highspy.kHighsInf if most is None else most,
            obj=product["profit"],
            type=kind,
        )
    for machine, hours in order["available_hours"].items():
        used = sum(p["hours"].get(machine, 0) * make[name] for name, p in order["products"].items())
        solver.addConstr(used <= hours)
    solver.changeObjectiveSense(highspy.ObjSense.kMaximize)
    solver.run()

    info = solver.getInfo()
    status = solver.modelStatusToString(solver.getModelStatus())
    if info.primal_solution_status != highspy.SolutionStatus.kSolutionStatusFeasible:
        return {"outcome": OUTCOMES.get(status, "no plan in time")}
    solution = solver.getSolution()
    answer = {
        "outcome": OUTCOMES.get(status, "best plan so far"),
        "plan": dict(zip(make, (round(value, 6) + 0.0 for value in solution.col_value))),
        "profit": round(info.objective_function_value, 6),
    }
    if order.get("whole_units"):
        answer["profit_at_most"] = round(info.mip_dual_bound, 6)
    elif status == "Optimal":
        answer["worth_of_one_more_hour"] = dict(zip(order["available_hours"], (round(y, 6) + 0.0 for y in solution.row_dual)))
    return answer


if __name__ == "__main__":
    if sys.argv[1:] == ["-"]:
        print(json.dumps(solve(json.load(sys.stdin))))
    else:
        from apex import APEX

        for key, value in solve(APEX).items():
            print(f"{key}: {value}")
