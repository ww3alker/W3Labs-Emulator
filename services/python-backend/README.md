# W3Labs-EmulAI — Python Backend 2.0.0

FastAPI (Python 3.12+) service. **BYOB:** no BIOS/ROM/firmware is shipped,
hosted, linked or accepted as an upload — BIOS validation is hash-only.

## Run
```bash
python3 -m venv /tmp/w3-venv && /tmp/w3-venv/bin/pip install -r requirements.txt
/tmp/w3-venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
```
## Endpoints
- `GET /health`
- `GET /api/v1/bios/manifest` — reads `../../schemas/bios_manifest.json` if present, else embedded `app/data/bios_manifest.json`
- `POST /api/v1/bios/validate` — `{filename,size_bytes,md5,sha256}` → verified/corrupted_or_unknown/…
- `POST /api/v1/library/match` — items + optional DAT references → verified/corrupted_or_unknown/unknown
- `PUT /api/v1/sync/saves/{game_uid}` — ETag/If-Match; stale or blind overwrite → `409`
- `GET /api/v1/sync/saves/{game_uid}?slot=0`
- `POST /api/v1/ai/ocr-translate` — honest local adapter, labelled; no fabricated OCR/translation
- `POST /api/v1/ai/diagnose` — rule-based, from bios_status/core/fps
- `POST /api/v1/ai/chat` — proxy UnoRouter (modelo `free-auto`, `stream`
  opcional em SSE); a chave vem só de `UNOROUTER_API_KEY` no ambiente do
  servidor (503 com instrução se ausente; veja `../../.env.example`)

## Tests
```bash
/tmp/w3-venv/bin/pip install pytest httpx
/tmp/w3-venv/bin/python -m pytest tests -q
```
Save storage is in-memory (contract = ETag/409 semantics); back it with durable storage in production.
