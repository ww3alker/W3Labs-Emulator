# Assets binários em base64 (texto)

O repositório é publicado por snapshot de arquivos de texto, então os
binários do app viajam aqui como texto:

- `manifest.json` — caminho de destino, tamanho e SHA-256 de cada binário.
- `**/*.b64.txt` — conteúdo base64 (76 colunas) espelhando o caminho final.

São 25 arquivos: logo W3Labs Gaming + favicon, 4 logos de fabricante, 3
controles dinâmicos (imagens do W3), 4 pesos da fonte embutida, ícone do
Electron (`.ico` + PNG 16–512) e o SQLite inicial de `packaging/`.

Para recriar os binários byte a byte (clone limpo ou CI, antes do build):

```bash
node scripts/materializar-assets.mjs          # recria + confere SHA-256
node scripts/materializar-assets.mjs --check  # só confere
node scripts/materializar-assets.mjs --gerar  # regenera a partir dos binários
```

O workflow `.github/workflows/release-windows.yml` roda a materialização
antes do electron-builder. Nenhum segredo, BIOS, ROM ou firmware aqui —
só imagens/fonte/ícone do próprio app e o banco inicial vazio.
