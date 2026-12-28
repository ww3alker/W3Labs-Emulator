# ERS resumido e matriz RF → implementação (W3Labs-EmulAI 2.0.0)

Fonte: `W3Labs-Emulator_Requirements_Analysis_-_Google_Gemini.pdf`
(ISO/IEC/IEEE 29148, baseline 1.0). Stack alvo: React Native New Architecture
(JSI/Fabric/TurboModules), core nativo C++20 via ABI Libretro, Python 3.12+
FastAPI/CLI/IA, SQLite 3 WAL. Política **BYOB**: nenhuma BIOS/firmware/ROM
proprietária embutida ou linkada; importação pelo usuário, validação por hash,
fallback HLE.

## Matriz resumida

| Grupo RF | Requisito | Onde está nesta entrega | Estado |
| --- | --- | --- | --- |
| BIOS | Importar BIOS/auxiliares (.bin/.rom/.bios/.img/.fw/.keys) | Web: Gerenciador de BIOS; Mobile: BiosManager; CLI audit | ✅ |
| BIOS | Validar SHA-256/MD5/CRC32 + tamanho + região | Web (MD5 JS + SubtleCrypto), Core C++ (implementações próprias), Backend `/bios/validate`, CLI audit | ✅ |
| BIOS | Manifesto declarativo compartilhado | `schemas/bios_manifest.json` + schema; lido por web/core/backend/mobile | ✅ |
| BIOS | Padrão por região, boot completo/fast, HLE com aviso | Web BIOS manager; Core `should_use_hle` | ✅ |
| BIOS | Diagnóstico acionável (ERR_BIOS_*) sem link de download | Web diagnóstico + logs; Backend `/ai/diagnose` | ✅ |
| Cores | Multi-core por sistema, alternável | Web Consoles & Cores; Core registro + wrapper Libretro dinâmico | ✅ registro/wrapper; frame real = fase seguinte |
| Cores | Compactados/streaming, multi-CD, soft-patch, config por jogo | Web biblioteca/detalhe/patches registrados; CLI patcher IPS/BPS | ✅ registro/aplicação CLI; streaming no core = fase seguinte |
| Cores | Ciclo de vida, rewind/fast/slow | Web arena de teste com controles de sessão | ✅ cena de teste declarada |
| Saves | 10 slots + autosave, memcards, cheats .cht | Web Saves & States | ✅ metadados/miniatura |
| Saves | Sync com conflito (ETag/409) | Backend `/sync/saves/{game_uid}` | ✅ em memória; durável = fase seguinte |
| Biblioteca | Scanner/importação, região, favoritos/recentes, busca | Web Biblioteca; Backend `/library/match`; parser DAT | ✅ |
| Controles | Gamepads físicos, remapeamento, perfis, taxa | Web controles vetor + Gamepad API | ✅ |
| Controles | Controle virtual touch editável | Web editor touch; Mobile VirtualGamepad | ✅ |
| Vídeo/áudio | Shaders CRT/Scanlines/LCD/xBRZ, preview | Web shader preview canvas; Mobile ShaderPicker | ✅ preview |
| Python API | Catálogo/match/sync/patch/IA | Backend FastAPI (5 endpoints do documento) | ✅ |
| CLI | Audit, patcher, compressão CHD, QA headless | `tools/python-cli/` | ✅ IPS/BPS; UPS/xDelta detectados; CHD via chdman externo |
| EmulAI | Diagnóstico, guia, organização, comandos | Web chat canto inferior direito; Backend diagnose | ✅ local/regras |
| EmulAI | OCR + tradução em tempo real | Adapter local rotulado (web + backend) | ⚠️ demonstração local; modelo real = fase seguinte |
| Mobile | RN New Architecture, JSI/TurboModules | `apps/mobile/` código-fonte + stubs nativos | ⚠️ não compilado aqui |
| Persistência | SQLite WAL 5 tabelas | `schemas/sqlite_local_v1.sql` validado | ✅ schema; app web usa localStorage/IndexedDB |
| Offline | Funcionar sem internet | Web standalone sem CDN; IA local | ✅ |

## RNF atendidos

- Sem binários proprietários no repositório (só texto UTF-8 + SVG).
- Validação criptográfica local; backend nunca recebe binário de BIOS.
- Interface responsiva (desktop/mobile), `prefers-reduced-motion`, pt-BR.
- Testes automatizados: web headless, core C++ (52 verificações), backend
  pytest, CLI pytest.

## Roadmap (fases seguintes)

1. Ligar callbacks Libretro (vídeo/áudio/entrada) no core e frame real.
2. Compilar mobile (Android/iOS), document picker SAF/Sandbox, SQLite no app.
3. OCR/tradução com modelo on-device; guia tático com contexto de frame.
4. Sync durável + contas; telemetria opt-in.
5. UPS/xDelta no patcher; conversão CHD/RVZ integrada.
