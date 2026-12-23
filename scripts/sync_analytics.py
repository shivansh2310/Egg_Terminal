"""Maintain the standalone API's vendored analytics during release preparation."""
import argparse
from pathlib import Path
import shutil
import subprocess


def sync(root: Path, api: Path, check: bool):
    if not (api / "api.py").is_file():
        raise SystemExit("Provide the API checkout with --api.")
    canonical = {p.name: p for p in (root / "analytics").glob("*.py")}
    deployed = {p.name: p for p in (api / "analytics").glob("*.py")}
    extra = deployed.keys() - canonical.keys()
    if extra:
        raise SystemExit(f"Review API-only modules before releasing: {sorted(extra)}")
    changed = [src for name, src in canonical.items()
               if name not in deployed or src.read_bytes() != deployed[name].read_bytes()]
    if not changed:
        return
    if check:
        raise SystemExit("Analytics differ: " + ", ".join(src.name for src in changed))
    # Never overwrite independent edits in the API checkout.
    paths = ["analytics/" + src.name for src in changed]
    dirty = subprocess.check_output(["git", "-C", str(api), "status", "--porcelain", "--", *paths])
    if dirty:
        raise SystemExit("Review local API edits before updating the mirror:\n" + dirty.decode())
    for src in changed:
        shutil.copyfile(src, api / "analytics" / src.name)
        print("Updated", src.name)


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--api", type=Path, default=root / "egg_api")
    args = parser.parse_args()
    sync(root, args.api, args.check)
