# Not run: needs Linux. The solver gets a fixed amount of memory.
import resource
import subprocess

GIGABYTE = 1024**3


def start(command, gigabytes):
    """Like Popen in worker.py, but asking for more memory than this fails."""
    limit = int(gigabytes * GIGABYTE)
    return subprocess.Popen(
        command, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True,
        preexec_fn=lambda: resource.setrlimit(resource.RLIMIT_AS, (limit, limit)),
    )


def largest_use():
    """Kilobytes of the largest solver so far, for your own records."""
    return resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss
