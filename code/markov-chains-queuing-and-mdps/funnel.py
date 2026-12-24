import numpy as np

# From: new, trying. To: new, trying | bought, gone
stay = np.array([[0.4, 0.3], [0.1, 0.6]])
leave = np.array([[0.20, 0.10], [0.25, 0.05]])

visits = np.linalg.inv(np.eye(2) - stay)
print("weeks in each state:", visits.round(3).tolist())
print("weeks until the end:", visits.sum(axis=1).round(3).tolist())
print("bought or gone:", (visits @ leave).round(3).tolist())

# What is worth more: 5 of 100 gone customers saved, early or late?
for name, week in ("new", 0), ("trying", 1):
    better = leave.copy()
    better[week] += [0.05, -0.05]
    print(f"5 points better while {name}:",
          (visits @ better)[0, 0].round(3))
