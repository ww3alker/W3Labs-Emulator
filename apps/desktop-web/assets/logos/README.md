# Logos de fabricante (3.0.0)

Arquivos usados pela interface (`apps/desktop-web/index.html`), otimizados a
partir das imagens fornecidas pelo W3 (trim + largura ~480px, WebP):

| Arquivo | Fabricante | Origem |
|---|---|---|
| `fabricante-xbox.webp` | Xbox (Microsoft) | imagem anexada pelo W3, verde sobre transparente |
| `fabricante-playstation.webp` | PlayStation (Sony) | imagem anexada pelo W3, preto sobre transparente (250px nativos) |
| `fabricante-nintendo.webp` | Nintendo | imagem anexada pelo W3, branco sobre vermelho (recorte no oval) |
| `fabricante-sega.webp` | SEGA | imagem anexada pelo W3, azul sobre transparente |

Os logos aparecem sobre chip branco arredondado (legíveis no tema claro e no
escuro) nos filtros/agrupamento por fabricante da Biblioteca e de Consoles,
nos cards de BIOS/consoles, no assistente de instalação e em Ajustes/Sobre.
No HTML standalone e no `.exe` eles vão embutidos como data URI
(`make-standalone.py` inlina os `.webp`).

## Push de código só-texto

Se o repositório for publicado só com texto (sem binários), os `.webp` podem
ficar de fora: nesse caso a interface cai automaticamente para os badges de
texto originais `fabricante-*.svg` desta pasta (via `onerror` da imagem), e os
logos oficiais otimizados vão nos assets do release (standalone HTML + exe),
que é onde o usuário final os vê. O código sempre referencia
`assets/logos/fabricante-<fabricante>.webp` (ou o data URI embutido).

Os 24 badges de console (`nes.svg`, `ps1.svg`, …) são arte original W3 Labs e
não foram alterados. Xbox, PlayStation, Nintendo e SEGA são marcas dos seus
respectivos fabricantes; o uso aqui é apenas identificação dos sistemas.
