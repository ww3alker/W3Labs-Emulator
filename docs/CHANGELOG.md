# W3Labs-EmulAI — Histórico de versões (Changelog)

Todas as versões do hub de emulação da **W3 Labs**. Política permanente em
todas elas: **BYOB** — nenhuma BIOS, firmware ou ROM proprietária é embutida
ou linkada; o usuário importa os próprios arquivos e a validação é por hash.

## 4.2.0 "PS5 Limpo + Wikipédia" — 2026-12-28

- **O mais limpo possível, sem poluição visual:** cada tela só com o
  essencial PS5 (barra superior, fileira de tiles, título grande, 1–2
  pílulas + `···`). Saíram da vista inicial: grades duplicadas abaixo do
  hero (jogos/consoles repetindo os tiles), showcase, Must see, cards de
  info redundantes, textos explicativos longos, chips/filtros em excesso,
  badges repetidos e o botão de tema da barra. O secundário vive sob
  demanda, onde o PS5 põe: menu `···` limpo (detalhes/Wikipédia/favoritar),
  botões discretos que abrem painéis ("Biblioteca completa", "Todos os
  consoles e cores", "Detalhes e downloads", "Todos os controles",
  "Ajustes do controle"), tabelas de hashes da BIOS em "Arquivos esperados
  e hashes" recolhível. Biblioteca vazia vira um convite único e limpo
  para importar, sem grade de consoles. Nenhuma função removida.
- **API da Wikipédia (sem chave, CORS `origin=*`):** enriquecimento
  automático e preguiçoso ao selecionar jogo/console/controle/fabricante —
  mapa de termos certos (ex.: "PlayStation 2", "Super Nintendo
  Entertainment System", "DualSense", nome do jogo limpo de (USA)/tags),
  pt.wikipedia.org com fallback en.wikipedia.org, `pageimages|extracts|info`
  (thumbnail grande + descrição curta). A imagem entra no fundo (com o
  degradê PS5 por cima) e no tile selecionado; descrição e crédito+link
  da fonte aparecem no hero e nos detalhes. Cache local de 30 dias, fila
  com debounce, fallback silencioso offline para a arte própria.
- **Busca manual "Buscar na Wikipédia"** (menu `···` da Biblioteca,
  Consoles e Controles): resultados com miniatura+título+resumo para
  aplicar a imagem/logo ao item selecionado (salva só a URL neste
  aparelho) ou só consultar na Wikipédia.
- **Electron:** IPC `wiki` no processo principal (`net.fetch`, User-Agent
  identificável, allowlist `*.wikipedia.org`; imagens só como URL do
  Wikimedia). Standalone/navegador busca direto.
- **Créditos/licenças:** imagens e textos são dos autores/Wikimedia, com
  as licenças próprias de cada arquivo — crédito+link visíveis no hero,
  nos detalhes e nota em Ajustes/Sobre. Nada é baixado/embutido no
  repo/release (só URL + cache local do usuário).

## 4.1.0 "PS5" — 2026-12-28

- **Interface inteira igual à do PS5**, de acordo com o CSS anexado pelo W3
  (export Figma 1920×1075 — Discover splash, Moving Out, Home Page, Apex
  Page, Rocket League Page), com os valores reais do arquivo adaptados de
  forma fluida para PC (1024×640 → ultrawide, sem layout celular):
  fundo tela cheia dinâmico + overlay `linear-gradient(66–68deg,
  rgba(0,0,0,.45–.49) → transparente)` (páginas de jogo `rgba(0,0,0,.25)`);
  abas superiores grandes (36px semibold `#FBFBFB` / light `#BFBFBF`,
  letter-spacing .005em) com busca, engrenagem, avatar circular 53px com
  ponto verde `#1AFF84` e relógio light 36px **real ao vivo**; tiles
  quadrados 106×106 (gap 10, radius 16, `#000016` opacity .7) com o
  selecionado crescendo para ~181×179 (radius 32); título light 72px
  (letter-spacing -.045em) + subtítulo; botões pílula altura 78 radius 61
  (`rgba(104,104,104,.5)` / `rgba(0,0,0,.14)`, texto semibold) + botão
  circular `···` 84×78; blocos inferiores Must see 257×128 com
  `drop-shadow(0 4px 10px rgba(0,0,0,.25))`; cards de info
  `rgba(0,0,0,.75/.43)`.
- **Por tela:** Biblioteca = Home PS5 (fundo muda com o jogo/console
  selecionado — degradês próprios com logo do fabricante, sem imagem com
  copyright —, pílula Jogar + `···`, Must see favoritos/recentes);
  Consoles com tiles dos 24 sistemas; Emuladores com tiles
  PCSX2/RPCS3/Xenia + card de versão/tamanho/status; Controles com tiles
  dos 17 controles e palco 3D/dinâmico sobre o fundo PS5; BIOS, Saves,
  Ajustes e wizard em painéis `rgba(0,0,0,.43–.75)` de radius grande.
  Navegação entre tiles por setas do teclado e D-pad/analógico do
  controle (Gamepad API), foco branco visível.
- **Fonte Open Sans** oficial embutida (SIL OFL, pesos 300/400/600/700,
  subset pt-BR woff2, offline, base64 no standalone e em `assets-base64/`)
  em todos os elementos — troca declarada: o CSS do W3 manda Open Sans;
  até a 4.0.0 era a aproximação Nokia Pure Headline (Fira Sans). Logo
  W3Labs Gaming (tile/avatar/splash limpa) e IA no canto inferior direito
  mantidas. Escuro é o padrão PS5; o tema claro é variação clara do mesmo
  layout. Nenhuma função removida: Biblioteca, Emuladores (downloads
  oficiais PCSX2/RPCS3/Xenia), Consoles, BIOS BYOB, Controles 3D +
  dinâmicos, Saves, Ajustes, wizard e IA UnoRouter seguem reais.

## 4.0.0 "W3Labs Gaming · Electron 3D" — 2026-12-28

- **EmulAI online via UnoRouter (modelo `free-auto`):** comandos continuam
  executando localmente no app; perguntas livres vão para
  `https://api.unorouter.com/v1/chat/completions` com streaming, histórico
  e contexto do estado do app (tela, controle, BIOS prontas, emuladores
  instalados). **Nenhuma chave acompanha o projeto:** cole a sua em
  **Ajustes → IA UnoRouter** (no Electron fica criptografada neste PC com
  safeStorage e nunca é exibida de volta; no navegador fica só no
  localStorage do aparelho) ou defina a variável de ambiente
  `UNOROUTER_API_KEY` (veja `.env.example`; ela tem prioridade). Modelo
  configurável em Ajustes, padrão `free-auto`. Plano free pode oscilar
  (429/503): a EmulAI avisa e cai para os comandos locais.


A versão desktop de verdade: o **Electron substitui o React Native** e os
controles ganham **modelos 3D**.

### Novidades

- **Só para PC, tudo responsivo:** layout de celular removido (inclusive o
  editor de controle virtual touch). A interface é desktop e responsiva
  para janelas/monitores de PC — testada em 1024×640 (janela mínima do
  Electron), 1280×720, 1366×768, 1440×900, 1600×900, 1920×1080,
  2560×1440 e ultrawide 3440×1440, sem overflow horizontal; em janela
  estreita os painéis empilham de forma usável, com o rail à esquerda.
- **Download automático de emuladores (PS2/PS3/Xbox 360):** nova tela
  **Emuladores** com PCSX2, RPCS3 e Xenia. No app Electron, um clique
  resolve a release oficial mais recente (API pública do GitHub:
  `PCSX2/pcsx2`, `RPCS3/rpcs3-binaries-win`,
  `xenia-project/release-builds-windows`), baixa com progresso
  (bytes/%/velocidade, cancelável), confere tamanho + SHA-256, extrai
  ZIP/7z (7za embutido) e instala em `Emuladores/<nome>` na pasta de
  dados, com Abrir/Pasta/Atualizar/Remover e registro de versão/data.
  Allowlist de hosts oficiais; **nenhum BIOS/firmware/ROM/chave é
  baixado** (BIOS do PS2 e firmware do PS3 são do usuário — BYOB; Xenia
  não requer BIOS). No navegador/standalone, os cards mostram a versão
  oficial e abrem a página oficial. Consoles/Biblioteca de PS2/PS3/Xbox
  360 apontam para o emulador; a EmulAI entende “baixa o emulador de
  PS2/PS3/Xbox 360” e “atualiza emuladores”.
- **Animação de entrada limpa:** abertura W3Labs Gaming de ~1,7 s, sem
  picuinhas — fundo roxo discreto, só a logo do W3 no centro entrando
  com fade + escala leve e "W3Labs-EmulAI" em fade suave abaixo, com
  fade-out limpo para a Biblioteca. Pulável com clique/tecla, respeita
  `prefers-reduced-motion`, tem liga/desliga e "Rever animação de
  entrada" em Ajustes.

- **App desktop Electron** (`apps/electron/`, Electron 31): janela própria
  1440×900 (mín. 1024×640), instância única, menu em pt-BR (Arquivo:
  Importar BIOS/ROMs, Abrir pasta de dados, Sair; Exibir: recarregar/zoom/
  tela cheia; Ajuda: instalação/Sobre) e a mesma interface de
  `apps/desktop-web/` como renderer. Empacotamento com electron-builder:
  **instalador NSIS + portable** no Windows x64 e **AppImage/.deb** no
  Linux (`npm run dist:win` / `dist:linux` em `apps/electron/`).
- **React Native removido:** `apps/mobile/` (telas, componentes, specs
  nativas, android/ios) saiu do monorepo. Antes era React Native nas
  2.0.0/3.0.0 (código-fonte, nunca compilado neste ambiente); substituído
  pelo Electron na 4.0.0.
- **Identidade W3Labs Gaming:** logo roxa do W3 (imagem exata) no
  splash, rail, topbar (selo GAMING), wizard, Sobre, favicon e ícone do
  Electron (PNG 16–512 + .ico); aurora/vidro no roxo da logo.
- **Controles dinâmicos:** Xbox Preto, DualSense e GameSir Laranja das
  imagens do W3, recortados do fundo e animados (inclinação 3D com o
  mouse, flutuação, sombra, hotspots que acendem/apertam com clique,
  teclado e Gamepad API, analógicos com indicador, selos de gatilho,
  glow de Luzes), em seção própria ao lado dos 14 modelos 3D, no wizard
  e em vitrine girando na Biblioteca.
- **Fonte Nokia Pure Headline em tudo**, embutida offline — aproximação
  livre declarada (Fira Sans OFL 400/600/700/800 nomeada na pilha como
  Nokia Pure Headline; a oficial é proprietária da Nokia).
- **Controles 3D:** 14 modelos 3D interativos na tela Controles
  (girar/zoom, botões acendendo com o gamepad real).
- **Pastas de dados reais + diálogos nativos:** o Electron cria
  `BIOS/ROMs/Saves/States/Shaders/Cheats/Patches/Logs` em
  `%APPDATA%\W3Labs-EmulAI\data\` (Windows; equivalentes em Linux/macOS),
  importa BIOS/ROMs pelo diálogo nativo do sistema e calcula
  **MD5 + SHA-256 localmente** (streaming, no processo principal). Ponte
  segura `window.w3Electron` (contextIsolation + sandbox, IPC validado,
  sem expor o sistema de arquivos à interface); registry de metadados em
  JSON atômico em `userData`. Desinstalar não apaga os dados.
- **Sem WebView2:** o Chromium vai embutido no Electron; o instalador
  `.bat`/Neutralinojs das versões anteriores virou legado documentado em
  `packaging/`. O HTML standalone continua como alternativa no navegador.
- Documentação atualizada: README, `INSTALACAO.md`/`.txt` (NSIS/portable +
  alternativa HTML), guia do usuário (seção Electron/pastas reais), ERS e
  `apps/electron/README.md` (como rodar/empacotar, segurança, limites).

### Limites que continuam (honestos)

- Ainda **não executa ROM/BIOS**: a arena é cena de teste local declarada;
  quem roda os jogos são os cores Libretro/standalone externos do usuário.
- Só para PC nesta versão (React Native e layout de celular removidos;
  o HTML standalone é a interface de PC no navegador).
- OCR/tradução da EmulAI é **demonstração local rotulada**, sem modelo real.
- Instalador/portable sem assinatura digital: SmartScreen pode avisar na
  primeira abertura.

## 3.0.0 "Edição Completa" — 2026-12-28

A versão do pacote completo: tudo num zip só, com instalação guiada.

### Novidades

- **Logos dos fabricantes e consoles** (Xbox/Microsoft, PlayStation/Sony,
  Nintendo, SEGA e demais sistemas) identificando cada console na tela
  Consoles & Cores e na Biblioteca — uso nominativo, sem afiliação (nota de
  marcas no [guia do usuário](GUIA-DO-USUARIO.md)). As imagens otimizadas (`fabricante-*.webp`, das imagens do W3) vão
  embutidas como data URI no HTML standalone/.exe e nos assets do release;
  num push de código só-texto, a interface cai para os badges de texto
  `fabricante-*.svg` (ver `apps/desktop-web/assets/logos/README.md`).
- **Assistente de instalação (wizard)** na primeira abertura: boas-vindas,
  tema, pasta de dados, importar BIOS, importar jogos, controle e conclusão
  — etapa por etapa, com opção de pular e refazer em Ajustes.
- **Instalador passo a passo no Windows**
  (`packaging/windows/Instalar-W3Labs-EmulAI.bat`): cria
  `%USERPROFILE%\W3Labs-EmulAI\` com BIOS/ROMs/Saves/States/Shaders/Cheats/
  Patches/Logs, copia o `.exe`, cria atalhos na Área de Trabalho e no Menu
  Iniciar, verifica o WebView2 e oferece abrir o EmulAI ao final. Sem
  administrador, sem baixar nada, sem apagar dados.
- **Desinstalador** (`packaging/windows/Desinstalar-W3Labs-EmulAI.bat`):
  remove atalhos, pergunta antes de apagar o programa e **preserva
  BIOS/ROMs/Saves por padrão** — apagar dados exige digitar a confirmação
  explícita.
- **Pacote completo** (`W3Labs-EmulAI-3.0.0-Completo.zip`): `.exe`, HTML
  standalone, instalador/desinstalador, `INSTALACAO.md`/`.txt`, guia do
  usuário, este changelog, exemplos e scripts.
- **Documentação completa:** [`../INSTALACAO.md`](../INSTALACAO.md) (passo a
  passo numerado + versão `.txt` para o zip),
  [`GUIA-DO-USUARIO.md`](GUIA-DO-USUARIO.md) (todas as telas e comandos da
  EmulAI) e este changelog.
- **Exemplos reais** em [`../exemplos/`](../exemplos/): cheat `.cht` válido,
  presets de shader CRT/Scanlines/LCD (`.glslp`/`.slangp` + passes `.glsl`
  comentados), guia de soft-patching, guia BYOB de extração da própria BIOS
  (sem links de download), biblioteca de exemplo em JSON e perfil de
  controle de exemplo em JSON. Nada proprietário.
- **Scripts de build/run** em [`../packaging/`](../packaging/):
  `build-core.bat`/`.sh` (core C++ via CMake), `run-backend.bat`/`.sh`
  (venv + uvicorn FastAPI) e `run-cli-exemplos.bat`/`.sh` (audit/patcher/QA
  com exemplos), todos com passo a passo e checagem de ferramenta.
- **Banco SQLite inicial vazio**
  (`packaging/W3Labs-EmulAI-inicial.sqlite`), gerado do schema
  `schemas/sqlite_local_v1.sql` (5 tabelas, WAL). É binário: vai no zip
  completo, não no repositório de código.

### Limites que continuam (honestos)

- Ainda **não executa ROM/BIOS**: a arena é cena de teste local declarada;
  quem roda os jogos são os cores Libretro/standalone externos do usuário.
- App mobile em **código-fonte** (não compilado neste ambiente).
- OCR/tradução da EmulAI é **demonstração local rotulada**, sem modelo real.
- `.exe` sem assinatura digital: SmartScreen pode avisar na primeira
  abertura (*Mais informações → Executar assim mesmo*).

## 2.0.0 "BIOS BYOB + Controles em Vetor" — 2026-12-28

Reconstrução completa a partir da ERS de requisitos
(`W3Labs-Emulator_Requirements_Analysis`, ISO/IEC/IEEE 29148).

- **Interface nova:** rail lateral de vidro + topbar, Liquid Glass suave,
  ícones Material Design, animações spring/aurora, tema claro/escuro e a
  **EmulAI** no canto inferior direito executando comandos e diagnosticando a
  partir do estado real.
- **Controles 100% em vetor:** 8 modelos redesenhados como SVG interativo
  fiel (Xbox Series branco, Xbox 360, DualSense, DualShock 4, DualShock 2,
  PS1 Original sem analógicos, GameSir G8 e X2) — botão/stick/D-pad/gatilho
  acende ao vivo pelo teclado e pelo controle físico (Gamepad API). Perfis
  1–4, Luzes, Gatilhos, Sticks com gráfico Entrada/Saída, remapeamento +
  camada Shift, taxa 250/500/1000 Hz e editor de controle virtual touch.
- **Gerenciador de BIOS BYOB:** importação dos arquivos do próprio usuário,
  MD5 + SHA-256 locais, classificação Verificado/Compatível/Corrompido
  contra o manifesto de hashes (12 sistemas), região, padrão por região,
  HLE com aviso, boot completo/fast boot, auxiliares `.keys`/`.fw` e
  diagnóstico acionável com códigos `ERR_BIOS_*`.
- **Biblioteca:** importação de ROMs cartucho/disco, região, favoritos,
  recentes, status de BIOS, config por jogo e patches registrados
  (soft-patching).
- **Saves & States:** 10 slots + autosave, memcards, cheats `.cht`, shaders
  CRT/Scanlines/LCD/xBRZ com prévia, rewind/fast-forward/slow-mo/multi-CD na
  arena de teste.
- **Monorepo:** `apps/desktop-web`, `apps/mobile` (React Native New
  Architecture, TypeScript, JSI/TurboModules), `core/emulation-engine`
  (C++20, ABI C estável, wrapper Libretro dinâmico, validação de BIOS),
  `services/python-backend` (FastAPI, 5 grupos de endpoints),
  `tools/python-cli` (audit/patcher IPS-BPS/QA, só stdlib) e `schemas/`
  (manifesto + JSON Schema + SQLite WAL com 5 tabelas).
- **Empacotamento Windows:** `.exe` único portátil (Neutralinojs, recursos
  embutidos, janela WebView2) + HTML standalone offline.

## 1.1.0 "Liquid Glass" — 2026-12-28

- **Visual Liquid Glass em todo o app:** painéis translúcidos, barras
  flutuantes em pílula, aurora animada de fundo e orbe de vidro da EmulAI.
- **Ícones Material Design** (Material Symbols Rounded) embutidos.
- **Animações suaves:** spring, cascata de entrada, tilt e ripple.
- Publicada como release no GitHub com `.exe`, zip do Windows e HTML.

## 1.0.0 — 2026-12-28

Primeira versão do W3Labs-EmulAI.

- Hub de emulação com tela de configuração de controles (perfis 1–4 por
  modelo, Luzes com presets/brilho/velocidade, taxa de relatório
  250/500/1000 Hz, Movimento, Gatilhos, Sticks com curvas Entrada/Saída ao
  vivo, remapeamento com camada Shift e barra de dicas).
- Telas de consoles/biblioteca no mesmo estilo de painéis.
- **EmulAI** local no canto inferior direito: comandos em pt-BR que executam
  no app (otimiza, perfil corrida/FPS/retro/luta, luz arco-íris, zona morta,
  taxa, vibra, calibra, qual controle usar em cada console).
- `.exe` Windows único (WebView2) e HTML standalone offline.

---

**W3 Labs** · W3Labs-EmulAI · [README](../README.md) ·
[Instalação](../INSTALACAO.md) · [Guia do usuário](GUIA-DO-USUARIO.md)
