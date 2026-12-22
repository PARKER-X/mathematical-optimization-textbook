import math
import numpy as np

def dtmc_steady_state(P):
    """Find stationary distribution pi*P = pi, sum(pi) = 1 directly via linear system (works for periodic chains too)."""
    P_arr = np.asarray(P, dtype=float)
    n = P_arr.shape[0]
    A = np.vstack([P_arr.T - np.eye(n), np.ones((1, n))])
    b = np.zeros(n + 1)
    b[-1] = 1.0
    pi, _, _, _ = np.linalg.lstsq(A, b, rcond=None)
    return pi.tolist()

def invert_2x2(M):
    det = M[0][0] * M[1][1] - M[0][1] * M[1][0]
    return [[M[1][1] / det, -M[0][1] / det], [-M[1][0] / det, M[0][0] / det]]

def mmc_metrics(lam, mu, c):
    """Exact M/M/c Erlang-C queuing performance metrics."""
    a = lam / mu
    rho = a / c
    if rho >= 1.0:
        raise ValueError("Unstable queue: utilization rho >= 1.")
    s = sum((a ** k) / math.factorial(k) for k in range(c))
    last = (a ** c) / (math.factorial(c) * (1.0 - rho))
    p_wait = last / (s + last)
    lq = p_wait * rho / (1.0 - rho)
    wq_min = (lq / lam) * 60.0
    return {"rho": rho, "P_wait": p_wait, "Lq": lq, "Wq_min": wq_min}

def mg1_pk(lam, mean_service, cv_sq):
    """Pollaczek-Khinchine M/G/1 queue delay with service-time variance."""
    rho = lam * mean_service
    if rho >= 1.0:
        raise ValueError(f"Unstable M/G/1 queue: utilization rho={rho:.4f} >= 1.")
    lq = (rho ** 2 * (1.0 + cv_sq)) / (2.0 * (1.0 - rho))
    wq_min = (lq / lam) * 60.0
    return rho, lq, wq_min

def mdp_value_iteration(R, P, gamma=0.8, tol=1e-10):
    """Solve discounted MDP via Bellman optimality Value Iteration."""
    n_s, n_a = len(R), len(R[0])
    V = [0.0] * n_s
    while True:
        V_new = [
            max(R[s][a] + gamma * sum(P[s][a][sp] * V[sp] for sp in range(n_s)) for a in range(n_a))
            for s in range(n_s)
        ]
        if max(abs(V_new[s] - V[s]) for s in range(n_s)) < tol:
            pol = [
                max(range(n_a), key=lambda a: R[s][a] + gamma * sum(P[s][a][sp] * V_new[sp] for sp in range(n_s)))
                for s in range(n_s)
            ]
            return V_new, pol
        V = V_new

P_chain = [[0.5, 0.4, 0.1], [0.0, 0.8, 0.2], [0.2, 0.3, 0.5]]
print("DTMC Steady State:", [round(x, 4) for x in dtmc_steady_state(P_chain)])

Q = [[0.4, 0.3], [0.1, 0.6]]
N = invert_2x2([[1.0 - Q[i][j] if i == j else -Q[i][j] for j in range(2)] for i in range(2)])
print("Fundamental Matrix N:", [[round(v, 4) for v in row] for row in N])
print("M/M/3 (lam=20, mu=12):", {k: round(v, 4) for k, v in mmc_metrics(20.0, 12.0, 3).items()})
print("M/G/1 (rho=0.75, Cs^2=4):", tuple(round(v, 4) for v in mg1_pk(18.0, 1.0 / 24.0, 4.0)))

V_opt, pol_opt = mdp_value_iteration(
    R=[[6, 10], [1, 4]],
    P=[[[0.9, 0.1], [0.7, 0.3]], [[0.8, 0.2], [0.2, 0.8]]],
    gamma=0.8
)
print("MDP V*:", [round(v, 4) for v in V_opt], "| Optimal Policy:", pol_opt)
