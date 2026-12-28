W3Labs-EmulAI 4.0.0 "Electron 3D" — Windows 64 bits
====================================================

COMO USAR
1. Recomendado: de dois cliques em W3Labs-EmulAI-4.0.0-Setup-x64.exe
   (instalador Electron/NSIS), escolha a pasta e conclua. Cria atalhos na
   Area de Trabalho e no Menu Iniciar, sem pedir administrador.
2. Sem instalar: de dois cliques em W3Labs-EmulAI-4.0.0-Portable-x64.exe.
3. Alternativa: abra W3Labs-EmulAI.html no navegador (offline, sem os
   dialogos e pastas nativos do Electron).
4. Na primeira abertura, o assistente de instalacao guia voce por tema,
   pasta de dados, BIOS (opcional), jogos (opcional) e controle. Pode ser
   reaberto em Ajustes.
5. Pastas de dados reais, criadas pelo app:
   %APPDATA%\W3Labs-EmulAI\data\ (BIOS, ROMs, Saves, States, Shaders,
   Cheats, Patches, Logs). Menu Arquivo -> Abrir pasta de dados.
   Desinstalar o programa NAO apaga essas pastas.

NOVIDADES 4.0.0 "Electron 3D"
- Electron substitui o React Native: app desktop oficial (janela propria,
  menu em pt-BR, instancia unica), instalador NSIS + portable no Windows,
  AppImage/.deb no Linux. O app mobile foi removido.
- Controles 3D interativos (girar/zoom, botoes acendendo ao vivo), alem
  dos desenhos 100% em vetor.
- Dialogos nativos para importar BIOS/ROMs, hash MD5/SHA-256 local e
  pastas de dados reais (acima).
- Mantem tudo da 3.0.0: logos de fabricante (Xbox, PlayStation, Nintendo
  e SEGA — marcas dos respectivos fabricantes, so identificacao),
  assistente de instalacao, interface Liquid Glass + Material Icons,
  gerenciador de BIOS BYOB com validacao por hash/regiao, HLE e
  diagnostico (nenhuma BIOS/ROM embutida ou linkada), biblioteca,
  saves/states, memcards, cheats, shaders e EmulAI local.

REQUISITO
Nenhum alem do Windows 10/11 64 bits: o Electron embute o Chromium
(nao precisa mais do Microsoft Edge WebView2 Runtime).

AVISO SMARTSCREEN
Como o instalador/portable nao tem assinatura digital de empresa
certificadora, o Windows pode mostrar "O Windows protegeu o seu PC" na
primeira abertura. Clique em Mais informacoes -> Executar assim mesmo.

W3 Labs · W3Labs-EmulAI V4.0.0
