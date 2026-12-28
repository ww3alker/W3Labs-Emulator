#!/usr/bin/env python3
"""Gera ~/workspace/your_files/W3Labs-EmulAI.html standalone 4.2.0 (tudo inline, sem CDN).

- Os 14 controles 3D (js/controllers3d.js + vendor/three.min.js Three.js r149 MIT)
  são embutidos inline neste standalone.
- Os 24 badges de console (assets/logos/*.svg, exceto fabricante-*) são
  embutidos como data URI.
- Os 4 logos oficiais de fabricante (assets/logos/fabricante-*.webp, imagens
  do W3 otimizadas) são embutidos como data URI em const MAKER_LOGOS; o
  assistente de instalação (wizard) já está no index.html.
- Logo W3Labs Gaming (imagem exata do W3, assets/logos/w3labs-gaming.webp),
  favicon, os 3 controles dinâmicos (assets/controllers/dinamicos/*.webp,
  imagens do W3 recortadas do fundo) e a fonte Open Sans oficial OFL
  (assets/fonts/open-sans-*.woff2, pesos 300/400/600/700 — spec do CSS
  PS5 do W3; até a 4.0.0 era a aproximação Nokia Pure Headline) vão
  embutidos como data URI, offline.
- Nenhuma BIOS/ROM/firmware é embutida: BYOB, só manifesto de hashes.
"""
import base64
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
import os

# Saída: argv[1] > env STANDALONE_OUT > padrão local do W3 (your_files).
# O workflow de release passa release-assets/W3Labs-EmulAI.html.
OUT = pathlib.Path(
    sys.argv[1] if len(sys.argv) > 1
    else os.environ.get("STANDALONE_OUT")
    or pathlib.Path.home() / "workspace" / "your_files" / "W3Labs-EmulAI.html"
)
MAKERS = ["xbox", "playstation", "nintendo", "sega"]
DYNAMICS = ["dinamico-xbox-preto", "dinamico-dualsense", "dinamico-gamesir-laranja"]
FONT_WEIGHTS = [300, 400, 600, 700]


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

    # Three.js + motor 3D inline (sem CDN, sem arquivos locais)
    three = (HERE / "vendor" / "three.min.js").read_text(encoding="utf-8")
    ctl3d = (HERE / "js" / "controllers3d.js").read_text(encoding="utf-8")
    for src, code in [("vendor/three.min.js", three), ("js/controllers3d.js", ctl3d)]:
        tag = f'<script src="{src}"></script>'
        if tag not in html:
            print(f"ERRO: tag {tag} não encontrada", file=sys.stderr); return 1
        html = html.replace(tag, "<script>\n" + code.replace("</script", "<\\/script") + "\n</script>", 1)

    html, n = re.subn(r"const LOGOS=\{.*?\};", "const LOGOS=" + json.dumps(logos) + ";", html, count=1, flags=re.S)
    if n != 1:
        print("ERRO: placeholder const LOGOS não encontrado no index.html", file=sys.stderr)
        return 1
    html, n = re.subn(r"const MAKER_LOGOS=\{.*?\};", "const MAKER_LOGOS=" + json.dumps(maker_logos) + ";", html, count=1, flags=re.S)
    if n != 1:
        print("ERRO: placeholder const MAKER_LOGOS não encontrado no index.html", file=sys.stderr)
        return 1

    def data_uri(path, mime):
        if not path.is_file():
            print(f"ERRO: asset ausente: {path}", file=sys.stderr); raise SystemExit(1)
        return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")

    brand = {"logo": data_uri(HERE / "assets" / "logos" / "w3labs-gaming.webp", "image/webp")}
    html, n = re.subn(r"const BRAND_LOGO=\{.*?\};", "const BRAND_LOGO=" + json.dumps(brand) + ";", html, count=1, flags=re.S)
    if n != 1:
        print("ERRO: placeholder const BRAND_LOGO não encontrado", file=sys.stderr); return 1
    dyn = {d: data_uri(HERE / "assets" / "controllers" / "dinamicos" / f"{d}.webp", "image/webp") for d in DYNAMICS}
    html, n = re.subn(r"const DYN_IMGS=\{.*?\};", "const DYN_IMGS=" + json.dumps(dyn) + ";", html, count=1, flags=re.S)
    if n != 1:
        print("ERRO: placeholder const DYN_IMGS não encontrado", file=sys.stderr); return 1
    # imgs estáticas da logo (splash/rail/topbar/IA) também inline
    html = html.replace('src="assets/logos/w3labs-gaming.webp"', 'src="' + brand["logo"] + '"')
    # favicon + fonte embutidos (offline, sem CDN)
    html = html.replace('href="assets/logos/favicon.png"',
                        'href="' + data_uri(HERE / "assets" / "logos" / "favicon.png", "image/png") + '"')
    for w in FONT_WEIGHTS:
        rel = f"assets/fonts/open-sans-{w}.woff2"
        if f"url({rel})" not in html:
            print(f"ERRO: @font-face {rel} não encontrado", file=sys.stderr); return 1
        html = html.replace(f"url({rel})", "url(" + data_uri(HERE / rel, "font/woff2") + ")")
    if "4.2.0" not in html or "wikiLookup" not in html or "Assistente de instalação" not in html or "W3Controllers3D" not in html or "W3LABS GAMING" not in html or "Open Sans" not in html or "dinamico-xbox-preto" not in html:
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
    # URLs apenas como texto/comentário no vendor não são carregadas; o que
    # importa é não haver src/href externo (checado acima).

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(html, encoding="utf-8")
    print(f"OK: {OUT} ({OUT.stat().st_size} bytes, {len(logos)} badges + "
          f"{len(maker_logos)} logos de fabricante + logo Gaming + {len(dyn)} dinâmicos + "
          f"fonte Open Sans OFL inline, wizard 4.2.0, Three.js+controles 3D inline, sem CDN)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
