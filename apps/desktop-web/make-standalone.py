#!/usr/bin/env python3
"""Gera ~/workspace/your_files/W3Labs-EmulAI.html standalone 3.0.0 (tudo inline, sem CDN).

- Os 8 controles vetoriais já estão inline no index.html (const VECTORS).
- Os 24 badges de console (assets/logos/*.svg, exceto fabricante-*) são
  embutidos como data URI.
- Os 4 logos oficiais de fabricante (assets/logos/fabricante-*.webp, imagens
  do W3 otimizadas) são embutidos como data URI em const MAKER_LOGOS; o
  assistente de instalação (wizard) já está no index.html.
- Nenhuma BIOS/ROM/firmware é embutida: BYOB, só manifesto de hashes.
"""
import base64
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
OUT = pathlib.Path.home() / "workspace" / "your_files" / "W3Labs-EmulAI.html"
MAKERS = ["xbox", "playstation", "nintendo", "sega"]


def main() -> int:
    html = (HERE / "index.html").read_text(encoding="utf-8")

    logos = {}
    for svg in sorted((HERE / "assets" / "logos").glob("*.svg")):
        if svg.stem.startswith("fabricante-"):
            continue  # badges de texto de fallback, não são badges de console
        b64 = base64.b64encode(svg.read_bytes()).decode("ascii")
        logos[svg.stem] = f"data:image/svg+xml;base64,{b64}"
    if len(logos) != 24:
        print(f"ERRO: esperados 24 badges de console, encontrados {len(logos)}", file=sys.stderr)
        return 1

    maker_logos = {}
    for maker in MAKERS:
        webp = HERE / "assets" / "logos" / f"fabricante-{maker}.webp"
        if not webp.is_file():
            print(f"ERRO: logo de fabricante ausente: {webp}", file=sys.stderr)
            return 1
        b64 = base64.b64encode(webp.read_bytes()).decode("ascii")
        maker_logos[maker] = f"data:image/webp;base64,{b64}"

    html, n = re.subn(r"const LOGOS=\{.*?\};", "const LOGOS=" + json.dumps(logos) + ";", html, count=1, flags=re.S)
    if n != 1:
        print("ERRO: placeholder const LOGOS não encontrado no index.html", file=sys.stderr)
        return 1
    html, n = re.subn(r"const MAKER_LOGOS=\{.*?\};", "const MAKER_LOGOS=" + json.dumps(maker_logos) + ";", html, count=1, flags=re.S)
    if n != 1:
        print("ERRO: placeholder const MAKER_LOGOS não encontrado no index.html", file=sys.stderr)
        return 1
    if "3.0.0" not in html or "Assistente de instalação" not in html:
        print("ERRO: standalone sem versão 3.0.0/assistente de instalação", file=sys.stderr)
        return 1

    # Segurança: standalone não pode referenciar assets locais nem CDN.
    # (o onerror de fallback fabricante-*.svg usa aspas simples e nunca dispara
    # com os WebP embutidos; ele só serve ao repo só-texto servido com assets/)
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
    print(f"OK: {OUT} ({OUT.stat().st_size} bytes, {len(logos)} badges + "
          f"{len(maker_logos)} logos de fabricante inline, wizard 3.0.0, sem CDN)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
