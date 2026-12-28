from __future__ import annotations
import json
from pathlib import Path
from app.models.schemas import BiosManifest, BiosValidateRequest, BiosValidationResult, LibraryItem, LibraryMatch

_EMBEDDED = Path(__file__).resolve().parent.parent / "data" / "bios_manifest.json"
_SHARED = Path(__file__).resolve().parents[4] / "schemas" / "bios_manifest.json"

def load_manifest() -> BiosManifest:
    """Prefer shared ../../schemas/bios_manifest.json (relative to backend root), else embedded copy."""
    for p in (_SHARED, _EMBEDDED):
        if p.exists():
            return BiosManifest.model_validate(json.loads(p.read_text(encoding="utf-8")))
    raise FileNotFoundError("bios_manifest.json not found")

class HashMatcher:
    def __init__(self, manifest: BiosManifest | None = None):
        self.manifest = manifest or load_manifest()

    def validate_bios(self, req: BiosValidateRequest) -> BiosValidationResult:
        name = req.filename.replace("\\", "/").rsplit("/", 1)[-1].lower()
        for system in self.manifest.systems:
            for f in system.accepted_files:
                if f.canonical_name.lower() != name:
                    continue
                if f.size_bytes is not None and req.size_bytes != f.size_bytes:
                    return BiosValidationResult(status="size_mismatch", system_id=system.system_id,
                        canonical_name=f.canonical_name, region=f.region,
                        message=f"Expected {f.size_bytes} bytes, got {req.size_bytes}. Re-dump from your own console.")
                if not f.md5 and not f.sha256:
                    return BiosValidationResult(status="unverifiable_no_reference_hash", system_id=system.system_id,
                        canonical_name=f.canonical_name, region=f.region,
                        message="No reference hash in manifest for this file; size/name only. Hash not invented.")
                md5_ok = f.md5 is None or (req.md5 or "").lower() == f.md5.lower()
                sha_ok = f.sha256 is None or (req.sha256 or "").lower() == f.sha256.lower()
                # At least one provided hash must match a known reference.
                provided = bool(req.md5 and f.md5) or bool(req.sha256 and f.sha256)
                if provided and md5_ok and sha_ok:
                    return BiosValidationResult(status="verified", system_id=system.system_id,
                        canonical_name=f.canonical_name, region=f.region, message="Hash matches manifest.")
                return BiosValidationResult(status="corrupted_or_unknown", system_id=system.system_id,
                    canonical_name=f.canonical_name, region=f.region,
                    message="Hash does not match manifest; file may be corrupted or a different revision.")
        return BiosValidationResult(status="unknown_file", message="Filename not in BIOS manifest.")

    @staticmethod
    def match_library(items: list[LibraryItem], references: list[LibraryItem]) -> list[LibraryMatch]:
        by_hash: dict[str, LibraryItem] = {}
        by_name: dict[str, LibraryItem] = {}
        for r in references:
            by_name[r.filename.lower()] = r
            for h in (r.sha256, r.md5, r.crc32):
                if h: by_hash[h.lower()] = r
        out = []
        for it in items:
            hit = None
            for h in (it.sha256, it.md5, it.crc32):
                if h and h.lower() in by_hash:
                    hit = by_hash[h.lower()]; break
            if hit:
                out.append(LibraryMatch(filename=it.filename, status="verified", matched_name=hit.filename,
                    message="Hash matches reference (DAT) entry."))
            elif it.filename.lower() in by_name:
                out.append(LibraryMatch(filename=it.filename, status="corrupted_or_unknown",
                    matched_name=by_name[it.filename.lower()].filename,
                    message="Name matches a reference but hash does not; possibly corrupted/modified."))
            else:
                out.append(LibraryMatch(filename=it.filename, status="unknown",
                    message="No reference entry; cannot verify."))
        return out
