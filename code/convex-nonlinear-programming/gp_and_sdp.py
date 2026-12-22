import cvxpy as cp
import numpy as np

# 1. Geometric Program via convex log-exp transform (y1=ln(w), y2=ln(h))
y = cp.Variable(2)
log_obj = cp.log_sum_exp(cp.hstack([y[0] + np.log(2.0), y[1] + np.log(8.0)]))
gp_prob = cp.Problem(cp.Minimize(log_obj), [np.log(4.0) - y[0] - y[1] <= 0])
assert gp_prob.is_dcp()
gp_prob.solve()
w_star, h_star = np.exp(y.value)
print(f"GP:  w*={w_star:.4f}, h*={h_star:.4f}, cost={np.exp(gp_prob.value):.4f}")

# 2. Semidefinite Program (SDP): min 4*x1 + x2 s.t. [[x1, 2], [2, x2]] >> 0
x1, x2 = cp.Variable(), cp.Variable()
X = cp.bmat([[x1, 2.0], [2.0, x2]])
sdp_prob = cp.Problem(cp.Minimize(4 * x1 + x2), [X >> 0])
assert sdp_prob.is_dcp()
sdp_prob.solve()
eigvals = np.linalg.eigvalsh(X.value)
print(f"SDP: x*=({x1.value:.4f}, {x2.value:.4f}), opt={sdp_prob.value:.4f}, eigvals={np.round(eigvals, 4)}")
