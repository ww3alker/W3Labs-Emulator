#!/usr/bin/env python3
"""Compress a disc image to CHD via chdman (MAME) if present in PATH. Stdlib only.
Honest: without chdman it fails with instructions; --dry-run only prints the command."""
from __future__ import annotations
import argparse, shutil, subprocess, sys
from pathlib import Path

def build_command(chdman: str, src: Path, dst: Path, media: str) -> list[str]:
    sub = {"cd": "createcd", "dvd": "createdvd", "hd": "createhd"}[media]
    return [chdman, sub, "-i", str(src), "-o", str(dst)]

def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("input"); ap.add_argument("output")
    ap.add_argument("--media", choices=["cd", "dvd", "hd"], default="cd")
    ap.add_argument("--dry-run", action="store_true", help="Print command, run nothing")
    args = ap.parse_args(argv)
    chdman = shutil.which("chdman") or "chdman"
    cmd = build_command(chdman, Path(args.input), Path(args.output), args.media)
    if args.dry_run:
        print(" ".join(cmd)); return 0
    if not shutil.which("chdman"):
        print("error: chdman not found in PATH. Install MAME tools (e.g. `apt install mame-tools`, "
              "or get chdman from the MAME release) and retry. Nothing was compressed.",
              file=sys.stderr)
        return 2
    if not Path(args.input).exists():
        print(f"error: input not found: {args.input}", file=sys.stderr); return 2
    return subprocess.run(cmd).returncode

if __name__ == "__main__":
    raise SystemExit(main())
