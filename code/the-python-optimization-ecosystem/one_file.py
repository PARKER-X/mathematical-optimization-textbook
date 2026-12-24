import os
import tempfile

import highspy
import pulp

shop = pulp.LpProblem("workshop", pulp.LpMinimize)
valves = pulp.LpVariable("valves", 0, cat="Integer")
pumps = pulp.LpVariable("pumps", 0)
shop += -40 * valves - 50 * pumps, "loss"
shop += 2 * valves + pumps <= 99, "machine"
shop += valves + 2 * pumps <= 80, "assembly"

with tempfile.TemporaryDirectory() as folder:
    path = os.path.join(folder, "workshop.mps")
    shop.writeMPS(path)
    print(open(path).read())

    # Engine 1, called by PuLP
    shop.solve(pulp.PULP_CBC_CMD(msg=False))
    print("CBC:  ", valves.value(), pumps.value(), shop.objective.value())

    # Engine 2 never sees PuLP. It reads the file.
    engine = highspy.Highs()
    engine.setOptionValue("output_flag", False)
    engine.readModel(path)
    engine.run()
    print("HiGHS:", *engine.getSolution().col_value,
          engine.getInfo().objective_function_value)
