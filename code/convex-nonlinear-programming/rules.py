import ast

import cvxpy as cp

# name: (its own bend, is it rising? "sign" = only where the inside is positive)
KNOWN = {"square": ("convex", "sign"), "exp": ("convex", True),
         "norm": ("convex", "sign"), "inv_pos": ("convex", False),
         "sqrt": ("concave", True), "log": ("concave", True)}
FLIP = {"convex": "concave", "concave": "convex"}


def bend(node):
    """The bend of a formula, and whether it is surely not negative."""
    if isinstance(node, ast.Constant):
        return "straight", node.value >= 0
    if isinstance(node, ast.Name):
        return "straight", False
    if isinstance(node, ast.BinOp) and isinstance(node.op, ast.Add):
        (a, plus_a), (b, plus_b) = bend(node.left), bend(node.right)
        kinds = {a, b} - {"straight"}
        kind = kinds.pop() if len(kinds) == 1 else "unknown" if kinds else a
        return kind, plus_a and plus_b
    if isinstance(node, ast.Call):
        own, rising = KNOWN[node.func.id]
        inside = [bend(part) for part in node.args]
        kinds = {kind for kind, _ in inside} - {"straight"}
        plus = all(sure for _, sure in inside)
        if rising == "sign":
            rising = True if plus else None
        wanted = {True: own, False: FLIP[own], None: "nothing"}[rising]
        return own if kinds <= {wanted} else "unknown", node.func.id != "log"
    return "unknown", False


x = cp.Variable()
names = {"x": x, "norm": lambda *parts: cp.norm(cp.hstack(parts)),
         **{name: getattr(cp, name) for name in KNOWN if name != "norm"}}
for text in ("square(x)", "sqrt(1 + square(x))", "norm(1, x)", "exp(square(x))",
             "square(x + exp(x))", "square(1 + exp(x))", "inv_pos(sqrt(x))",
             "log(x) + sqrt(x)", "log(x) + exp(x)", "x * x"):
    ours, _ = bend(ast.parse(text, mode="eval").body)
    theirs = eval(text, names)
    curvature = ("straight" if theirs.is_affine() else "convex"
                 if theirs.is_convex() else "concave" if theirs.is_concave()
                 else "unknown")
    print(f"{text:22} {ours:9} CVXPY says {curvature}")
