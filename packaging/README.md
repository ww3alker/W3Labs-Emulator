# Empacotamento Windows — W3Labs-EmulAI.exe

O `.exe` é gerado com **Neutralinojs** (janela própria via WebView2) e
recursos embutidos no binário (`neu build --embed-resources`), resultando em
executável único e portátil.

Passos reproduzíveis:

1. Gere o standalone: `python3 apps/desktop-web/make-standalone.py`
   (produz o HTML 3.0.0 com vetores, logos de fabricante e wizard inline).
2. Gere o ícone: `python3 packaging/make-icon.py` (PNG do logo W3).
3. Baixe o release oficial do Neutralinojs (binário `neutralino-win_x64.exe`)
   e instale a CLI: `npm install @neutralinojs/neu`.
4. Monte o staging com `neutralino.config.json` (versão 3.0.0, porta fixa
   54117 para o localStorage persistir), `resources/index.html` (standalone)
   e `resources/icons/appIcon.png`.
5. `neu build --embed-resources` e confira o sentinel postject `:1` no
   binário final; renomeie para `W3Labs-EmulAI.exe`.
6. Zip portátil = `.exe` + `README.txt`.

Binários (Neutralino, .exe, zip) não ficam no repositório — só nos assets do
release. Verificação: `file W3Labs-EmulAI.exe` deve dizer
`PE32+ executable (GUI) x86-64, for MS Windows`.
