"""Vercel runs this after installing the Python packages. It turns the React code into plain files in frontend/dist."""
import shutil
import subprocess

npm = shutil.which("npm")
if npm is None:
    raise SystemExit("npm was not found, so the React app cannot be built")
for command in (["ci"], ["run", "build"]):
    subprocess.run([npm, *command], cwd="frontend", check=True)
