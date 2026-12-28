from __future__ import annotations
from app.models.schemas import DiagnoseRequest, DiagnoseResponse
from app.services.hash_matcher import load_manifest

class CompatAdvisor:
    """Rule-based diagnosis from bios_status/core/fps. No ML claims."""
    def diagnose(self, req: DiagnoseRequest) -> DiagnoseResponse:
        findings: list[str] = []
        recs: list[str] = []
        severity = "ok"
        manifest = load_manifest()
        system = next((s for s in manifest.systems if s.system_id == req.system_id), None)
        if system is None:
            return DiagnoseResponse(severity="error",
                findings=[f"Unknown system_id: {req.system_id}"],
                recommendations=["Use a system_id from GET /api/v1/bios/manifest."])
        if system.bios_required and req.bios_status == "missing":
            severity = "error"
            names = ", ".join(f.canonical_name for f in system.accepted_files) or "BIOS"
            findings.append(f"{system.display_name} requires a user-supplied BIOS ({names}); none imported.")
            recs.append("Import your own BIOS dump (BYOB) in BiosManager; the app never ships or downloads BIOS files.")
            if system.hle_fallback_available:
                recs.append("HLE fallback is available but may reduce compatibility: " + (system.hle_warning or ""))
        elif req.bios_status == "corrupted_or_unknown":
            severity = "error"
            findings.append("Imported BIOS hash does not match the manifest.")
            recs.append("Re-dump from your own console and re-validate by hash; do not download BIOS files.")
        elif req.bios_status == "hle" and system.hle_warning:
            severity = "warning"
            findings.append("Running with HLE fallback.")
            recs.append(system.hle_warning)
        if not req.core:
            if severity == "ok": severity = "warning"
            findings.append("No emulator core selected/reported.")
            recs.append("Select a core for this system in Settings.")
        if req.fps is not None:
            if req.fps < 20:
                severity = "error" if severity != "error" else severity
                findings.append(f"Very low FPS reported: {req.fps}.")
                recs.append("Lower internal resolution/shader cost, enable frame skip, or check thermal throttling.")
            elif req.fps < 50:
                if severity == "ok": severity = "warning"
                findings.append(f"Below-target FPS reported: {req.fps}.")
                recs.append("Try a lighter shader preset or lower internal resolution.")
        if req.error_message:
            findings.append(f"Reported error: {req.error_message}")
        if not findings:
            findings.append("No problems detected from the reported state.")
        return DiagnoseResponse(severity=severity, findings=findings, recommendations=recs)
