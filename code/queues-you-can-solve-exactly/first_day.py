"""The long run takes its time: how the triage desk fills up after it opens empty."""

import numpy as np
from scipy.linalg import expm

arrivals, service = 18, 20
states = 200  # enough: more than 199 patients practically never happens in two days
step = 0.05  # hours

up = np.full(states - 1, arrivals)
down = np.full(states - 1, service)
rates = np.diag(up, 1) + np.diag(down, -1)
rates = rates - np.diag(rates.sum(axis=1))
one_step = expm(rates.astype(float) * step)

# A patient who arrives waits 3 minutes on average for everybody who is there already
wait = np.arange(states) * 60 / service
now = np.eye(states)[0]  # the desk opens with nobody there
expected = []
for k in range(round(48 / step) + 1):
    expected.append(now @ wait)
    now = now @ one_step

for hour in (1, 2, 4, 8, 24, 48):
    print(f"arriving after {hour:2} hours: {expected[round(hour / step)]:4.1f} minutes of waiting")
print(f"in the long run: {60 * arrivals / service / (service - arrivals):.1f}")
print(f"average over the first 8 hours: {np.trapezoid(expected[: round(8 / step) + 1], dx=step) / 8:.1f}")
