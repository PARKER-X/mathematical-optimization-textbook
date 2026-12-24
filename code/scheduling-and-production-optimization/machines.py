def list_schedule(lengths, machines, before=None):
    """A free machine takes the first job in the list that may start."""
    before = before or {}
    free, end, todo, now = [0] * machines, {}, list(lengths), 0
    while todo:
        for m in range(machines):
            ready = [j for j in todo
                     if all(end.get(i, 1e9) <= now for i in before.get(j, []))]
            if free[m] <= now and ready:
                end[ready[0]] = free[m] = now + lengths[ready[0]]
                todo.remove(ready[0])
        now += 1
    return max(end.values())


jobs = dict(enumerate([3, 3, 3, 4, 4, 5, 5]))
print("any order:", list_schedule(jobs, 3))
longest_first = dict(sorted(jobs.items(), key=lambda job: -job[1]))
print("longest first:", list_schedule(longest_first, 3), "best: 9")

tasks = dict(enumerate([3, 2, 2, 2, 4, 4, 4, 4, 9], start=1))
before = {9: [1], 5: [4], 6: [4], 7: [4], 8: [4]}
print("three people:", list_schedule(tasks, 3, before))
print("four people:", list_schedule(tasks, 4, before))
quick = {task: length - 1 for task, length in tasks.items()}
print("three people, every task shorter:", list_schedule(quick, 3, before))
