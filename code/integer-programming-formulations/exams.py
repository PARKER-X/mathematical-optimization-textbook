from itertools import combinations

import pulp

STUDENTS = {  # who takes which exams
    "Ana": "Math Physics Art", "Ben": "Math Biology", "Cleo": "Physics Music",
    "Dan": "Biology Art", "Eva": "Music History", "Finn": "History Math",
    "Gita": "Physics Biology",
}
EXAMS = sorted({exam for list_ in STUDENTS.values() for exam in list_.split()})
clash = {pair for list_ in STUDENTS.values()
         for pair in combinations(sorted(list_.split()), 2)}
SLOTS = range(len(EXAMS))

model = pulp.LpProblem("exams", pulp.LpMinimize)
use = pulp.LpVariable.dicts("use", SLOTS, cat="Binary")
at = pulp.LpVariable.dicts("at", [(e, s) for e in EXAMS for s in SLOTS],
                           cat="Binary")
model += pulp.lpSum(use[s] for s in SLOTS)
for e in EXAMS:
    model += pulp.lpSum(at[e, s] for s in SLOTS) == 1
for s in SLOTS:
    for e, f in clash:
        model += at[e, s] + at[f, s] <= use[s]
    if s:
        model += use[s] <= use[s - 1]  # use the first slots first
model.solve(pulp.PULP_CBC_CMD(msg=False))

print(len(EXAMS), "exams,", len(clash), "pairs that clash")
print("slots needed:", round(pulp.value(model.objective)))
four = ("Art", "Biology", "Math", "Physics")
print(", ".join(four), "all clash:", set(combinations(four, 2)) <= clash)
