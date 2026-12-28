#!/usr/bin/env python3
"""Gera os ícones do Electron a partir da logo EXATA W3LABS Gaming do W3.

Fonte: apps/desktop-web/assets/logos/w3labs-gaming.png (imagem do W3, sem
redesenho). Saídas: icon.png (512), icon.ico multi-tamanho e
icons/icon-{16,24,32,48,64,128,256,512}.png.
"""
import pathlib
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
LOGO = HERE.parent.parent / "desktop-web" / "assets" / "logos" / "w3labs-gaming.png"
logo = Image.open(LOGO).convert("RGB")
(HERE / "icons").mkdir(exist_ok=True)
for s in (16, 24, 32, 48, 64, 128, 256, 512):
    logo.resize((s, s), Image.LANCZOS).save(HERE / "icons" / f"icon-{s}.png", optimize=True)
logo.resize((512, 512), Image.LANCZOS).save(HERE / "icon.png", optimize=True)
logo.resize((256, 256), Image.LANCZOS).save(
    HERE / "icon.ico", format="ICO",
    sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("ícones W3Labs Gaming gerados de", LOGO)
