import numpy as np

from by_equations import COVARIANCE, FUNDS, MEAN, least_risk

TARGET = 0.14
rng = np.random.default_rng(1)
print("Suppose the numbers of the committee were exactly true.")
_, best = least_risk(TARGET)
print(f"best mix: earns {MEAN @ best:.1%}, swings {np.sqrt(best @ COVARIANCE @ best):.1%}")

for years in (5, 10, 40):
    promised, true = [], []
    shares = []
    for _ in range(500):
        # What somebody would have seen in this many years, month by month
        months = rng.multivariate_normal(MEAN / 12, COVARIANCE / 12, 12 * years)
        mean, covariance = 12 * months.mean(axis=0), 12 * np.cov(months.T)
        answer = least_risk(TARGET, mean, covariance)
        if answer is None:
            continue
        promised.append(answer[0])
        true.append((MEAN @ answer[1], np.sqrt(answer[1] @ COVARIANCE @ answer[1])))
        shares.append(answer[1])
    earns, swings = np.mean(true, axis=0)
    low, high = np.percentile(np.array(shares)[:, 3], [10, 90])
    print(f"from {years:2} years: promised {TARGET:.0%} and {np.mean(promised):.1%}, in truth {earns:.1%} and {swings:.1%}")
    print(f"   share of {FUNDS[3]} between {low:.0%} and {high:.0%}, no mix found {500 - len(shares)} times")
