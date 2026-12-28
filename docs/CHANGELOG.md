# W3Labs-EmulAI — Histórico de versões (Changelog)

Todas as versões do hub de emulação da **W3 Labs**. Política permanente em
todas elas: **BYOB** — nenhuma BIOS, firmware ou ROM proprietária é embutida
ou linkada; o usuário importa os próprios arquivos e a validação é por hash.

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
