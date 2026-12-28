#!/usr/bin/env python3
"""Gera ~/workspace/your_files/W3Labs-EmulAI.html standalone (tudo inline, sem CDN).

- Os 8 controles vetoriais já estão inline no index.html (const VECTORS).
- Os 24 badges de console (assets/logos/*.svg) são embutidos como data URI.
- Nenhuma BIOS/ROM/firmware é embutida: BYOB, só manifesto de hashes.
"""
import base64
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
OUT = pathlib.Path.home() / "workspace" / "your_files" / "W3Labs-EmulAI.html"


def main() -> int:
    html = (HERE / "index.html").read_text(encoding="utf-8")

    logos = {}
    for svg in sorted((HERE / "assets" / "logos").glob("*.svg")):
        b64 = base64.b64encode(svg.read_bytes()).decode("ascii")
        logos[svg.stem] = f"data:image/svg+xml;base64,{b64}"
    if len(logos) != 24:
        print(f"ERRO: esperados 24 badges, encontrados {len(logos)}", file=sys.stderr)
        return 1

    html, n = re.subn(r"const LOGOS=\{.*?\};", "const LOGOS=" + json.dumps(logos) + ";", html, count=1, flags=re.S)
    if n != 1:
        print("ERRO: placeholder const LOGOS não encontrado no index.html", file=sys.stderr)
        return 1

    # Segurança: standalone não pode referenciar assets locais nem CDN.
    leftovers = [r for r in re.findall(r'(?:src|href)="(?!data:|#)[^"]+"', html) if "${" not in r]
    if leftovers:
        print(f"ERRO: referências externas restantes: {leftovers}", file=sys.stderr)
        return 1
    scrubbed = html.replace("http://www.w3.org/2000/svg", "")
    if "http://" in scrubbed or "https://" in scrubbed:
        print("ERRO: URL externa encontrada no standalone", file=sys.stderr)
        return 1

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(html, encoding="utf-8")
    print(f"OK: {OUT} ({OUT.stat().st_size} bytes, {len(logos)} badges inline, vetores inline, sem CDN)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
