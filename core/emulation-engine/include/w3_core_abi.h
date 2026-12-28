/*
 * w3_core_abi.h — Contrato C ABI estável do W3Labs-EmulAI 2.0.0
 * Stable C ABI contract for the W3Labs-EmulAI emulation core.
 *
 * Regras / Rules:
 *  - BYOB: nenhuma BIOS/ROM/firmware proprietário é embutido ou baixado.
 *    O usuário importa os próprios arquivos; o core só valida hashes.
 *  - Nenhuma função finge emular: sem um core Libretro externo carregado,
 *    load_game/run_frame retornam ERR_CORE_MISSING.
 *  - Strings retornadas são de propriedade do core (válidas até destroy
 *    ou até a próxima chamada que as substitua). Não liberar (free).
 *  - ABI versionada: W3_CORE_ABI_VERSION. Mudanças incompatíveis sobem a versão.
 */
#ifndef W3_CORE_ABI_H
#define W3_CORE_ABI_H

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define W3_CORE_ABI_VERSION 1u

/* ------------------------------------------------------------------ */
/* Sistemas / Systems                                                  */
/* ------------------------------------------------------------------ */
typedef enum W3SystemId {
    W3_SYSTEM_UNKNOWN = 0,
    W3_SYSTEM_PS1,
    W3_SYSTEM_PS2,
    W3_SYSTEM_PSP,
    W3_SYSTEM_PS3,
    W3_SYSTEM_GBA,
    W3_SYSTEM_NDS,
    W3_SYSTEM_SATURN,
    W3_SYSTEM_DREAMCAST,
    W3_SYSTEM_GAMECUBE,
    W3_SYSTEM_XBOX,
    W3_SYSTEM_XBOX360,
    W3_SYSTEM_SWITCH
} W3SystemId;

/* Modo de boot / Boot mode:
 *  FULL: boot completo com BIOS (animação/logo do sistema, quando houver)
 *  FAST: boot rápido com BIOS (pula a animação)
 *  HLE : sem BIOS, emulação de alto nível (fallback, com aviso)        */
typedef enum W3BootMode {
    W3_BOOT_FULL = 0,
    W3_BOOT_FAST = 1,
    W3_BOOT_HLE  = 2
} W3BootMode;

/* Códigos de erro / Error codes (também usados em boot_diagnostics) */
typedef enum W3ErrorCode {
    W3_OK = 0,
    W3_ERR_BIOS_MISSING = 1,        /* ERR_BIOS_MISSING          */
    W3_ERR_BIOS_CORRUPTED = 2,      /* ERR_BIOS_CORRUPTED        */
    W3_ERR_BIOS_REGION_MISMATCH = 3,/* ERR_BIOS_REGION_MISMATCH  */
    W3_ERR_CORE_MISSING = 4,        /* ERR_CORE_MISSING          */
    W3_ERR_CORE_LOAD_FAILED = 5,    /* ERR_CORE_LOAD_FAILED      */
    W3_ERR_GAME_NOT_FOUND = 6,      /* ERR_GAME_NOT_FOUND        */
    W3_ERR_GAME_UNSUPPORTED = 7,    /* ERR_GAME_UNSUPPORTED      */
    W3_ERR_SAVE_FAILED = 8,         /* ERR_SAVE_FAILED           */
    W3_ERR_INVALID_ARGUMENT = 9,
    W3_ERR_UNKNOWN = 10             /* ERR_UNKNOWN               */
} W3ErrorCode;

/* Resultado da validação de BIOS / BIOS validation status */
typedef enum W3BiosStatus {
    W3_BIOS_VERIFIED = 0,    /* hash confere com o manifesto (prioridade 1)   */
    W3_BIOS_ALTERNATIVE = 1, /* válido, mas região/revisão alternativa, ou
                                hash não consta no manifesto (só tamanho ok) */
    W3_BIOS_CORRUPTED = 2,   /* tamanho ou hash diverge do manifesto          */
    W3_BIOS_MISSING = 3      /* arquivo ausente                               */
} W3BiosStatus;

typedef struct W3BiosValidationResult {
    W3BiosStatus status;
    char region[16];         /* "NTSC-U"/"NTSC-J"/"PAL"/"ANY"/"" se desconhecida */
    char matched_name[128];  /* canonical_name casado no manifesto, ou ""        */
    char sha256_hex[65];     /* hash calculado do arquivo ("" se ausente)        */
    char md5_hex[33];
    uint32_t crc32;
    uint64_t size_bytes;
    int hle_fallback_available; /* 1 se o sistema aceita HLE sem BIOS          */
    char message[256];          /* diagnóstico legível (pt-BR)                 */
} W3BiosValidationResult;

/* ------------------------------------------------------------------ */
/* Entrada / Input — estado de um controle em um frame                 */
/* ------------------------------------------------------------------ */
typedef struct W3InputState {
    uint32_t buttons;        /* bitmask W3_BUTTON_*                          */
    int16_t left_stick_x;    /* -32768..32767                                */
    int16_t left_stick_y;
    int16_t right_stick_x;
    int16_t right_stick_y;
    uint8_t left_trigger;    /* 0..255                                       */
    uint8_t right_trigger;
} W3InputState;

enum {
    W3_BUTTON_UP     = 1u << 0,
    W3_BUTTON_DOWN   = 1u << 1,
    W3_BUTTON_LEFT   = 1u << 2,
    W3_BUTTON_RIGHT  = 1u << 3,
    W3_BUTTON_A      = 1u << 4,
    W3_BUTTON_B      = 1u << 5,
    W3_BUTTON_X      = 1u << 6,
    W3_BUTTON_Y      = 1u << 7,
    W3_BUTTON_L1     = 1u << 8,
    W3_BUTTON_R1     = 1u << 9,
    W3_BUTTON_L2     = 1u << 10,
    W3_BUTTON_R2     = 1u << 11,
    W3_BUTTON_L3     = 1u << 12,
    W3_BUTTON_R3     = 1u << 13,
    W3_BUTTON_START  = 1u << 14,
    W3_BUTTON_SELECT = 1u << 15
};

/* ------------------------------------------------------------------ */
/* Vídeo/áudio / Video & audio                                         */
/* ------------------------------------------------------------------ */
typedef enum W3PixelFormat {
    W3_PIXEL_RGB565 = 0,
    W3_PIXEL_XRGB8888 = 1,
    W3_PIXEL_RGBA8888 = 2
} W3PixelFormat;

/* Frame emprestado do core: válido até o próximo run_frame/destroy. */
typedef struct W3VideoFrame {
    const void* data;
    uint32_t width;
    uint32_t height;
    uint32_t pitch_bytes;    /* bytes por linha                              */
    W3PixelFormat format;
    double aspect_ratio;     /* 0 = usar width/height                        */
} W3VideoFrame;

/* Áudio PCM intercalado emprestado do core (válido até o próximo frame). */
typedef struct W3AudioBuffer {
    const int16_t* samples;  /* intercalado por canal                        */
    uint32_t frame_count;    /* frames (amostras por canal)                  */
    uint32_t channels;       /* normalmente 2                                */
    uint32_t sample_rate;    /* Hz, ex.: 44100                               */
} W3AudioBuffer;

/* ------------------------------------------------------------------ */
/* Configuração e ciclo de vida / Configuration & lifecycle            */
/* ------------------------------------------------------------------ */
typedef struct W3CoreConfig {
    W3SystemId system;
    const char* manifest_path;      /* schemas/bios_manifest.json (pode ser NULL) */
    const char* bios_dir;           /* pasta das BIOS do usuário (BYOB)           */
    const char* libretro_core_path; /* core Libretro externo; NULL = procurar padrão */
    W3BootMode boot_mode;
} W3CoreConfig;

typedef struct W3Core W3Core; /* opaco / opaque */

/* Retorna NULL em erro; consulte w3_core_last_error(NULL) p/ o motivo global. */
W3Core* w3_core_create(const W3CoreConfig* config);
void w3_core_destroy(W3Core* core);

/* "ps1", "ps2", ... <-> enum. Retorna NULL / W3_SYSTEM_UNKNOWN se inválido. */
const char* w3_system_id_string(W3SystemId system);
W3SystemId w3_system_id_from_string(const char* system_id);

/* ------------------------------------------------------------------ */
/* BIOS (BYOB)                                                         */
/* ------------------------------------------------------------------ */
/* Valida um arquivo contra o manifesto (tamanho+MD5/SHA-256+região).
 * Não carrega nada; preenche *out. Retorna W3_OK se a validação rodou
 * (o status em si pode ser CORRUPTED/MISSING). */
W3ErrorCode w3_core_validate_bios(W3Core* core, const char* bios_path,
                                  W3BiosValidationResult* out);

/* Valida e registra a BIOS para o boot. CORRUPTED -> ERR_BIOS_CORRUPTED;
 * ausente -> ERR_BIOS_MISSING (a menos que boot_mode seja HLE e o sistema
 * suporte, caso em que retorna W3_OK com aviso em last_error_message). */
W3ErrorCode w3_core_load_bios(W3Core* core, const char* bios_path);

/* ------------------------------------------------------------------ */
/* Jogo / frame / Game & frame                                         */
/* ------------------------------------------------------------------ */
W3ErrorCode w3_core_load_game(W3Core* core, const char* game_path);
void w3_core_unload_game(W3Core* core);

/* Avança um frame. frame/audio podem ser NULL se o chamador não os quiser.
 * Sem core Libretro carregado: ERR_CORE_MISSING (nunca finge emular). */
W3ErrorCode w3_core_run_frame(W3Core* core, W3VideoFrame* frame,
                              W3AudioBuffer* audio);

/* Define a entrada da porta (0..3) aplicada no próximo frame. */
W3ErrorCode w3_core_set_input(W3Core* core, uint32_t port,
                              const W3InputState* input);

/* ------------------------------------------------------------------ */
/* Save state / cheats                                                 */
/* ------------------------------------------------------------------ */
size_t w3_core_serialize_size(W3Core* core); /* 0 se indisponível */
W3ErrorCode w3_core_serialize(W3Core* core, void* buffer, size_t size);
W3ErrorCode w3_core_deserialize(W3Core* core, const void* buffer, size_t size);

/* Cheat no formato do core Libretro (ex.: GameShark/Action Replay).
 * enabled=0 remove/desativa o índice. */
W3ErrorCode w3_core_set_cheat(W3Core* core, uint32_t index, int enabled,
                              const char* code);

/* ------------------------------------------------------------------ */
/* Erros / Errors                                                      */
/* ------------------------------------------------------------------ */
/* Último erro do core (ou global se core==NULL). */
W3ErrorCode w3_core_last_error(const W3Core* core);
/* Nome estável do código, ex.: "ERR_BIOS_MISSING". */
const char* w3_error_code_string(W3ErrorCode code);
/* Mensagem legível do último erro (pt-BR). */
const char* w3_core_last_error_message(const W3Core* core);

#ifdef __cplusplus
} /* extern "C" */
#endif

#endif /* W3_CORE_ABI_H */
