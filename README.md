# W3Labs-EmulAI 4.2.0 "PS5 Limpo + Wikipédia"

[![Release Windows (instalador)](https://github.com/ww3alker/W3Labs-Emulator/actions/workflows/release-windows.yml/badge.svg)](https://github.com/ww3alker/W3Labs-Emulator/actions/workflows/release-windows.yml)

> **Build do instalador:** o workflow
> [`.github/workflows/release-windows.yml`](.github/workflows/release-windows.yml)
> compila o instalador NSIS + portátil no GitHub Actions (Windows) e publica
> o release — dispare em *Actions → Release Windows (instalador) → Run
> workflow* ou empurre a tag `v4.2.0`. Os binários do app viajam no repo
> como texto base64 (`assets-base64/`) e são materializados no build.

Hub de emulação multiplataforma da **W3 Labs**: **app desktop Electron**
(Windows/Linux/macOS) com **interface igual à do PS5** (de acordo com o CSS do W3: fundo tela cheia com degradê, abas grandes, tiles que crescem ao selecionar, título light gigante, botões pílula, blocos Must see, relógio ao vivo), **logos dos fabricantes**
(Xbox, PlayStation, Nintendo, SEGA), identidade **W3Labs Gaming**
(logo roxa do W3), **controles dinâmicos** das imagens do W3 (Xbox Preto,
DualSense, GameSir Laranja) + **14 controles 3D** interativos, fonte
**Open Sans** oficial embutida (OFL, pesos 300/400/600/700 — spec do CSS
PS5 do W3; até a 4.0.0 era a aproximação Nokia Pure Headline), gerenciador de BIOS **BYOB** (Bring Your Own BIOS),
**assistente de instalação** na primeira abertura, pastas de dados reais com
diálogos nativos e hash local, core nativo C++20, backend Python/FastAPI e
CLI de ferramentas.

> **Mudança da 4.0.0:** o **Electron substitui o React Native** — o app
> mobile das versões 2.0.0/3.0.0 foi removido e o desktop virou o cliente
> oficial (`apps/electron/`), empacotado com electron-builder (instalador
> NSIS + portable no Windows, AppImage/.deb no Linux).

> **BYOB — nenhuma BIOS, firmware ou ROM proprietária é embutida ou linkada.**
> O software importa arquivos do próprio usuário, valida por
> SHA-256/MD5/CRC32 + tamanho + região contra um manifesto declarativo de
> hashes e oferece fallback HLE onde aplicável. Binários de BIOS nunca são
> enviados ao backend — só hashes.

## Instalação (passo a passo resumido)

Guia completo, numerado e em pt-BR: **[INSTALACAO.md](INSTALACAO.md)**
(versão texto puro para o zip: `INSTALACAO.txt`).

1. **Baixe o instalador Electron** `W3Labs-EmulAI-Setup-4.2.0.exe` na
   página de releases do projeto (recomendado) ou o pacote completo
   `W3Labs-EmulAI-Projeto-Completo.zip`. Alternativas:
   `W3Labs-EmulAI-Portatil-4.2.0.exe` (portátil, sem instalar),
   `W3Labs-EmulAI.html` solto (abre no navegador, offline) ou o
   código-fonte (desenvolvedores).
2. **Extraia o zip** (botão direito → *Extrair tudo...*). Não rode de dentro
   do zip.
3. **Instale:** dois cliques no instalador NSIS
   (`W3Labs-EmulAI-Setup-4.2.0.exe`), escolha a pasta e conclua — ele
   cria atalhos na Área de Trabalho e no Menu Iniciar, sem exigir
   administrador. Na primeira abertura o app cria as pastas de dados reais
   em `%APPDATA%\W3Labs-EmulAI\data\` (`BIOS`, `ROMs`, `Saves`, `States`,
   `Shaders`, `Cheats`, `Patches`, `Logs`).
   *Sem instalar:* dois cliques direto no portable
   `W3Labs-EmulAI-Portatil-4.2.0.exe`.
4. **SmartScreen:** sem assinatura digital, o Windows pode avisar na primeira
   abertura — *Mais informações → Executar assim mesmo*. O Electron traz o
   próprio Chromium embutido: **não precisa de WebView2** nem de navegador.
5. **Primeira abertura:** o **assistente de instalação** guia tema, pasta de
   dados, importar BIOS, importar jogos e controle — etapa por etapa, com
   opção de pular e refazer depois em Ajustes.
6. **Importe sua BIOS (BYOB)** extraída do seu próprio console (validação por
   hash na hora; guia em
   [`exemplos/bios/README-BYOB.md`](exemplos/bios/README-BYOB.md)) e **seus
   jogos** na Biblioteca. Conecte o controle por USB/Bluetooth e teste na
   tela Controles.
7. **Desinstalar:** Configurações → Aplicativos → W3Labs-EmulAI (ou o
   desinstalador no Menu Iniciar). As pastas de dados com BIOS/ROMs/Saves
   são **preservadas** — apague `%APPDATA%\W3Labs-EmulAI\` manualmente se
   quiser remover tudo.

## O que tem no pacote completo

| Item | Descrição |
| --- | --- |
| `W3Labs-EmulAI-Setup-4.2.0.exe` | Instalador Electron (NSIS) para Windows 64 bits: escolhe a pasta, cria atalhos, sem administrador. |
| `W3Labs-EmulAI-Portatil-4.2.0.exe` | Versão portable do app Electron, roda sem instalar. |
| `W3Labs-EmulAI.html` | Interface completa em um HTML standalone, offline, sem CDN (alternativa sem Electron). |
| `Instalar-W3Labs-EmulAI.bat` / `Desinstalar-W3Labs-EmulAI.bat` | Scripts legados das versões ≤3.0.0 (fonte em `packaging/windows/`); desde a 4.0.0 quem instala é o NSIS. |
| `INSTALACAO.md` / `INSTALACAO.txt` | Instalação numerada completa (Markdown + texto puro). |
| `docs/GUIA-DO-USUARIO.md` | Guia de todas as telas e comandos da EmulAI. |
| `docs/CHANGELOG.md` | Histórico 1.0.0 → 1.1.0 → 2.0.0 → 3.0.0 → 4.0.0 → 4.1.0 → 4.2.0. |
| `exemplos/` | Cheat `.cht`, shaders CRT/Scanlines/LCD, soft-patching, guia BYOB, biblioteca e perfil de controle em JSON. Nada proprietário. |
| `packaging/` | Scripts `build-core`, `run-backend`, `run-cli-exemplos` (`.bat` + `.sh`) e o banco SQLite inicial vazio. |
| Logos dos fabricantes | `fabricante-*.webp` (imagens do W3 otimizadas) embutidos como data URI no HTML standalone/.exe e nos assets do release; num push de código só-texto a interface cai para os badges de texto `fabricante-*.svg` — ver `apps/desktop-web/assets/logos/README.md`. |

**Nota de marcas:** Xbox é marca da Microsoft; PlayStation/DualSense/
DualShock são marcas da Sony Interactive Entertainment; Nintendo e seus
consoles são marcas da Nintendo; SEGA e seus consoles são marcas da SEGA.
Os logos são usados apenas para identificar sistemas/controles compatíveis
(uso nominativo), sem afiliação, patrocínio ou endosso. O W3Labs-EmulAI é um
produto da W3 Labs, sem vínculo com essas empresas.

## Novidades da 4.2.0 "PS5 Limpo + Wikipédia"

- **O mais limpo possível:** cada tela só com o essencial PS5 (barra superior, tiles, título grande, 1–2 pílulas + `···`). Grades duplicadas, filtros, textos longos e cards redundantes saíram da vista inicial e vivem sob demanda: menu `···`, botões discretos "Biblioteca completa / Todos os consoles e cores / Detalhes e downloads / Todos os controles / Ajustes do controle" e painéis limpos. Biblioteca vazia é um convite único para importar. Nenhuma função removida.
- **Wikipédia (API pública, sem chave):** ao selecionar jogo, console, controle ou fabricante, o EmulAI busca logo/imagem e descrição na Wikipédia (pt → en), mostra no fundo/tile com o degradê PS5 por cima e o crédito+link da fonte. Busca manual "Buscar na Wikipédia" no menu `···` aplica a imagem ao item (salva só a URL neste aparelho, cache local de 30 dias, fallback silencioso offline para a arte própria). Imagens/textos são dos autores/Wikimedia, com as licenças próprias de cada arquivo — nada é embutido no repo/release.

## Novidades da 4.1.0 "PS5"

- **Todas as telas iguais à interface do PS5**, de acordo com o CSS que o
  W3 anexou (export Figma 1920×1075: Discover, Moving Out, Home, Apex,
  Rocket League): fundo tela cheia dinâmico (arte em degradê própria por
  console/fabricante selecionado, sem imagem com copyright) + overlay
  `linear-gradient(67deg, rgba(0,0,0,.49), transparente)`; barra superior
  com abas grandes (semibold `#FBFBFB` / light `#BFBFBF`), busca, engrenagem,
  avatar circular 53px com ponto verde `#1AFF84` e **relógio real ao vivo**;
  fileira de **tiles 106×106** (gap 10, radius 16, `#000016` 70%) com o
  **selecionado crescendo para 181×179** (radius 32, transição suave) e o
  nome ao lado; título light gigante (72px em 1920, letter-spacing
  -.045em); **botões pílula** (altura 78, radius 61,
  `rgba(104,104,104,.5)`) + botão circular `···`; blocos inferiores
  **Must see 257×128** com drop-shadow; cards de info `rgba(0,0,0,.75/.43)`.
- **Biblioteca = Home do PS5** (tiles dos jogos/consoles, Jogar + `···`,
  Must see de favoritos/recentes), **Consoles** com tiles dos 24 sistemas,
  **Emuladores** com tiles PCSX2/RPCS3/Xenia, **Controles** com tiles dos
  17 controles sobre o palco 3D/dinâmico, **BIOS/Saves/Ajustes/wizard** em
  painéis escuros translúcidos no mesmo visual. Navegação por **setas do
  teclado e D-pad/analógico do controle** entre os tiles, foco branco.
- **Fonte Open Sans** oficial embutida (OFL 300/400/600/700, subset pt-BR,
  offline) em tudo — troca declarada: o CSS do W3 manda Open Sans; até a
  4.0.0 era a aproximação Nokia Pure Headline. Logo W3Labs Gaming e IA no
  canto inferior direito mantidas. Tema escuro é o padrão PS5; o claro vira
  variação clara do mesmo layout. Todas as funções da 4.0.0 preservadas.

## Novidades da 4.0.0 "W3Labs Gaming · Electron 3D"

- **Electron substitui o React Native:** app desktop oficial em
  `apps/electron/` (janela 1440×900, instância única, menu em pt-BR),
  empacotado com electron-builder — instalador NSIS + portable no Windows
  x64, AppImage/.deb no Linux. O app mobile React Native foi removido.
- **W3Labs Gaming + dinâmicos + fonte:** logo W3LABS Gaming (imagem exata
  do W3) no splash/rail/topbar/wizard/Sobre/favicon/ícone Electron;
  Xbox Preto, DualSense e GameSir Laranja como controles dinâmicos
  (imagem recortada que inclina com o mouse, flutua e acende os botões
  com clique/teclado/gamepad) ao lado dos 14 modelos 3D; Nokia Pure
  Headline em todos os elementos (aproximação OFL embutida, declarada).
- **Pastas de dados reais e diálogos nativos:** BIOS/ROMs/Saves/States/
  Shaders/Cheats/Patches/Logs criadas em `%APPDATA%\W3Labs-EmulAI\data\`
  (Windows), importação por diálogo nativo do sistema e hash MD5/SHA-256
  calculado localmente pelo processo principal (ponte segura
  `window.w3Electron`, sem expor o sistema de arquivos à interface).
- Mantém da 3.0.0: logos dos fabricantes, wizard de instalação, pacote
  completo com documentação/exemplos/scripts e SQLite inicial vazio.
- Histórico completo em [`docs/CHANGELOG.md`](docs/CHANGELOG.md).

## Arquitetura (monorepo)

```text
apps/
  desktop-web/     Interface (rail de vidro + topbar): Biblioteca,
                   Gerenciador de BIOS, Consoles & Cores, Controles 3D/vetor,
                   Saves & States, Ajustes/Diagnóstico, EmulAI (comandos locais +
                   UnoRouter free-auto, no canto inferior direito), wizard. É o renderer do Electron
                   e também gera o HTML standalone. Logos em assets/logos/
                   (fabricante-*.webp + badges fabricante-*.svg; 24 badges
                   de console originais).
  electron/        App desktop Electron 31 (substitui o React Native da
                   2.0.0/3.0.0): main + preload (window.w3Electron) + IPC
                   validado (pastas de dados, diálogos nativos, hash,
                   registry JSON). Empacota com electron-builder: NSIS +
                   portable (Windows x64), AppImage/.deb (Linux).
core/
  emulation-engine/  C++20 sem dependências: ABI C estável (w3_core_abi.h),
                   bios_loader (parser de manifesto + MD5/SHA-256/CRC32
                   próprios + HLE), wrapper Libretro dinâmico, vídeo/áudio.
services/
  python-backend/  FastAPI: manifesto BIOS, match de biblioteca, sync de
                   saves com ETag/409, EmulAI diagnose/ocr-translate (adapter
                   local honesto), parser DAT No-Intro/Redump.
tools/
  python-cli/      w3_bios_audit, w3_patcher (IPS/BPS), w3_disc_compress
                   (chdman), w3_headless_qa — só stdlib.
schemas/           bios_manifest.json (compartilhado web/Electron/core/backend),
                   bios_manifest.schema.json, sqlite_local_v1.sql (WAL,
                   5 tabelas).
packaging/         Scripts de build/run (core/backend/CLI), SQLite inicial
                   vazio e o empacotamento legado ≤3.0.0 (Neutralinojs +
                   instalador .bat em windows/). O empacotamento oficial
                   da 4.0.0 é o Electron (apps/electron/).
docs/              Guia do usuário, changelog, ERS resumido e matriz RF.
exemplos/          Cheats, shaders, patches, BYOB, biblioteca e perfis.
INSTALACAO.md      Instalação passo a passo (INSTALACAO.txt = texto puro).
```

## Como rodar (desenvolvedores)

**Electron (app desktop, recomendado):** requer Node.js 20+.

```bash
cd apps/electron
npm install
npm start            # abre o app com a interface de apps/desktop-web/
npm run dist:win     # instalador NSIS + portable (rodar no Windows)
npm run dist:linux   # AppImage + .deb
```

Detalhes, segurança da ponte IPC e onde ficam os dados:
[`apps/electron/README.md`](apps/electron/README.md).

**Web (interface completa):** abra `apps/desktop-web/index.html` servido por
qualquer servidor estático, ou o HTML standalone do release (tudo inline, sem
CDN, funciona offline). Sem Electron, a interface usa os fallbacks web
(seletor de arquivos do navegador, armazenamento local).

**Windows (usuário final):** veja a
[instalação](#instalação-passo-a-passo-resumido) acima — instalador NSIS ou
portable, sem WebView2 e sem administrador.

**Backend Python (opcional):**

```bat
packaging\run-backend.bat
```

```bash
./packaging/run-backend.sh
# sobe http://127.0.0.1:8000 — GET /health · GET /api/v1/bios/manifest
# POST /api/v1/bios/validate · POST /api/v1/library/match
# PUT|GET /api/v1/sync/saves/{game_uid}
# POST /api/v1/ai/diagnose · POST /api/v1/ai/ocr-translate
```

**CLI (exemplos prontos):**

```bat
packaging\run-cli-exemplos.bat
```

```bash
./packaging/run-cli-exemplos.sh
python3 tools/python-cli/w3_bios_audit.py ~/minhas-bios
python3 tools/python-cli/w3_patcher.py jogo.rom traducao.ips jogo-pt.rom
python3 tools/python-cli/w3_headless_qa.py
```

**Core C++:**

```bat
packaging\build-core.bat
```

```bash
./packaging/build-core.sh
# equivalente manual:
cmake -S core/emulation-engine -B build/w3core -DCMAKE_BUILD_TYPE=Release
cmake --build build/w3core --config Release
```

**Gerar instalador/portable:** `cd apps/electron && npm run dist:win`
(Windows) — ver [`apps/electron/README.md`](apps/electron/README.md). O
empacotamento antigo via Neutralinojs ficou como legado em
`packaging/README.md`.

## Limites honestos

- **Não executa ROM/BIOS nesta versão:** a arena é cena de teste local
  declarada; quem roda os jogos são os cores Libretro/standalone externos do
  usuário. Ligar os callbacks Libretro de vídeo/áudio/entrada para frame real
  é a fase seguinte do core.
- **Só para PC:** o React Native e o layout de celular foram removidos na
  4.0.0; o cliente oficial é o desktop Electron (Windows/Linux/macOS),
  responsivo de 1024×640 a ultrawide. O HTML standalone é a mesma
  interface de PC no navegador.
- **EmulAI:** comandos/regras locais em pt-BR executam no app; perguntas
  livres usam a **UnoRouter** (modelo `free-auto`, streaming) com a chave
  do próprio usuário — colada em **Ajustes → IA UnoRouter** (criptografada
  neste PC no Electron) ou na variável `UNOROUTER_API_KEY` (`.env.example`).
  Nenhuma chave vai no código/zip/GitHub. Sem chave ou com limite do plano
  free (429/503), ela avisa e segue nos comandos locais. O **OCR é
  demonstração local rotulada** (analisa a cena, não lê texto de ROM).
- Binários de ROM/BIOS/patch nunca são guardados — só metadados e hashes.
- Instalador/portable sem assinatura digital (SmartScreen pode avisar na
  primeira abertura). O Electron embute o Chromium — sem WebView2.
- Marcas/modelos pertencem aos fabricantes; controles são ilustrações
  vetoriais originais fiéis ao layout real e logos são identificação
  nominativa, sem afiliação.

---

**W3 Labs** · W3Labs-EmulAI 4.2.0 "PS5 Limpo + Wikipédia" ·
[Instalação](INSTALACAO.md) · [Guia do usuário](docs/GUIA-DO-USUARIO.md) ·
[Changelog](docs/CHANGELOG.md)
