#!/usr/bin/env bash
# W3Labs-EmulAI 4.0.0 — Exemplos da CLI Python (Linux/macOS) — W3 Labs
# Roda, com dados de exemplo/sintéticos (nada proprietário):
#   1. QA headless (valida o manifesto de BIOS)
#   2. Auditoria de BIOS na pasta de exemplos (BYOB)
#   3. Patcher IPS num arquivinho sintético criado na hora
# Requer apenas Python 3.12+ (a CLI usa só a biblioteca padrão).
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CLI="$ROOT/tools/python-cli"

echo "============================================================"
echo " W3Labs-EmulAI — exemplos da CLI (audit / patcher / QA)"
echo "============================================================"
echo
echo "[0/3] Verificando o Python..."
PY=""
if command -v python3 >/dev/null 2>&1; then PY="python3";
elif command -v python >/dev/null 2>&1; then PY="python"; fi
if [ -z "$PY" ]; then
  echo " ERRO: Python não encontrado no PATH. Instale o Python 3.12+"
  echo " e rode de novo."
  exit 1
fi
"$PY" --version
echo " OK: usando $PY. Nada será baixado; a CLI é só stdlib."

echo
echo "[1/3] QA headless: valida schemas/bios_manifest.json..."
if "$PY" "$CLI/w3_headless_qa.py"; then
  echo " OK: manifesto válido."
else
  echo " AVISO: o QA retornou erro (veja acima). O manifesto pode ter"
  echo " sido editado; confira schemas/bios_manifest.json."
fi

echo
echo "[2/3] Auditoria de BIOS (BYOB) na pasta de exemplos..."
echo " Comando equivalente para a SUA pasta de BIOS:"
echo "   $PY tools/python-cli/w3_bios_audit.py ~/W3Labs-EmulAI/BIOS"
echo " Aqui rodamos em exemplos/bios, que só tem o guia BYOB (nenhuma"
echo " BIOS de verdade acompanha o pacote), então o resultado esperado"
echo " é \"no BIOS candidates found\" com código de saída 1. Isso é o"
echo " comportamento correto, não um erro da ferramenta."
echo
"$PY" "$CLI/w3_bios_audit.py" "$ROOT/exemplos/bios"
echo " (código de saída da auditoria: $? — esperado 1 aqui)"

echo
echo "[3/3] Patcher IPS com dados sintéticos (nenhum jogo real)..."
DEMO="$(mktemp -d "${TMPDIR:-/tmp}/w3labs-emulai-cli-exemplo.XXXXXX")"
echo " Criando jogo-exemplo.rom e traducao-exemplo.ips em $DEMO ..."
"$PY" -c "
open('$DEMO/jogo-exemplo.rom','wb').write(b'W3LABS-EXEMPLO-0000000000')
open('$DEMO/traducao-exemplo.ips','wb').write(b'PATCH'+bytes([0,0,15,0,2])+b'PT'+b'EOF')
" || { echo " ERRO ao criar os arquivos de exemplo."; exit 1; }
echo " Original : $(cat "$DEMO/jogo-exemplo.rom")"
echo " Aplicando o patch (troca os zeros iniciais por PT)..."
"$PY" "$CLI/w3_patcher.py" "$DEMO/jogo-exemplo.rom" \
  "$DEMO/traducao-exemplo.ips" "$DEMO/jogo-exemplo-pt.rom" || {
  echo " ERRO no exemplo do patcher (veja acima)."
  exit 1
}
echo " Resultado: $(cat "$DEMO/jogo-exemplo-pt.rom")"
echo " OK: soft/hard-patching explicado em exemplos/patches/README.md"
echo " Para o seu jogo: $PY tools/python-cli/w3_patcher.py jogo.rom traducao.ips jogo-pt.rom"

echo
echo "============================================================"
echo " Exemplos concluídos. Ferramentas em tools/python-cli/:"
echo "   w3_bios_audit.py    — audita sua pasta de BIOS por hash"
echo "   w3_patcher.py       — aplica patch IPS/BPS gerando arquivo novo"
echo "   w3_disc_compress.py — comprime disco via chdman externo"
echo "   w3_headless_qa.py   — valida o manifesto de BIOS"
echo "============================================================"
