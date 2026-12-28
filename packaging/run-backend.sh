#!/usr/bin/env bash
# W3Labs-EmulAI 3.0.0 — Backend Python/FastAPI (Linux/macOS) — W3 Labs
# Opcional: a interface funciona sem o backend. API local de manifesto/
# validação de BIOS (só hash), biblioteca, sync de saves e diagnóstico.
# Requer Python 3.12+. Na PRIMEIRA vez baixa as dependências (internet).
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BACKEND="$ROOT/services/python-backend"
VENV="$BACKEND/.venv"

echo "============================================================"
echo " W3Labs-EmulAI — backend Python/FastAPI (opcional)"
echo "============================================================"
echo
echo "[1/4] Verificando o Python..."
PY=""
if command -v python3 >/dev/null 2>&1; then PY="python3";
elif command -v python >/dev/null 2>&1; then PY="python"; fi
if [ -z "$PY" ]; then
  echo " ERRO: Python não encontrado no PATH."
  echo " Instale o Python 3.12+ (ex.: sudo apt install python3"
  echo " python3-venv, ou brew install python) e rode de novo."
  exit 1
fi
"$PY" --version
echo " OK: usando $PY ($(command -v "$PY"))"

echo
echo "[2/4] Preparando o ambiente virtual..."
if [ -x "$VENV/bin/python" ]; then
  echo " OK: ambiente já existe em $VENV"
else
  "$PY" -m venv "$VENV" || {
    echo " ERRO ao criar o venv. No Debian/Ubuntu instale o pacote"
    echo " python3-venv e rode de novo."
    exit 1
  }
  echo " OK: ambiente criado em $VENV"
fi

echo
echo "[3/4] Instalando/atualizando as dependências..."
echo " (primeira vez: baixa FastAPI/uvicorn/pydantic; precisa de internet)"
"$VENV/bin/python" -m pip install --upgrade pip || { echo " ERRO no pip."; exit 1; }
"$VENV/bin/python" -m pip install -r "$BACKEND/requirements.txt" || {
  echo " ERRO ao instalar dependências (sem internet?)."
  exit 1
}
echo " OK: dependências prontas."

echo
echo "[4/4] Subindo o servidor em http://127.0.0.1:8000 ..."
echo " Teste no navegador: http://127.0.0.1:8000/health"
echo " Endpoints: /api/v1/bios/manifest, /api/v1/bios/validate,"
echo " /api/v1/library/match, /api/v1/sync/saves, /api/v1/ai/diagnose"
echo " BYOB: a API só recebe hashes/metadados, nunca binário de BIOS."
echo " Para parar: Ctrl+C neste terminal."
echo
cd "$BACKEND" || exit 1
exec "$VENV/bin/python" -m uvicorn app.main:app --host 127.0.0.1 --port 8000
