#!/usr/bin/env bash
# W3Labs-EmulAI 4.0.0 — Compilar o core C++20 (Linux/macOS) — W3 Labs
# Requer: CMake 3.20+ e compilador C++20 (g++/clang++).
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/core/emulation-engine"
BUILD="$ROOT/build/w3core"

echo "============================================================"
echo " W3Labs-EmulAI — build do core C++20"
echo "============================================================"
echo
echo "[1/4] Verificando o CMake e o compilador C++..."
if ! command -v cmake >/dev/null 2>&1; then
  echo " ERRO: cmake não encontrado no PATH."
  echo " Instale o CMake 3.20+ (ex.: sudo apt install cmake g++ no"
  echo " Debian/Ubuntu, ou brew install cmake no macOS) e rode de novo."
  exit 1
fi
cmake --version | head -n 1
if command -v c++ >/dev/null 2>&1; then
  echo " OK: compilador C++ encontrado ($(command -v c++))"
else
  echo " AVISO: nenhum compilador C++ (c++) no PATH; o CMake vai falhar"
  echo " na configuração se não houver um. Instale g++ ou clang++."
fi

echo
echo "[2/4] Configurando o projeto (Release)..."
echo " Fonte : $SRC"
echo " Build : $BUILD"
cmake -S "$SRC" -B "$BUILD" -DCMAKE_BUILD_TYPE=Release || {
  echo " ERRO na configuração. Causas comuns: CMake < 3.20, sem"
  echo " compilador C++20, ou pasta build de outra configuração"
  echo " (apague $BUILD e rode de novo)."
  exit 1
}

echo
echo "[3/4] Compilando a biblioteca w3core e os testes..."
cmake --build "$BUILD" --config Release || {
  echo " ERRO na compilação (veja a mensagem acima)."
  exit 1
}

echo
echo "[4/4] Rodando os testes do core..."
if [ -x "$BUILD/w3_core_tests" ]; then
  "$BUILD/w3_core_tests" || { echo " ERRO: testes do core falharam."; exit 1; }
else
  ctest --test-dir "$BUILD" -C Release --output-on-failure || {
    echo " ERRO: testes do core falharam."
    exit 1
  }
fi

echo
echo "============================================================"
echo " Build concluído com sucesso!"
echo " Biblioteca e testes em: $BUILD"
echo " O core valida BIOS BYOB por hash e carrega cores Libretro"
echo " externos; nenhuma BIOS/ROM acompanha o projeto."
echo "============================================================"
