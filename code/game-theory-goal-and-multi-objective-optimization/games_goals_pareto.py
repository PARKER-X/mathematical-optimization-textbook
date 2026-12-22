def solve_2x2_zero_sum(A):
    """Exact 2x2 zero-sum game solver (saddle point check + mixed Nash equilibrium)."""
    a11, a12 = A[0]
    a21, a22 = A[1]
    maximin = max(min(A[0]), min(A[1]))
    minimax = min(max(a11, a21), max(a12, a22))
    if maximin == minimax:
        return "Pure Saddle Point", None, None, float(maximin)
    denom = (a11 + a22) - (a12 + a21)
    p1 = (a22 - a21) / denom
    q1 = (a22 - a12) / denom
    v = (a11 * a22 - a12 * a21) / denom
    return "Mixed Nash Equilibrium", (p1, 1.0 - p1), (q1, 1.0 - q1), v

def pareto_nonconvex_demo(options):
    """Demonstrate Weighted-Sum missing nonconvex Pareto points vs. epsilon-constraint."""
    ws_winners = set()
    for step in range(101):
        w = step / 100.0
        best = min(options, key=lambda k: w * options[k][0] + (1.0 - w) * options[k][1])
        ws_winners.add(best)

    eps_winners = set()
    for eps in [12, 20, 35]:
        feasible = [k for k, (f1, _) in options.items() if f1 <= eps]
        if feasible:
            eps_winners.add(min(feasible, key=lambda k: options[k][1]))
    return sorted(ws_winners), sorted(eps_winners)

def decision_analysis_evpi_evsi(priors, payoffs, likelihoods):
    """Compute prior EMV, EVPI, Bayesian posteriors, and EVSI."""
    emv = {d: sum(priors[s] * payoffs[d][s] for s in priors) for d in payoffs}
    best_d = max(emv, key=emv.get)
    best_emv = emv[best_d]
    evwpi = sum(priors[s] * max(payoffs[d][s] for d in payoffs) for s in priors)
    evpi = evwpi - best_emv

    evwsi = 0.0
    posteriors = {}
    for sig, lik in likelihoods.items():
        p_sig = sum(priors[s] * lik[s] for s in priors)
        post = {s: (priors[s] * lik[s]) / p_sig for s in priors}
        posteriors[sig] = post
        best_post_emv = max(sum(post[s] * payoffs[d][s] for s in priors) for d in payoffs)
        evwsi += p_sig * best_post_emv
    return best_d, best_emv, evpi, evwsi - best_emv, posteriors

mode, p_star, q_star, val = solve_2x2_zero_sum([[4, 1], [2, 5]])
print(f"Game: {mode} | p*={p_star} | q*={[round(x, 4) for x in q_star]} | v*={val}")

opts = {"A": (10, 100), "B": (18, 82), "C": (30, 40), "D": (22, 90)}
ws, eps = pareto_nonconvex_demo(opts)
print("Weighted-Sum Winners:", ws, "| Epsilon-Constraint Winners:", eps)

best_d, emv0, evpi, evsi, _ = decision_analysis_evpi_evsi(
    priors={"Boom": 0.4, "Bust": 0.6},
    payoffs={"Expand": {"Boom": 200, "Bust": -80}, "StatusQuo": {"Boom": 90, "Bust": 30}},
    likelihoods={"Favorable": {"Boom": 0.80, "Bust": 0.25}, "Unfavorable": {"Boom": 0.20, "Bust": 0.75}}
)
print(f"Best Prior Action: {best_d} (EMV={emv0}) | EVPI={evpi:.2f} | EVSI={evsi:.2f}")
