import hashlib, json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from w3_patcher import apply_ips, detect_format
from w3_headless_qa import validate_manifest, synthetic_frame

CLI = Path(__file__).resolve().parents[1]

def make_ips():
    # offset 2, normal record "XY"; offset 6, RLE 3x 0xFF; EOF + truncate to 10
    return (b"PATCH" + (2).to_bytes(3, "big") + (2).to_bytes(2, "big") + b"XY"
            + (6).to_bytes(3, "big") + (0).to_bytes(2, "big") + (3).to_bytes(2, "big") + b"\xff"
            + b"EOF" + (10).to_bytes(3, "big"))

def test_ips_normal_rle_truncate():
    out = apply_ips(b"0123456789ABCDEF", make_ips())
    assert out == b"01XY45\xff\xff\xff9"
    assert detect_format(make_ips()) == "ips"
    assert detect_format(b"UPS1....") == "ups"

def test_qa_manifest_and_frame():
    m = json.loads((CLI.parents[1] / "services/python-backend/app/data/bios_manifest.json")
                   .read_text(encoding="utf-8"))
    assert validate_manifest(m) == []
    assert len(synthetic_frame()) == 320 * 240 * 2

def test_audit_synthetic(tmp_path=None):
    import tempfile
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        content = b"W3-TEST-BIOS" * 100
        (td / "scph5501.bin").write_bytes(content)
        manifest = {"version": "test", "systems": [{
            "system_id": "ps1", "display_name": "PlayStation", "bios_required": True,
            "hle_fallback_available": True, "hle_warning": None,
            "accepted_files": [{"canonical_name": "scph5501.bin", "region": "NTSC-U",
                "size_bytes": len(content), "md5": hashlib.md5(content).hexdigest(),
                "sha256": hashlib.sha256(content).hexdigest(), "priority": 1}]}]}
        mpath = td / "manifest.json"; mpath.write_text(json.dumps(manifest))
        r = subprocess.run([sys.executable, str(CLI / "w3_bios_audit.py"), str(td),
                            "--manifest", str(mpath), "--json"],
                           capture_output=True, text=True)
        assert r.returncode == 0, r.stdout + r.stderr
        assert json.loads(r.stdout)["results"][0]["status"] == "verified"

if __name__ == "__main__":
    test_ips_normal_rle_truncate(); test_qa_manifest_and_frame(); test_audit_synthetic()
    print("CLI self-test: OK")
