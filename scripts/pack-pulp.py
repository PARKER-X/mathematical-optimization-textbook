"""Packs PuLP for readers' browsers, without the solver programs in it: 0.1 MB instead of 16. Run by "npm run code"."""

import sys
import zipfile
from importlib.metadata import distribution
from pathlib import Path

target = Path(sys.argv[1])
pulp = distribution("pulp")
wanted = {
    str(file).replace("\\", "/"): pulp.locate_file(file)
    for file in pulp.files
    if file.match("pulp/*.py") or file.match("pulp/apis/*.py") or file.name in ("METADATA", "LICENSE")
}
wanted["pulp_highs.py"] = Path("src/lib/python/pulp_highs.py")
contents = {name: Path(file).read_bytes().replace(b"\r\n", b"\n") for name, file in sorted(wanted.items())}

if pulp.version not in target.name:
    sys.exit(f"The installed PuLP is {pulp.version}. Change PULP_ARCHIVE in src/lib/python/session.ts to match.")
if target.exists():
    with zipfile.ZipFile(target) as archive:
        if {name: archive.read(name) for name in archive.namelist()} == contents:
            sys.exit()

target.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for name, content in contents.items():
        # A fixed date, so the same files always give the same archive
        archive.writestr(zipfile.ZipInfo(name, (2020, 1, 1, 0, 0, 0)), content, zipfile.ZIP_DEFLATED)
print(f"packed  {target}")
