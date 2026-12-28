#!/usr/bin/env python3
"""Headless QA: validate BIOS manifest against a basic schema, hash a
synthetic frame, print a report. Stdlib only. Exit 0 = all checks pass."""
from __future__ import annotations
import argparse, hashlib, json, sys
from pathlib import Path

REQUIRED_SYSTEM_KEYS = {"system_id", "display_name", "bios_required",
                        "hle_fallback_available", "hle_warning", "accepted_files"}
REQUIRED_FILE_KEYS = {"canonical_name", "region", "size_bytes", "md5", "sha256", "priority"}

def validate_manifest(m: dict) -> list[str]:
    errors = []
    if not isinstance(m.get("version"), (str, int)):
        errors.append("manifest.version must be a string or int")
    systems = m.get("systems")
    if not isinstance(systems, list) or not systems:
        return errors + ["manifest.systems must be a non-empty list"]
    seen = set()
    for s in systems:
        missing = REQUIRED_SYSTEM_KEYS - set(s)
        if missing:
            errors.append(f"system {s.get('system_id', '?')}: missing keys {sorted(missing)}")
        if s.get("system_id") in seen:
            errors.append(f"duplicate system_id: {s.get('system_id')}")
        seen.add(s.get("system_id"))
        for f in s.get("accepted_files", []):
            miss = REQUIRED_FILE_KEYS - set(f)
            if miss:
                errors.append(f"{s.get('system_id')}/{f.get('canonical_name', '?')}: missing {sorted(miss)}")
            for key, length in (("md5", 32), ("sha256", 64)):
                v = f.get(key)
                if v is not None and not (isinstance(v, str) and len(v) == length
                                          and all(c in "0123456789abcdef" for c in v.lower())):
                    errors.append(f"{s.get('system_id')}/{f.get('canonical_name')}: invalid {key}")
    return errors

def synthetic_frame(width: int = 320, height: int = 240) -> bytes:
    """Deterministic RGB565 test pattern (gradient + checkerboard)."""
    out = bytearray()
    for y in range(height):
        for x in range(width):
            r, g, b = x * 31 // max(width - 1, 1), y * 63 // max(height - 1, 1), ((x // 16 + y // 16) % 2) * 31
            out += ((r << 11) | (g << 5) | b).to_bytes(2, "little")
    return bytes(out)

def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--manifest", help="Path to bios_manifest.json")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args(argv)
    here = Path(__file__).resolve()
    candidates = [Path(args.manifest)] if args.manifest else [
        here.parents[2] / "schemas" / "bios_manifest.json",
        here.parents[2] / "services" / "python-backend" / "app" / "data" / "bios_manifest.json"]
    mpath = next((c for c in candidates if c.exists()), None)
    if not mpath:
        print("error: bios_manifest.json not found; pass --manifest", file=sys.stderr); return 2
    manifest = json.loads(mpath.read_text(encoding="utf-8"))
    errors = validate_manifest(manifest)
    frame = synthetic_frame()
    report = {"manifest": str(mpath), "manifest_version": manifest.get("version"),
              "systems": len(manifest.get("systems", [])),
              "manifest_errors": errors,
              "synthetic_frame": {"width": 320, "height": 240, "bytes": len(frame),
                                  "sha256": hashlib.sha256(frame).hexdigest()},
              "status": "pass" if not errors else "fail"}
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print(f"manifest: {report['manifest']} (v{report['manifest_version']}, {report['systems']} systems)")
        print(f"synthetic frame sha256: {report['synthetic_frame']['sha256']}")
        for e in errors:
            print(f"ERROR: {e}")
        print(f"QA: {report['status'].upper()}")
    return 0 if not errors else 1

if __name__ == "__main__":
    raise SystemExit(main())
