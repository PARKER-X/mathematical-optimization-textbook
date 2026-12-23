import highspy

PEOPLE = ["Ada", "Ben", "Cleo", "Dev", "Eli", "Fay", "Gus", "Hana", "Ivo", "Jo"]
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
SHIFTS = ["M", "D", "A"]
NEED = {"M": 3, "D": 2, "A": 2}
DAY_OFF = {"Ada": "Wed", "Ben": "Sat", "Cleo": "Sun", "Dev": "Sat", "Eli": "Fri", "Fay": "Sat", "Gus": "Mon", "Hana": "Sun", "Ivo": "Sat", "Jo": "Thu"}


def roster(rest=True, fair=True):
    h = highspy.Highs()
    h.silent()
    h.setOptionValue("mip_rel_gap", 0.0)
    works = {(p, d, s): h.addBinary() for p in PEOPLE for d in range(7) for s in SHIFTS}

    for d in range(7):
        for s in SHIFTS:
            h.addConstr(sum(works[p, d, s] for p in PEOPLE) == NEED[s])
    for p in PEOPLE:
        for d in range(7):
            h.addConstr(sum(works[p, d, s] for s in SHIFTS) <= 1)
            if rest and d < 6:
                h.addConstr(works[p, d, "A"] + works[p, d + 1, "M"] <= 1)
        h.addConstr(sum(works[p, d, s] for d in range(7) for s in SHIFTS) <= 5)

    # The most afternoons and the most weekend days that anyone has
    late, weekend = h.addVariable(), h.addVariable()
    for p in PEOPLE:
        h.addConstr(sum(works[p, d, "A"] for d in range(7)) <= late)
        h.addConstr(sum(works[p, d, s] for d in (5, 6) for s in SHIFTS) <= weekend)
    refused = sum(works[p, DAYS.index(day), s] for p, day in DAY_OFF.items() for s in SHIFTS)
    h.minimize(10 * refused + (late + weekend if fair else 0 * late))
    return {p: "".join(next((s for s in SHIFTS if h.val(works[p, d, s]) > 0.5), "-") for d in range(7)) for p in PEOPLE}


def judge(plan):
    for d in range(7):
        assert all(sum(week[d] == s for week in plan.values()) == NEED[s] for s in SHIFTS)
    assert all(sum(day != "-" for day in week) <= 5 for week in plan.values())
    return {
        "short nights": sum(week.count("AM") for week in plan.values()),
        "wishes refused": sum(plan[p][DAYS.index(day)] != "-" for p, day in DAY_OFF.items()),
        "most afternoons": max(week.count("A") for week in plan.values()),
        "most weekend days": max(sum(day != "-" for day in week[5:]) for week in plan.values()),
    }


if __name__ == "__main__":
    first, final = judge(roster(rest=False, fair=False)), judge(roster())
    for name in final:
        print(f"{name:18} first try {first[name]}, with all rules {final[name]}")
    for person, week in roster().items():
        print(f"  {person:5}", " ".join(week))
