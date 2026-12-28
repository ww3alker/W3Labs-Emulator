# W3Labs-EmulAI 3.0.0 "Edição Completa"

Hub de emulação multiplataforma da **W3 Labs**: interface Liquid Glass com
**logos dos fabricantes** (Xbox, PlayStation, Nintendo, SEGA), controles
**100% em vetor**, gerenciador de BIOS **BYOB** (Bring Your Own BIOS),
**assistente de instalação** na primeira abertura, **instalador passo a passo
no Windows**, core nativo C++20, backend Python/FastAPI, CLI de ferramentas e
app mobile React Native (New Architecture).

> **BYOB — nenhuma BIOS, firmware ou ROM proprietária é embutida ou linkada.**
> O software importa arquivos do próprio usuário, valida por
> SHA-256/MD5/CRC32 + tamanho + região contra um manifesto declarativo de
> hashes e oferece fallback HLE onde aplicável. Binários de BIOS nunca são
> enviados ao backend — só hashes.

## Instalação (passo a passo resumido)

Guia completo, numerado e em pt-BR: **[INSTALACAO.md](INSTALACAO.md)**
(versão texto puro para o zip: `INSTALACAO.txt`).

1. **Baixe o pacote completo** `W3Labs-EmulAI-3.0.0-Completo.zip` na página de
   releases do projeto (recomendado). Alternativas: `W3Labs-EmulAI.exe` solto
   (portátil, sem instalar), `W3Labs-EmulAI.html` solto (abre no navegador,
   offline) ou o código-fonte (desenvolvedores).
2. **Extraia o zip** (botão direito → *Extrair tudo...*). Não rode de dentro
   do zip.
3. **Instale:** dois cliques em `Instalar-W3Labs-EmulAI.bat`. Ele cria
   `%USERPROFILE%\W3Labs-EmulAI\` com `BIOS`, `ROMs`, `Saves`, `States`,
   `Shaders`, `Cheats`, `Patches` e `Logs`, copia o `.exe`, cria atalhos na
   Área de Trabalho e no Menu Iniciar, verifica o WebView2 e pergunta se quer
   abrir agora. Sem administrador, sem baixar nada, sem apagar dados.
   *Sem instalar:* dois cliques direto no `W3Labs-EmulAI.exe` portátil.
4. **SmartScreen:** sem assinatura digital, o Windows pode avisar na primeira
   abertura — *Mais informações → Executar assim mesmo*.
   **WebView2:** já vem no Windows 10/11 atualizados; se faltar, o instalador
   orienta com o link oficial da Microsoft.
5. **Primeira abertura:** o **assistente de instalação** guia tema, pasta de
   dados, importar BIOS, importar jogos e controle — etapa por etapa, com
   opção de pular e refazer depois em Ajustes.
6. **Importe sua BIOS (BYOB)** extraída do seu próprio console (validação por
   hash na hora; guia em
   [`exemplos/bios/README-BYOB.md`](exemplos/bios/README-BYOB.md)) e **seus
   jogos** na Biblioteca. Conecte o controle por USB/Bluetooth e teste na
   tela Controles.
7. **Desinstalar:** `Desinstalar-W3Labs-EmulAI.bat` remove atalhos, pergunta
   antes de apagar o programa e **preserva BIOS/ROMs/Saves por padrão**.

## O que tem no pacote completo

| Item | Descrição |
| --- | --- |
| `W3Labs-EmulAI.exe` | Programa Windows 64 bits, executável único portátil (recursos embutidos, janela WebView2). |
| `W3Labs-EmulAI.html` | Interface completa em um HTML standalone, offline, sem CDN. |
| `Instalar-W3Labs-EmulAI.bat` / `Desinstalar-W3Labs-EmulAI.bat` | Instalador/desinstalador passo a passo (fonte em `packaging/windows/`). |
| `INSTALACAO.md` / `INSTALACAO.txt` | Instalação numerada completa (Markdown + texto puro). |
| `docs/GUIA-DO-USUARIO.md` | Guia de todas as telas e comandos da EmulAI. |
| `docs/CHANGELOG.md` | Histórico 1.0.0 → 1.1.0 → 2.0.0 → 3.0.0. |
| `exemplos/` | Cheat `.cht`, shaders CRT/Scanlines/LCD, soft-patching, guia BYOB, biblioteca e perfil de controle em JSON. Nada proprietário. |
| `packaging/` | Scripts `build-core`, `run-backend`, `run-cli-exemplos` (`.bat` + `.sh`) e o banco SQLite inicial vazio. |
| Logos dos fabricantes | `fabricante-*.webp` (imagens do W3 otimizadas) embutidos como data URI no HTML standalone/.exe e nos assets do release; num push de código só-texto a interface cai para os badges de texto `fabricante-*.svg` — ver `apps/desktop-web/assets/logos/README.md`. |

**Nota de marcas:** Xbox é marca da Microsoft; PlayStation/DualSense/
DualShock são marcas da Sony Interactive Entertainment; Nintendo e seus
consoles são marcas da Nintendo; SEGA e seus consoles são marcas da SEGA.
Os logos são usados apenas para identificar sistemas/controles compatíveis
(uso nominativo), sem afiliação, patrocínio ou endosso. O W3Labs-EmulAI é um
produto da W3 Labs, sem vínculo com essas empresas.

## Novidades da 3.0.0

- **Logos dos fabricantes** (Xbox/PlayStation/Nintendo/SEGA) nos
  filtros/agrupamento por fabricante da Biblioteca e de Consoles, nos cards
  de BIOS/consoles, no assistente de instalação e em Ajustes/Sobre.
- **Assistente de instalação (wizard)** na primeira abertura.
- **Instalador + desinstalador** passo a passo no Windows, com pastas de
  dados, atalhos e verificação do WebView2.
- **Pacote completo** com documentação, exemplos reais, scripts e SQLite
  inicial vazio.
- Histórico completo em [`docs/CHANGELOG.md`](docs/CHANGELOG.md).

## Arquitetura (monorepo)

```text
apps/
  desktop-web/     Interface (rail de vidro + topbar): Biblioteca,
                   Gerenciador de BIOS, Consoles & Cores, Controles vetor,
                   Saves & States, Ajustes/Diagnóstico, EmulAI (IA local no
                   canto inferior direito), wizard. Gera o HTML standalone
                   e o .exe. Logos em assets/logos/ (fabricante-*.webp +
                   badges fabricante-*.svg; 24 badges de console originais).
  mobile/          React Native 0.76+ TypeScript (Fabric/JSI/TurboModules):
                   screens, components, native specs, store, services,
                   android/ (Kotlin + CMake) e ios/ (Swift).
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
schemas/           bios_manifest.json (compartilhado web/core/backend/mobile),
                   bios_manifest.schema.json, sqlite_local_v1.sql (WAL,
                   5 tabelas).
packaging/         Empacotamento Windows (.exe único via Neutralinojs),
                   instalador/desinstalador (windows/), scripts de
                   build/run e W3Labs-EmulAI-inicial.sqlite (banco vazio
                   gerado do schema; binário do pacote completo, fora do
                   repositório de código).
docs/              Guia do usuário, changelog, ERS resumido e matriz RF.
exemplos/          Cheats, shaders, patches, BYOB, biblioteca e perfis.
INSTALACAO.md      Instalação passo a passo (INSTALACAO.txt = texto puro).
```

## Como rodar (desenvolvedores)

**Web (interface completa):** abra `apps/desktop-web/index.html` servido por
qualquer servidor estático, ou o HTML standalone do release (tudo inline, sem
CDN, funciona offline).

**Windows:** veja a [instalação](#instalação-passo-a-passo-resumido) acima.
Requer Microsoft Edge WebView2 Runtime (já vem no Windows 10/11 atualizado).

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

**Mobile:** ver `apps/mobile/README.md` (não compilado neste ambiente).

**Gerar o .exe:** ver `packaging/README.md`.

## Limites honestos

- **Não executa ROM/BIOS nesta versão:** a arena é cena de teste local
  declarada; quem roda os jogos são os cores Libretro/standalone externos do
  usuário. Ligar os callbacks Libretro de vídeo/áudio/entrada para frame real
  é a fase seguinte do core.
- **App mobile em código-fonte** (não compilado neste ambiente; requer
  Android SDK/Xcode).
- **EmulAI é IA local** de comandos/regras em pt-BR, não modelo online; o
  **OCR é demonstração local rotulada** (analisa a cena, não lê texto de ROM).
- Binários de ROM/BIOS/patch nunca são guardados — só metadados e hashes.
- `.exe` sem assinatura digital (SmartScreen pode avisar); requer WebView2.
- Marcas/modelos pertencem aos fabricantes; controles são ilustrações
  vetoriais originais fiéis ao layout real e logos são identificação
  nominativa, sem afiliação.

---

**W3 Labs** · W3Labs-EmulAI 3.0.0 "Edição Completa" ·
[Instalação](INSTALACAO.md) · [Guia do usuário](docs/GUIA-DO-USUARIO.md) ·
[Changelog](docs/CHANGELOG.md)
