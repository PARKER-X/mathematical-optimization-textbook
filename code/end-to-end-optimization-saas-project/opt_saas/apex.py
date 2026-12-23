"""The order of the Apex workshop: valves and pumps, 100 machining hours and 80 assembly hours."""

APEX = {
    "available_hours": {"machining": 100, "assembly": 80},
    "products": {
        "valve": {"profit": 40, "hours": {"machining": 2, "assembly": 1}},
        "pump": {"profit": 50, "hours": {"machining": 1, "assembly": 2}},
    },
}
