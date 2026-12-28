# W3Labs-EmulAI 2.0.0 — Core de emulação (C++20)

Core nativo do W3Labs-EmulAI: contrato C ABI estável, validação de BIOS
**BYOB** (bring your own BIOS) e carregamento dinâmico opcional de cores
**Libretro** externos. Nenhuma BIOS, ROM, firmware ou chave proprietária é
embutida, baixada ou linkada por este código — o usuário importa os próprios
arquivos e o core só confere nome, tamanho, região e hashes contra o
manifesto declarativo compartilhado.

## Arquitetura

```
core/emulation-engine/
├── include/
│   └── w3_core_abi.h          # contrato C ABI (versão 1)
├── src/
│   ├── w3_core_abi.cpp        # implementação da ABI (liga os módulos)
│   ├── bios_loader/           # manifesto JSON + MD5/SHA-256/CRC32 próprios
│   │   ├── bios_loader.hpp    #   + validação VERIFIED/ALTERNATIVE/
│   │   └── bios_loader.cpp    #     CORRUPTED/MISSING e fallback HLE
│   ├── cores/                 # wrapper Libretro (dlopen / LoadLibrary)
│   │   ├── libretro_wrapper.hpp
│   │   └── libretro_wrapper.cpp
│   └── video_audio/           # framebuffer + ring-buffer de áudio (sem GPU)
│       ├── video_audio.hpp
│       └── video_audio.cpp
├── tests/test_main.cpp        # testes sem framework externo
└── CMakeLists.txt             # biblioteca w3core + executável w3_core_tests

../../schemas/
├── bios_manifest.json         # manifesto BYOB (só nomes/tamanhos/hashes)
├── bios_manifest.schema.json  # JSON Schema do manifesto
└── sqlite_local_v1.sql        # DDL SQLite (WAL) do banco local
```

### Fluxo de boot

1. `w3_core_create` com sistema, caminho do manifesto, pasta de BIOS (BYOB),
   core Libretro opcional e modo de boot (`FULL` completo, `FAST` rápido ou
   `HLE` sem BIOS).
2. `w3_core_validate_bios` / `w3_core_load_bios`: valida tamanho +
   MD5/SHA-256 + região contra `schemas/bios_manifest.json`. Status:
   `VERIFIED` (hash confere, prioridade 1), `ALTERNATIVE` (região/revisão
   alternativa, renomeado com hash certo, ou só tamanho confere quando o
   manifesto não tem hash), `CORRUPTED`, `MISSING` (com flag de fallback HLE
   quando o sistema suporta). Arquivos auxiliares (ex.: `dc_flash.bin`,
   `prod.keys`) são marcados `auxiliary` no manifesto.
3. `w3_core_load_game` carrega o core Libretro externo (arquivo esperado por
   sistema no registro em `src/cores/`, ex.: `mednafen_psx_libretro.so`) e o
   jogo do usuário. `w3_core_run_frame`, `set_input`, save state
   (`serialize`/`deserialize`) e `set_cheat` delegam ao core.
4. Erros têm códigos estáveis (`ERR_BIOS_MISSING`, `ERR_BIOS_CORRUPTED`,
   `ERR_CORE_MISSING`, …), os mesmos gravados em `boot_diagnostics` no
   SQLite local.

### Banco local

`schemas/sqlite_local_v1.sql` (SQLite, WAL): `bios_registry`,
`games_library`, `save_records`, `controller_profiles` e
`boot_diagnostics`, com hashes, região/status com `CHECK`, FKs, playtime,
config por jogo em JSON e layout de controle em JSON. Guarda só metadados —
nunca conteúdo de BIOS/ROM.

## Build e testes

Requer CMake ≥ 3.20 e compilador C++20 (g++/clang++/MSVC). Sem dependências
externas.

```sh
cmake -S core/emulation-engine -B /tmp/w3core-build
cmake --build /tmp/w3core-build
/tmp/w3core-build/w3_core_tests   # ou: ctest --test-dir /tmp/w3core-build
```

Os testes cobrem vetores conhecidos de SHA-256/MD5/CRC32, o parsing do
manifesto real, validação de arquivos sintéticos (tamanho certo/hash
divergente → `CORRUPTED`; tamanho errado → `CORRUPTED`; hash certo →
`VERIFIED`; ausente → `MISSING` + HLE), a ABI C, o registro de cores e as
conversões de vídeo/áudio.

## Limites honestos

- **Nenhum emulador é implementado aqui.** A emulação em si vem de cores
  Libretro **externos**, instalados/importados pelo usuário. Sem core
  presente, `load_game`/`run_frame` retornam `ERR_CORE_MISSING` — o código
  nunca finge emular.
- **Cores pesados são externos e opcionais**: PS2, PS3, GameCube, Xbox,
  Xbox 360 e Switch dependem de cores/emuladores externos pesados
  (pcsx2, rpcs3, dolphin, xemu, xenia, ryujinx no registro), com requisitos
  próprios de hardware e firmware do usuário. Eles não são embutidos nem
  baixados pelo app.
- **Callbacks Libretro ainda não ligados**: `retro_set_video_refresh`,
  `retro_set_audio_sample_batch` e `retro_set_input_state` ainda não são
  registrados pelo wrapper; por isso `run_frame` ainda não entrega
  frame/áudio reais mesmo com core presente. As estruturas
  `W3VideoFrame`/`W3AudioBuffer` e as conversões em `video_audio/` já
  existem para essa ligação. Entrada é armazenada (`set_input`), mas ainda
  não é servida ao core.
- **Hashes do manifesto**: só constam os hashes conhecidos e citados
  (PS1 `scph5501.bin`/`scph5500.bin` e o MD5 do `mcpx_1.0.bin` do Xbox).
  Nos demais, `md5`/`sha256` são `null` de propósito — a validação então é
  parcial (nome + tamanho) e o status é `ALTERNATIVE`, nunca `VERIFIED`.
- **HLE** é fallback de compatibilidade reduzida onde o manifesto indica;
  PS2, Saturn e Xbox não têm fallback HLE confiável e exigem a BIOS do
  usuário. PS3/Xbox 360/PSP/Switch não usam BIOS neste manifesto (chaves do
  Switch são auxiliares BYOB, nunca embutidas).
- O parser JSON é mínimo e próprio (suficiente para o manifesto; sem pares
  substitutos `\u` fora do BMP). MD5 é usado só para conferência de
  identidade contra o manifesto, não para segurança.
