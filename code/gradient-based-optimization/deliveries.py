import numpy as np

rng = np.random.default_rng(3)
km, kg = rng.uniform(1, 30, 200), rng.uniform(50, 2000, 200)
minutes = 12 + 2.5 * km + 0.01 * kg + rng.normal(0, 4, 200)


def descend(X, y, most=200_000):
    H, b = X.T @ X / len(y), X.T @ y / len(y)
    bends = np.linalg.eigvalsh(H)
    w = np.zeros(X.shape[1])
    for k in range(most):
        slope = H @ w - b
        if np.linalg.norm(slope) < 1e-6:
            break
        w -= slope / bends[-1]  # step = 1 / largest bend
    return w, k + (k == most - 1), bends[-1] / bends[0]


raw = np.column_stack([np.ones(200), km, kg])
w, steps, ratio = descend(raw, minutes)
print(f"km and kg:    ratio of bends {ratio:12,.0f}   steps {steps:7,}")
print(f"  fixed {w[0]:.2f}, per km {w[1]:.3f}, per kg {w[2]:.5f}")

scaled = np.column_stack([np.ones(200), (km - km.mean()) / km.std(),
                          (kg - kg.mean()) / kg.std()])
v, steps, ratio = descend(scaled, minutes)
back = v[1] / km.std(), v[2] / kg.std()
fixed = v[0] - back[0] * km.mean() - back[1] * kg.mean()
print(f"scaled:       ratio of bends {ratio:12,.2f}   steps {steps:7,}")
print(f"  fixed {fixed:.2f}, per km {back[0]:.3f}, per kg {back[1]:.5f}")

w = np.linalg.lstsq(raw, minutes, rcond=None)[0]
print(f"library:\n  fixed {w[0]:.2f}, per km {w[1]:.3f}, per kg {w[2]:.5f}")
