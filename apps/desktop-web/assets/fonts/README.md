# Fonte da interface — Open Sans (4.1.0 "PS5")

A partir da **4.1.0**, de acordo com o CSS do W3 (export Figma da interface
do PS5), a interface inteira usa **Open Sans** — pesos **300 (light),
400 (regular), 600 (semibold) e 700 (bold)** — em títulos, abas, tiles,
pílulas, painéis, inputs, IA, wizard e toasts.

Troca declarada: até a 4.0.0 a pilha era "Nokia Pure Headline" (aproximação
livre Fira Sans OFL, pois a oficial é proprietária da Nokia). O CSS do W3
manda Open Sans, então os arquivos `open-sans-{300,400,600,700}.woff2`
são a **Open Sans oficial** (subset latin/latin-ext pt-BR gerado com
fontTools), licenciada sob a **SIL Open Font License 1.1**
(`LICENSE-OpenSans-OFL.txt`).

Embutida localmente (sem CDN): no standalone os `.woff2` viram data URI
(`make-standalone.py`); no Electron vão em `extraResources`; no repositório
viajam em `assets-base64/` e são materializados no build. Funciona offline.
