import highspy

BATCH = 100  # kg
# Made-up data: USD per kg, share of protein, share of fiber
FEED = {
    "corn": (0.24, 0.08, 0.02),
    "soybean meal": (0.50, 0.48, 0.07),
    "wheat bran": (0.16, 0.16, 0.10),
}

h = highspy.Highs()
h.silent()
kg = {name: h.addVariable(name=name) for name in FEED}
protein = sum(FEED[name][1] * kg[name] for name in FEED)
fiber = sum(FEED[name][2] * kg[name] for name in FEED)

h.addConstr(sum(kg.values()) == BATCH)
h.addConstr(protein >= 0.18 * BATCH)
h.addConstr(fiber <= 0.05 * BATCH)
h.minimize(sum(FEED[name][0] * kg[name] for name in FEED))

print(h.modelStatusToString(h.getModelStatus()))
for name in FEED:
    print(f"  {name:13}{h.val(kg[name]):6.2f} kg")
print(f"  cost {h.getObjectiveValue():.2f} USD for {BATCH} kg")
print(f"  protein {h.val(protein):.2f} kg, fiber {h.val(fiber):.2f} kg")
