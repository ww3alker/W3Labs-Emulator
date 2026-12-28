import base64
from fastapi.testclient import TestClient
from app.main import app
from app.parsers.dat_parser import parse_dat

client = TestClient(app)
PS1 = {"filename": "scph5501.bin", "size_bytes": 524288,
       "md5": "490f666e1afb15b7362b406ed1cea246",
       "sha256": "11052b6499e466bbf0a709b1f9cb6834a9418e66680387912451e971cf8a1fef"}

def test_health_and_manifest():
    assert client.get("/health").json()["status"] == "ok"
    m = client.get("/api/v1/bios/manifest").json()
    assert isinstance(m["version"], str) and m["version"]
    ps1 = next(s for s in m["systems"] if s["system_id"] == "ps1")
    assert ps1["accepted_files"][0]["md5"] == PS1["md5"]
    psp = next(s for s in m["systems"] if s["system_id"] == "psp")
    assert psp["bios_required"] is False

def test_bios_validate_verified_and_corrupted():
    assert client.post("/api/v1/bios/validate", json=PS1).json()["status"] == "verified"
    bad = dict(PS1, md5="0"*32, sha256="0"*64)
    assert client.post("/api/v1/bios/validate", json=bad).json()["status"] == "corrupted_or_unknown"
    small = dict(PS1, size_bytes=10)
    assert client.post("/api/v1/bios/validate", json=small).json()["status"] == "size_mismatch"

def test_library_match():
    ref = {"filename": "Game (USA).bin", "size_bytes": 4, "md5": "a"*32}
    r = client.post("/api/v1/library/match", json={
        "items": [ref, {"filename": "Game (USA).bin", "size_bytes": 4, "md5": "b"*32},
                  {"filename": "Other.bin", "size_bytes": 1}],
        "references": [ref]}).json()["matches"]
    assert [x["status"] for x in r] == ["verified", "corrupted_or_unknown", "unknown"]

def test_sync_etag_conflict():
    uid = "test-game-uid"
    body = {"slot": 0, "data_base64": base64.b64encode(b"save-v1").decode(), "device_id": "phone"}
    r1 = client.put(f"/api/v1/sync/saves/{uid}", json=body)
    assert r1.status_code == 200
    etag = r1.headers["etag"]
    # Blind overwrite -> 409
    assert client.put(f"/api/v1/sync/saves/{uid}", json=body).status_code == 409
    # Stale If-Match -> 409
    assert client.put(f"/api/v1/sync/saves/{uid}", json=body,
                      headers={"If-Match": '"stale"'}).status_code == 409
    # Correct If-Match -> 200, new ETag
    body2 = dict(body, data_base64=base64.b64encode(b"save-v2").decode())
    r2 = client.put(f"/api/v1/sync/saves/{uid}", json=body2, headers={"If-Match": etag})
    assert r2.status_code == 200 and r2.headers["etag"] != etag
    got = client.get(f"/api/v1/sync/saves/{uid}", params={"slot": 0})
    assert got.status_code == 200 and got.json()["etag"] == r2.headers["etag"]
    assert client.get("/api/v1/sync/saves/nope").status_code == 404

def test_diagnose_missing_bios():
    r = client.post("/api/v1/ai/diagnose", json={
        "system_id": "ps1", "core": "pcsx-rearmed", "bios_status": "missing", "fps": 60}).json()
    assert r["severity"] == "error"
    assert any("BIOS" in f for f in r["findings"])
    ok = client.post("/api/v1/ai/diagnose", json={
        "system_id": "psp", "core": "ppsspp", "bios_status": "not_required", "fps": 60}).json()
    assert ok["severity"] == "ok"

def test_ocr_adapter_honest():
    r = client.post("/api/v1/ai/ocr-translate", json={"text_hint": "こんにちは"}).json()
    assert r["is_local_adapter"] is True and r["translated_text"] == "こんにちは"
    empty = client.post("/api/v1/ai/ocr-translate", json={}).json()
    assert empty["translated_text"] == "" and "nothing was fabricated" in empty["note"]

def test_dat_parser():
    xml = """<?xml version="1.0"?><datafile><game name="Game (USA)">
      <rom name="Game (USA).bin" size="524288" crc="deadbeef" md5="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" sha256="bbbb"/>
      </game></datafile>"""
    entries = parse_dat(xml)
    assert len(entries) == 1
    assert entries[0].rom_name == "Game (USA).bin" and entries[0].size_bytes == 524288
    assert entries[0].crc32 == "deadbeef"

def test_ai_chat_sem_chave_503(monkeypatch):
    monkeypatch.delenv("UNOROUTER_API_KEY", raising=False)
    r = client.post("/api/v1/ai/chat", json={
        "messages": [{"role": "user", "content": "oi"}]})
    assert r.status_code == 503
    assert "UNOROUTER_API_KEY" in r.json()["detail"]

def test_ai_chat_mock_free_auto(monkeypatch):
    import io, json as _json
    from app.services import unorouter
    monkeypatch.setenv("UNOROUTER_API_KEY", "chave-de-teste")
    seen = {}
    class Resp(io.BytesIO):
        def __enter__(self): return self
        def __exit__(self, *a): self.close()
    def fake_urlopen(req, timeout=None):
        seen["url"] = req.full_url
        seen["body"] = _json.loads(req.data)
        if seen["body"]["stream"]:
            return Resp(b'data: {"choices":[{"delta":{"content":"Oi"}}]}\n\ndata: [DONE]\n\n')
        return Resp(_json.dumps(
            {"choices": [{"message": {"content": "pong"}}]}).encode())
    monkeypatch.setattr(unorouter.urllib.request, "urlopen", fake_urlopen)
    r = client.post("/api/v1/ai/chat", json={
        "messages": [{"role": "user", "content": "oi"}]})
    assert r.status_code == 200
    assert r.json() == {"content": "pong", "model": "free-auto"}
    assert seen["url"] == "https://api.unorouter.com/v1/chat/completions"
    r = client.post("/api/v1/ai/chat", json={
        "messages": [{"role": "user", "content": "oi"}], "stream": True})
    assert r.status_code == 200 and "Oi" in r.text and "[DONE]" in r.text
