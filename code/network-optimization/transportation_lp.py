def solve_transportation_vam_modi(costs, supply, demand):
    """Exact pure-Python Transportation solver using VAM + MODI + Stepping-Stone."""
    m, n = len(supply), len(demand)
    if sum(supply) != sum(demand):
        raise ValueError("Balance supply and demand with a dummy row/col first.")
    s, d = supply[:], demand[:]
    alloc = [[0] * n for _ in range(m)]
    active_r, active_c = [True] * m, [True] * n
    basis = []

    # 1. Vogel's Approximation Method (VAM)
    while any(active_r) and any(active_c):
        r_pen = {}
        for i in range(m):
            if active_r[i]:
                vals = sorted(costs[i][j] for j in range(n) if active_c[j])
                r_pen[i] = (vals[1] - vals[0]) if len(vals) >= 2 else vals[0]
        c_pen = {}
        for j in range(n):
            if active_c[j]:
                vals = sorted(costs[i][j] for i in range(m) if active_r[i])
                c_pen[j] = (vals[1] - vals[0]) if len(vals) >= 2 else vals[0]

        best_r = max(r_pen.items(), key=lambda x: x[1])
        best_c = max(c_pen.items(), key=lambda x: x[1])
        if best_r[1] >= best_c[1]:
            i = best_r[0]
            j = min((jj for jj in range(n) if active_c[jj]), key=lambda jj: costs[i][jj])
        else:
            j = best_c[0]
            i = min((ii for ii in range(m) if active_r[ii]), key=lambda ii: costs[ii][j])

        qty = min(s[i], d[j])
        alloc[i][j] = qty
        basis.append((i, j))
        s[i] -= qty
        d[j] -= qty
        if s[i] == 0 and d[j] == 0:
            if sum(active_r) > 1:
                active_r[i] = False
            else:
                active_c[j] = False
        elif s[i] == 0:
            active_r[i] = False
        else:
            active_c[j] = False

    def total_cost():
        return sum(alloc[i][j] * costs[i][j] for i in range(m) for j in range(n))

    def find_cycle(start):
        bset = set(basis)
        def dfs(curr, path, horiz):
            r, c = curr
            if len(path) >= 4 and ((horiz and r == start[0]) or (not horiz and c == start[1])):
                return path
            candidates = (
                [(r, nc) for nc in range(n) if nc != c and (r, nc) in bset]
                if horiz else
                [(nr, c) for nr in range(m) if nr != r and (nr, c) in bset]
            )
            for nxt in candidates:
                if nxt not in path:
                    res = dfs(nxt, path + [nxt], not horiz)
                    if res is not None:
                        return res
            return None
        return dfs(start, [start], True) or dfs(start, [start], False)

    vam_cost = total_cost()

    # 2. MODI dual pricing & Stepping-Stone pivots
    pivots = 0
    while True:
        u, v = [None] * m, [None] * n
        u[0] = 0
        while None in u or None in v:
            for i, j in basis:
                if u[i] is not None and v[j] is None:
                    v[j] = costs[i][j] - u[i]
                elif v[j] is not None and u[i] is None:
                    u[i] = costs[i][j] - v[j]

        entering, best_rc = None, 0
        for i in range(m):
            for j in range(n):
                if (i, j) not in basis:
                    rc = costs[i][j] - u[i] - v[j]
                    if rc < best_rc:
                        best_rc = rc
                        entering = (i, j)
        if entering is None:
            break

        cycle = find_cycle(entering)
        minus_cells = [cycle[k] for k in range(1, len(cycle), 2)]
        theta = min(alloc[i][j] for i, j in minus_cells)
        leaving = min(minus_cells, key=lambda cell: alloc[cell[0]][cell[1]])
        for k, (i, j) in enumerate(cycle):
            alloc[i][j] += theta if k % 2 == 0 else -theta
        basis.append(entering)
        basis.remove(leaving)
        pivots += 1

    return vam_cost, total_cost(), pivots, alloc

costs = [[19, 30, 50, 10], [70, 30, 40, 60], [40, 8, 70, 20]]
vam_c, opt_c, pivs, plan = solve_transportation_vam_modi(costs, [7, 9, 18], [5, 8, 7, 14])
print(f"VAM Cost: {vam_c} -> Optimal Cost after {pivs} MODI pivot(s): {opt_c}")
for row in plan:
    print(" ", row)
