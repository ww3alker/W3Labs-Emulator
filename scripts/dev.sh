#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

node scripts/install-backend.js
if [[ ! -d node_modules ]]; then npm install; fi
if [[ ! -d frontend/node_modules ]]; then npm install --prefix frontend; fi

backend_pid=""
frontend_pid=""
cleanup() {
  [[ -z "$frontend_pid" ]] || kill "$frontend_pid" 2>/dev/null || true
  [[ -z "$backend_pid" ]] || kill "$backend_pid" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

if ! curl -fsS "http://127.0.0.1:8765/api/health" >/dev/null 2>&1; then
  node scripts/run-python.js -m uvicorn app.main:app --host 127.0.0.1 --port 8765 --reload &
  backend_pid=$!
fi
if ! curl -fsS "http://127.0.0.1:5173" >/dev/null 2>&1; then
  node frontend/node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort &
  frontend_pid=$!
fi

for _ in $(seq 1 60); do
  if curl -fsS "http://127.0.0.1:8765/api/health" >/dev/null 2>&1 && curl -fsS "http://127.0.0.1:5173" >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

W3LABS_BACKEND_EXTERNAL=1 W3LABS_DEV_MODE=1 ./node_modules/.bin/electron .
