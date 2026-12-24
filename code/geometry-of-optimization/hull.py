import numpy as np
from scipy.spatial import ConvexHull, HalfspaceIntersection

# From limits to corners. SciPy wants rows (a, -b) for a x - b <= 0,
# and one point that is strictly inside.
a = np.vstack([-np.eye(3), np.eye(3), np.ones(3)])
b = np.array([0, 0, 0, 4, 4, 4, 9])
region = HalfspaceIntersection(np.column_stack([a, -b]), np.ones(3))
points = np.unique(region.intersections.round(9), axis=0)
print(len(points), "corners, volume", round(ConvexHull(points).volume, 2))

# From points to corners: which of 1,000 random plans are extreme?
rng = np.random.default_rng(0)
for dimension in (2, 3, 6):
    plans = rng.random((1000, dimension))
    print(dimension, "products:", len(ConvexHull(plans).vertices),
          "of 1000 plans are corners of the hull")
