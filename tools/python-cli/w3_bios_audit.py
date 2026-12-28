#!/usr/bin/env python3
"""Audit a folder (recursively) against the BIOS manifest. Stdlib only.
BYOB: hashes local user files only; never downloads/uploads BIOS binaries.
Exit code: 0 = at least one verified and none corrupted; 1 = corrupted/unknown
candidates found or nothing verified; 2 = usage/manifest error."""
from __future__ import annotations
import argparse, hashlib, json, sys
from pathlib import Path

def hash_file(p: Path) -> tuple[str, str, int]:
    md5, sha, size = hashlib.md5(), hashlib.sha256(), 0
    with p.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            md5.update(chunk); sha.update(chunk); size += len(chunk)
    return md5.hexdigest(), sha.hexdigest(), size

def default_manifest() -> Path | None:
    here = Path(__file__).resolve()
    for cand in (here.parents[2] / "schemas" / "bios_manifest.json",
                 here.parents[2] / "services" / "python-backend" / "app" / "data" / "bios_manifest.json"):
        if cand.exists():
            return cand
    return None

def audit(folder: Path, manifest: dict) -> list[dict]:
    by_name: dict[str, tuple[dict, dict]] = {}
    for system in manifest.get("systems", []):
        for f in system.get("accepted_files", []):
            by_name[f["canonical_name"].lower()] = (system, f)
    results = []
    for p in sorted(folder.rglob("*")):
        if not p.is_file() or p.name.lower() not in by_name:
            continue
        system, ref = by_name[p.name.lower()]
        md5, sha, size = hash_file(p)
        if ref.get("size_bytes") is not None and size != ref["size_bytes"]:
            status = "size_mismatch"
        elif not ref.get("md5") and not ref.get("sha256"):
            status = "unverifiable_no_reference_hash"
        elif (not ref.get("md5") or md5 == ref["md5"].lower()) and \
             (not ref.get("sha256") or sha == ref["sha256"].lower()):
            status = "verified"
        else:
            status = "corrupted_or_unknown"
        results.append({"path": str(p), "filename": p.name, "system_id": system["system_id"],
                        "canonical_name": ref["canonical_name"], "region": ref.get("region"),
                        "size_bytes": size, "md5": md5, "sha256": sha, "status": status})
    return results

def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("folder", help="Folder to audit recursively")
    ap.add_argument("--manifest", help="Path to bios_manifest.json")
    ap.add_argument("--json", action="store_true", help="Emit JSON report")
    args = ap.parse_args(argv)
    folder = Path(args.folder)
    if not folder.is_dir():
        print(f"error: not a directory: {folder}", file=sys.stderr); return 2
    mpath = Path(args.manifest) if args.manifest else default_manifest()
    if not mpath or not mpath.exists():
        print("error: bios_manifest.json not found; pass --manifest", file=sys.stderr); return 2
    manifest = json.loads(mpath.read_text(encoding="utf-8"))
    results = audit(folder, manifest)
    summary = {s: sum(1 for r in results if r["status"] == s)
               for s in sorted({r["status"] for r in results})}
    if args.json:
        print(json.dumps({"manifest_version": manifest.get("version"),
                          "results": results, "summary": summary}, indent=2))
    else:
        for r in results:
            print(f"[{r['status']}] {r['path']} ({r['system_id']}, {r['size_bytes']} bytes, md5={r['md5']})")
        print(f"summary: {summary or 'no BIOS candidates found'}")
    bad = any(r["status"] in ("corrupted_or_unknown", "size_mismatch") for r in results)
    return 0 if results and not bad and summary.get("verified", 0) > 0 else 1

if __name__ == "__main__":
    raise SystemExit(main())
