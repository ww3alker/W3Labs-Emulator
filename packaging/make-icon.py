#!/usr/bin/env python3
"""Gera assets/icon.png (512x512) e assets/icon.ico (multi-tamanho) do W3Labs-EmulAI.
Quadrado arredondado, gradiente diagonal verde-limao (#a6e22e) -> azul (#1f6feb),
"W3" branco em negrito e um pequeno controle (gamepad) branco abaixo."""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets")
os.makedirs(OUT, exist_ok=True)
S = 1024  # supersampling, reduz p/ 512 no final
GREEN = (0xA6, 0xE2, 0x2E)
BLUE = (0x1F, 0x6F, 0xEB)

# gradiente diagonal
grad = Image.new("RGB", (S, S))
px = grad.load()
for y in range(S):
    for x in range(0, S, 4):
        t = (x + y) / (2 * S)
        c = tuple(int(GREEN[i] + (BLUE[i] - GREEN[i]) * t) for i in range(3))
        for dx in range(4):
            if x + dx < S:
                px[x + dx, y] = c

img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([8, 8, S - 8, S - 8], radius=210, fill=255)
img.paste(grad, (0, 0), mask)
d = ImageDraw.Draw(img)

font_path = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
font = ImageFont.truetype(font_path, 430)
d.text((S / 2, S * 0.40), "W3", font=font, fill=(255, 255, 255, 255),
       anchor="mm", stroke_width=6, stroke_fill=(255, 255, 255, 255))

# gamepad simples branco (contorno) abaixo do W3
cx, cy, w, h = S / 2, S * 0.74, 430, 210
d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2],
                    radius=100, outline=(255, 255, 255, 255), width=26)
# D-pad (cruz) a esquerda
dx, dy, a, b = cx - 115, cy, 26, 78
d.rectangle([dx - a / 2, dy - b / 2, dx + a / 2, dy + b / 2], fill=(255, 255, 255, 255))
d.rectangle([dx - b / 2, dy - a / 2, dx + b / 2, dy + a / 2], fill=(255, 255, 255, 255))
# botoes ABXY a direita
for ox, oy in [(0, -52), (52, 0), (0, 52), (-52, 0)]:
    bx, by, r = cx + 115 + ox, cy + oy, 21
    d.ellipse([bx - r, by - r, bx + r, by + r], fill=(255, 255, 255, 255))

icon = img.resize((512, 512), Image.LANCZOS)
icon.save(os.path.join(OUT, "icon.png"))
icon.save(os.path.join(OUT, "icon.ico"),
          sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("OK:", os.path.join(OUT, "icon.png"), os.path.join(OUT, "icon.ico"))
