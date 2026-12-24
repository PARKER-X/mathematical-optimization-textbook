import highspy

NIGHTS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
needed = [6, 6, 7, 6, 8, 9, 7]
own_free = [4, 5, 5, 4, 4, 3, 3]
agency_free = [3, 3, 3, 3, 3, 3, 3]
GAP = 2000  # what the clinic would pay to avoid one empty place

model = highspy.Highs()
model.silent()
own = [model.addVariable(lb=0, ub=free) for free in own_free]
agency = [model.addVariable(lb=0, ub=free) for free in agency_free]
gap = [model.addVariable(lb=0) for _ in NIGHTS]
for t in range(7):
    model.addConstr(own[t] + agency[t] + gap[t] >= needed[t])
model.minimize(sum(
    200 * own[t] + 300 * agency[t] + GAP * gap[t] for t in range(7)
))

value = model.getSolution().col_value
for t, night in enumerate(NIGHTS):
    missing = value[gap[t].index]
    note = f"  {missing:.0f} still to find" if missing > 0 else ""
    called = value[own[t].index], value[agency[t].index]
    print(f"{night}  {called[0]:.0f} own  {called[1]:.0f} agency{note}")
wages = [200 * value[own[t].index] + 300 * value[agency[t].index]
         for t in range(7)]
print("nurses cost", sum(wages))
