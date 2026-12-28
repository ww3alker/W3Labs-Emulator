# Ícones do W3Labs-EmulAI (Electron) — W3Labs Gaming

Gerados a partir da **logo exata W3LABS Gaming** fornecida pelo W3
(branco sobre roxo/violeta, silhueta de controle), sem redesenho:

- `icon.png` — 512×512 (a logo), usado na janela e no Linux
  (AppImage/deb).
- `icons/icon-{16,24,32,48,64,128,256,512}.png` — tamanhos individuais.
- `icon.ico` — Windows, multi-tamanho (16, 24, 32, 48, 64, 128 e 256 px),
  gerado de verdade a partir do mesmo desenho (formato ICO com PNGs
  embutidos). Referenciado em `build.win.icon` do `package.json`.

Regenerar (requer Python 3 + Pillow):

```bash
python3 apps/electron/assets/make-icon.py
```

O script é o mesmo desenho de `packaging/make-icon.py`, apontando a saída
para esta pasta.
