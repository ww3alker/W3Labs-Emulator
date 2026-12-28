# W3Labs-EmulAI 2.0.0 — BIOS BYOB + Controles em Vetor

Reconstrução completa do projeto conforme a ERS de requisitos: **interface
nova**, **controles 100% em vetor**, **gerenciador de BIOS BYOB** com validação
por hash, monorepo com core C++20, backend Python/FastAPI, CLI e app mobile
React Native.

## Novidades da 2.0.0

- **Interface nova:** rail lateral de vidro + topbar, Liquid Glass suave,
  ícones Material Design, animações spring/aurora, tema claro/escuro e a
  **EmulAI** no canto inferior direito executando comandos e diagnosticando a
  partir do estado real (BIOS faltando, perfil, biblioteca).
- **Controles em vetor:** os 8 modelos redesenhados como SVG detalhado e fiel
  (Xbox Series branco, Xbox 360, DualSense, DualShock 4, DualShock 2, PS1
  Original sem analógicos, GameSir G8 e X2) — cada botão/stick/D-pad/gatilho é
  elemento vetorial clicável que acende; teclado e controle físico (Gamepad
  API) acendem o desenho ao vivo. Perfis 1–4, Luzes, Gatilhos, Sticks com
  gráfico Entrada/Saída, remapeamento + camada Shift, taxa 250/500/1000Hz e
  editor de controle virtual touch.
- **BIOS BYOB (traga a sua):** importe arquivos do seu próprio console; o app
  calcula MD5 + SHA-256 localmente, classifica
  Verificado/Compatível/Corrompido contra o manifesto de hashes (12 sistemas),
  detecta região, define padrão por região, HLE com aviso, boot completo/fast
  boot, auxiliares `.keys`/`.fw` e diagnóstico acionável. **Nenhuma BIOS,
  firmware ou ROM é embutida ou linkada**; só metadados/hash são guardados.
- **Biblioteca:** importação de ROMs cartucho/disco, região, favoritos,
  recentes, status BIOS, config por jogo e patches registrados
  (soft-patching).
- **Saves & States:** 10 slots + autosave, memcards, cheats `.cht`, shaders
  CRT/Scanlines/LCD/xBRZ com prévia, rewind/fast-forward/slow-mo/multi-CD na
  arena de teste.
- **Monorepo completo no repositório:** `apps/desktop-web`, `apps/mobile`
  (React Native TS, JSI/TurboModules), `core/emulation-engine` (C++20, ABI
  Libretro, validação de BIOS), `services/python-backend` (FastAPI, 5
  endpoints), `tools/python-cli` (audit/patcher IPS-BPS/QA) e `schemas/`
  (manifesto + JSON Schema + SQLite WAL).

## Como usar o .exe

1. Baixe `W3Labs-EmulAI-Windows.zip` (ou o `W3Labs-EmulAI.exe` solto —
   executável único portátil, recursos embutidos, sem instalar nada).
2. Extraia e dê dois cliques em `W3Labs-EmulAI.exe`.
3. Biblioteca, registro de BIOS (só hashes), perfis e configurações ficam
   salvos localmente.

**Requisito:** Microsoft Edge **WebView2 Runtime** (já vem no Windows 10/11
atualizados). **SmartScreen:** sem assinatura digital, o Windows pode avisar
na primeira abertura — *Mais informações → Executar assim mesmo*.

## Arquivos deste release

| Arquivo | Tamanho | SHA-256 |
| --- | --- | --- |
| `W3Labs-EmulAI.exe` | 2.854.912 bytes (~2,7 MB) | `4bc54214d0247053e76dd09877f3ee93c9f7135896a1a9ac7fa8ce884907dcbd` |
| `W3Labs-EmulAI-Windows.zip` | 1.310.753 bytes (~1,3 MB) | `9193432ae3f78cf7ac390896a888cc31b4281ed9edc409ebdcbbce4c0c5e54fb` |
| `W3Labs-EmulAI.html` | 270.497 bytes (~264 KB) | `c24db89ef956d8538407c2121f54a2aae9898b5e9137a71e03e58428e7d3b15b` |

## Limites honestos

- **Sem ROM/BIOS/core incluído:** quem roda os jogos são os cores
  Libretro/standalone externos do usuário; a arena é cena de teste local
  declarada e os callbacks Libretro de frame real são a fase seguinte do core.
- EmulAI é IA local de comandos/regras; OCR é demonstração local rotulada.
- App mobile está em código-fonte (não compilado neste ambiente).
- Controles são ilustrações vetoriais originais fiéis ao layout real; marcas e
  modelos pertencem aos fabricantes.

---

**W3 Labs** · W3Labs-EmulAI V2.0.0 · Windows 64 bits
