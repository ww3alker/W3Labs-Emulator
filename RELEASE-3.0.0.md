# W3Labs-EmulAI 3.0.0 "Edição Completa" — W3 Labs


## Instalação — passo a passo resumido (comece por aqui)

1. **Baixe o `W3Labs-EmulAI-Windows-Completo.zip`** (recomendado) nos arquivos
   deste release. Alternativas: `W3Labs-EmulAI.exe` solto (portátil, sem
   instalar) ou `W3Labs-EmulAI.html` solto (abre no navegador, offline).
2. **Extraia o zip** (botão direito → *Extrair tudo...*). Não rode o programa
   de dentro do zip.
3. **Dois cliques em `Instalar-W3Labs-EmulAI.bat`.** O instalador mostra cada
   etapa numerada: procura o `.exe`, cria `%USERPROFILE%\W3Labs-EmulAI\` com
   `BIOS`, `ROMs`, `Saves`, `States`, `Shaders`, `Cheats`, `Patches` e
   `Logs`, copia o programa, cria atalhos na Área de Trabalho e no Menu
   Iniciar, verifica o WebView2 e pergunta se quer abrir agora. Sem
   administrador, sem baixar nada, sem apagar dados.
   *Sem instalar:* dois cliques direto no `W3Labs-EmulAI.exe`.
4. **SmartScreen** ("O Windows protegeu o seu PC"): como o `.exe` não tem
   assinatura digital, clique em **Mais informações → Executar assim mesmo**
   na primeira abertura.
5. **WebView2:** já vem no Windows 10/11 atualizados. Se faltar, o instalador
   orienta com o link oficial gratuito da Microsoft
   (<https://developer.microsoft.com/pt-br/microsoft-edge/webview2/>).
6. **Primeira abertura:** o **assistente de instalação** guia você em 7
   etapas — boas-vindas, requisitos, pastas, importar BIOS, importar jogos,
   controle e tema/concluir. Dá para pular etapas e refazer depois em
   Ajustes → Assistente de instalação.
7. **BIOS é BYOB (traga a sua):** importe a BIOS extraída do **seu próprio
   console**; o app valida por hash (MD5/SHA-256) localmente. Nenhuma
   BIOS/ROM é incluída ou baixada. Guia: `exemplos/bios/README-BYOB.md`
   dentro do pacote.
8. **Desinstalar:** `Desinstalar-W3Labs-EmulAI.bat` remove atalhos, pergunta
   antes de apagar o programa e **preserva BIOS/ROMs/Saves por padrão**.

Guia completo numerado: `INSTALACAO.md` / `INSTALACAO.txt` no pacote.
Guia de todas as telas: `docs/GUIA-DO-USUARIO.md`.

## Novidades da 3.0.0 "Edição Completa"

- **Logos dos fabricantes e consoles** (Xbox/Microsoft, PlayStation/Sony,
  Nintendo, SEGA e demais sistemas) identificando cada console na tela
  Consoles & Cores e na Biblioteca. Uso nominativo, sem afiliação,
  patrocínio ou endosso dos fabricantes; as imagens otimizadas
  (`fabricante-*.webp`) vão embutidas no HTML standalone/.exe deste release,
  com badges de texto `fabricante-*.svg` como fallback no código-fonte.
- **Assistente de instalação (wizard)** na primeira abertura, antes da
  interface principal: boas-vindas com logos, requisitos, pastas, importar
  BIOS (validador real), importar jogos (scanner real), controle vetor com
  teste ao vivo e tema/concluir — pular etapas, não mostrar novamente e
  reabrir em Ajustes. Quem já tem dados não é bloqueado.
- **Instalador passo a passo no Windows** com pastas de dados
  (BIOS/ROMs/Saves/States/Shaders/Cheats/Patches/Logs), atalhos na Área de
  Trabalho e no Menu Iniciar e verificação do WebView2 — sem administrador,
  sem download, sem apagar dados.
- **Desinstalador** que preserva BIOS/ROMs/Saves por padrão (apagar dados
  exige digitar a confirmação explícita).
- **Pacote completo** num zip só: programa, HTML, instalador, documentação,
  exemplos e scripts (tabela abaixo).
- **Documentação completa:** instalação numerada (`.md` + `.txt`), guia do
  usuário de todas as telas/comandos da EmulAI e changelog
  1.0.0 → 1.1.0 → 2.0.0 → 3.0.0.
- **Exemplos reais** (nada proprietário): cheat `.cht`, shaders
  CRT/Scanlines/LCD comentados, guia de soft-patching, guia BYOB, biblioteca
  e perfil de controle em JSON.
- **Scripts de build/run** `.bat`/`.sh`: core C++ (CMake), backend FastAPI
  (venv + uvicorn) e exemplos da CLI (audit/patcher/QA).
- **Banco SQLite inicial vazio** gerado do schema (5 tabelas, WAL) dentro do
  pacote completo.

Tudo da 2.0.0 continua: interface Liquid Glass, controles 100% em vetor
(8 modelos interativos, Gamepad API ao vivo), gerenciador de BIOS BYOB com
validação por hash (12 sistemas), Biblioteca, Saves & States, EmulAI local
que executa comandos, monorepo com core C++20, backend FastAPI, CLI e app
mobile em código-fonte.

## Arquivos deste release

| Arquivo | Para quem | Tamanho | SHA-256 |
| --- | --- | --- | --- |
| `W3Labs-EmulAI-Windows-Completo.zip` | Quase todo mundo (recomendado) | 5.824.263 bytes (~5,6 MB; 172 arquivos, 8,2 MB descompactado) | `327bbf3aacfab5293ae92a2938e33e909c2671d6abe53a441791a80e1cdeef66` |
| `W3Labs-EmulAI.exe` | Quem só quer abrir rápido (portátil) | 2.948.608 bytes (~2,8 MB) | `9fee956f83deafd6c06ccad17c4369566a8b9cd557e0a8db7a1464ad0f6378d5` |
| `W3Labs-EmulAI-Projeto-Completo.zip` | Código-fonte completo (monorepo, 157 arquivos) | 298.172 bytes (~291 KB) | `1af72037e88d93fff6c39ee7a5ed23fa55d183dacdbe79731a0b1bc8c94fb8df` |
| `W3Labs-EmulAI.html` | Testar no navegador / fora do Windows | 364.029 bytes (~356 KB) | `310d06a0ae1903774d114325fef4e50407ea361956814cdfcafeaad8f830e1fc` |
| `INSTALACAO.md` | Passo a passo solto, ler antes de baixar o resto | 15.386 bytes | `75b0b302a103dff9be64c8bc4a632fdcbca6e942b2649be603a1efe1f987fee0` |

## Conteúdo do pacote completo

| Dentro do zip | O que é |
| --- | --- |
| `W3Labs-EmulAI.exe` | Programa Windows 64 bits, executável único portátil (WebView2). |
| `W3Labs-EmulAI.html` | Interface completa em HTML standalone offline. |
| `Instalar-W3Labs-EmulAI.bat` | Instalador passo a passo (pastas, atalhos, WebView2). |
| `Desinstalar-W3Labs-EmulAI.bat` | Desinstalador que preserva seus dados por padrão. |
| `INSTALACAO.md` / `INSTALACAO.txt` | Instalação numerada completa (Markdown + texto puro). |
| `docs/GUIA-DO-USUARIO.md` | Guia de todas as telas e comandos da EmulAI. |
| `docs/CHANGELOG.md` | Histórico de versões. |
| `exemplos/cheats/exemplo.cht` | Cheat de exemplo válido e comentado. |
| `exemplos/shaders/` | Presets CRT/Scanlines/LCD (`.glslp`/`.slangp`) + passes `.glsl`. |
| `exemplos/patches/README.md` | Soft-patching explicado + patcher da CLI. |
| `exemplos/bios/README-BYOB.md` | Como extrair a BIOS do seu console (geral, sem download) + nomes esperados. |
| `exemplos/biblioteca/exemplo-biblioteca.json` | Biblioteca de exemplo em JSON. |
| `exemplos/perfis-controle/perfil-exemplo.json` | Perfil de controle de exemplo em JSON. |
| `packaging/windows/` | Fonte do instalador/desinstalador. |
| `packaging/build-core.bat`/`.sh` | Compila o core C++20 via CMake e roda os testes. |
| `packaging/run-backend.bat`/`.sh` | Sobe o backend FastAPI (venv + uvicorn). |
| `packaging/run-cli-exemplos.bat`/`.sh` | Exemplos de audit/patcher/QA com dados sintéticos. |
| `packaging/W3Labs-EmulAI-inicial.sqlite` | Banco SQLite inicial vazio (schema v1, WAL) — binário do pacote, fora do repositório de código. |
| `projeto/` | Código-fonte completo do monorepo (apps, core C++, backend, CLI, schemas, exemplos, docs). |
| `screenshots/` | 8 capturas reais da 3.0.0 (wizard, biblioteca, consoles, BIOS, controles, IA, mobile). |
| `SHA256SUMS.txt` | Hashes dos arquivos principais para conferir a integridade. |
| Logos dos fabricantes/consoles | `fabricante-*.webp` embutidos no HTML/.exe; badges `fabricante-*.svg` no código-fonte. |

## Requisitos

- Windows 10/11 **64 bits** (para o `.exe`) ou navegador moderno (para o
  HTML).
- Microsoft Edge **WebView2 Runtime** (já vem no Windows atualizado).
- Python 3.12+ **só** para backend/CLI opcionais; CMake 3.20+ e compilador
  C++ **só** para compilar o core.

## Limites honestos

- **Sem ROM/BIOS/core incluído (BYOB):** quem roda os jogos são os cores
  Libretro/standalone externos do usuário; nesta versão o EmulAI organiza
  biblioteca, BIOS, controles, saves e diagnóstico, e a arena é cena de
  teste local declarada — **ainda não executa ROM/BIOS**. Callbacks Libretro
  de frame real são a fase seguinte do core.
- EmulAI é IA **local** de comandos/regras em pt-BR; **OCR é demonstração
  local rotulada**, sem modelo real.
- App mobile está em **código-fonte** (não compilado neste ambiente).
- `.exe` **sem assinatura digital** (SmartScreen pode avisar na primeira
  abertura).
- Marcas e logos pertencem aos fabricantes (Microsoft, Sony, Nintendo,
  SEGA, GameSir); uso apenas para identificação, sem afiliação. Controles
  são ilustrações vetoriais originais fiéis ao layout real.

---

**W3 Labs** · W3Labs-EmulAI 3.0.0 "Edição Completa" · Windows 64 bits
