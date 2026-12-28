// w3_core_abi.cpp — Implementação do contrato em include/w3_core_abi.h.
// Liga bios_loader + libretro_wrapper. Sem core Libretro externo carregado,
// load_game/run_frame retornam ERR_CORE_MISSING: nada finge emular.
#include "w3_core_abi.h"

#include <cstdio>
#include <cstring>
#include <fstream>
#include <string>

#include "bios_loader/bios_loader.hpp"
#include "cores/libretro_wrapper.hpp"

namespace {
std::string g_last_message;
W3ErrorCode g_last_error = W3_OK;

void set_global_error(W3ErrorCode code, const std::string& message) {
    g_last_error = code;
    g_last_message = message;
}
void copy_str(char* dst, size_t cap, const std::string& src) {
    if (cap == 0) return;
    std::snprintf(dst, cap, "%s", src.c_str());
}
}  // namespace

struct W3Core {
    W3SystemId system = W3_SYSTEM_UNKNOWN;
    std::string system_id;
    std::string bios_dir;
    std::string libretro_core_path;
    W3BootMode boot_mode = W3_BOOT_FULL;
    bool has_manifest = false;
    w3::bios::Manifest manifest;
    bool bios_ready = false;
    w3::cores::LibretroCore libretro;
    W3InputState inputs[4]{};
    W3ErrorCode last_error = W3_OK;
    std::string last_message;

    W3ErrorCode fail(W3ErrorCode code, const std::string& message) {
        last_error = code;
        last_message = message;
        return code;
    }
    W3ErrorCode ok(const std::string& message = "") {
        last_error = W3_OK;
        last_message = message;
        return W3_OK;
    }
};

extern "C" {

const char* w3_system_id_string(W3SystemId system) {
    switch (system) {
        case W3_SYSTEM_PS1: return "ps1";
        case W3_SYSTEM_PS2: return "ps2";
        case W3_SYSTEM_PSP: return "psp";
        case W3_SYSTEM_PS3: return "ps3";
        case W3_SYSTEM_GBA: return "gba";
        case W3_SYSTEM_NDS: return "nds";
        case W3_SYSTEM_SATURN: return "saturn";
        case W3_SYSTEM_DREAMCAST: return "dreamcast";
        case W3_SYSTEM_GAMECUBE: return "gamecube";
        case W3_SYSTEM_XBOX: return "xbox";
        case W3_SYSTEM_XBOX360: return "xbox360";
        case W3_SYSTEM_SWITCH: return "switch";
        default: return nullptr;
    }
}

W3SystemId w3_system_id_from_string(const char* system_id) {
    if (!system_id) return W3_SYSTEM_UNKNOWN;
    for (int i = W3_SYSTEM_PS1; i <= W3_SYSTEM_SWITCH; ++i) {
        auto id = static_cast<W3SystemId>(i);
        if (std::strcmp(w3_system_id_string(id), system_id) == 0) return id;
    }
    return W3_SYSTEM_UNKNOWN;
}

const char* w3_error_code_string(W3ErrorCode code) {
    switch (code) {
        case W3_OK: return "OK";
        case W3_ERR_BIOS_MISSING: return "ERR_BIOS_MISSING";
        case W3_ERR_BIOS_CORRUPTED: return "ERR_BIOS_CORRUPTED";
        case W3_ERR_BIOS_REGION_MISMATCH: return "ERR_BIOS_REGION_MISMATCH";
        case W3_ERR_CORE_MISSING: return "ERR_CORE_MISSING";
        case W3_ERR_CORE_LOAD_FAILED: return "ERR_CORE_LOAD_FAILED";
        case W3_ERR_GAME_NOT_FOUND: return "ERR_GAME_NOT_FOUND";
        case W3_ERR_GAME_UNSUPPORTED: return "ERR_GAME_UNSUPPORTED";
        case W3_ERR_SAVE_FAILED: return "ERR_SAVE_FAILED";
        case W3_ERR_INVALID_ARGUMENT: return "ERR_INVALID_ARGUMENT";
        default: return "ERR_UNKNOWN";
    }
}

W3Core* w3_core_create(const W3CoreConfig* config) {
    if (!config || config->system == W3_SYSTEM_UNKNOWN) {
        set_global_error(W3_ERR_INVALID_ARGUMENT, "configuracao invalida ou sistema desconhecido");
        return nullptr;
    }
    auto* core = new W3Core();
    core->system = config->system;
    core->system_id = w3_system_id_string(config->system);
    core->bios_dir = config->bios_dir ? config->bios_dir : "";
    core->libretro_core_path =
        config->libretro_core_path ? config->libretro_core_path : "";
    core->boot_mode = config->boot_mode;
    if (config->manifest_path) {
        std::string error;
        auto manifest = w3::bios::load_manifest(config->manifest_path, &error);
        if (!manifest) {
            set_global_error(W3_ERR_INVALID_ARGUMENT, error);
            delete core;
            return nullptr;
        }
        core->manifest = std::move(*manifest);
        core->has_manifest = true;
    }
    return core;
}

void w3_core_destroy(W3Core* core) { delete core; }

W3ErrorCode w3_core_validate_bios(W3Core* core, const char* bios_path,
                                  W3BiosValidationResult* out) {
    if (!core || !bios_path || !out)
        return core ? core->fail(W3_ERR_INVALID_ARGUMENT, "argumento nulo")
                    : W3_ERR_INVALID_ARGUMENT;
    if (!core->has_manifest)
        return core->fail(W3_ERR_INVALID_ARGUMENT,
                          "manifesto nao carregado (manifest_path ausente na criacao)");
    auto v = w3::bios::validate_file(core->manifest, core->system_id, bios_path);
    std::memset(out, 0, sizeof(*out));
    out->status = v.status == w3::bios::Status::Verified ? W3_BIOS_VERIFIED
                : v.status == w3::bios::Status::Alternative ? W3_BIOS_ALTERNATIVE
                : v.status == w3::bios::Status::Corrupted ? W3_BIOS_CORRUPTED
                                                           : W3_BIOS_MISSING;
    copy_str(out->region, sizeof(out->region), v.region);
    copy_str(out->matched_name, sizeof(out->matched_name), v.matched_name);
    copy_str(out->sha256_hex, sizeof(out->sha256_hex), v.sha256);
    copy_str(out->md5_hex, sizeof(out->md5_hex), v.md5);
    out->crc32 = v.crc32_value;
    out->size_bytes = v.size_bytes;
    out->hle_fallback_available = v.hle_fallback_available ? 1 : 0;
    copy_str(out->message, sizeof(out->message), v.message);
    return core->ok(v.message);
}

W3ErrorCode w3_core_load_bios(W3Core* core, const char* bios_path) {
    if (!core) return W3_ERR_INVALID_ARGUMENT;
    // Boot HLE sem BIOS: permitido só se o sistema tiver fallback.
    if (!bios_path || bios_path[0] == '\0') {
        const auto* entry = core->has_manifest ? core->manifest.find(core->system_id)
                                               : nullptr;
        if (core->boot_mode == W3_BOOT_HLE && entry && entry->hle_fallback_available) {
            core->bios_ready = true;
            return core->ok("boot HLE sem BIOS. " + entry->hle_warning);
        }
        return core->fail(W3_ERR_BIOS_MISSING,
                          "BIOS nao informada; importe sua BIOS original (BYOB) "
                          "ou use boot HLE se o sistema suportar.");
    }
    W3BiosValidationResult result;
    W3ErrorCode rc = w3_core_validate_bios(core, bios_path, &result);
    if (rc != W3_OK) return rc;
    switch (result.status) {
        case W3_BIOS_VERIFIED:
        case W3_BIOS_ALTERNATIVE:
            core->bios_ready = true;
            return core->ok(result.message);
        case W3_BIOS_CORRUPTED:
            core->bios_ready = false;
            return core->fail(W3_ERR_BIOS_CORRUPTED, result.message);
        case W3_BIOS_MISSING:
        default:
            core->bios_ready = false;
            return core->fail(W3_ERR_BIOS_MISSING, result.message);
    }
}

W3ErrorCode w3_core_load_game(W3Core* core, const char* game_path) {
    if (!core || !game_path)
        return core ? core->fail(W3_ERR_INVALID_ARGUMENT, "argumento nulo")
                    : W3_ERR_INVALID_ARGUMENT;
    std::ifstream probe(game_path, std::ios::binary);
    if (!probe)
        return core->fail(W3_ERR_GAME_NOT_FOUND,
                          std::string("jogo nao encontrado: ") + game_path);
    probe.close();

    if (!core->libretro.loaded()) {
        std::string core_path = core->libretro_core_path;
        if (core_path.empty()) {
            const auto* descriptor = w3::cores::find_core(core->system_id);
            core_path = descriptor ? descriptor->expected_file : "";
        }
        std::string error;
        if (core_path.empty() || !core->libretro.load(core_path, &error))
            return core->fail(W3_ERR_CORE_MISSING,
                              "core Libretro externo ausente para " + core->system_id +
                              ": " + error);
    }
    std::string error;
    if (!core->libretro.load_game(game_path, &error))
        return core->fail(W3_ERR_GAME_UNSUPPORTED, error);
    return core->ok();
}

void w3_core_unload_game(W3Core* core) {
    if (core) core->libretro.unload_game();
}

W3ErrorCode w3_core_run_frame(W3Core* core, W3VideoFrame* frame,
                              W3AudioBuffer* audio) {
    if (!core) return W3_ERR_INVALID_ARGUMENT;
    if (frame) std::memset(frame, 0, sizeof(*frame));
    if (audio) std::memset(audio, 0, sizeof(*audio));
    // Limite honesto: callbacks de vídeo/áudio/entrada do Libretro
    // (retro_set_video_refresh etc.) ainda não são ligados aqui; sem um
    // core real carregado com jogo, não há frame. Ver README.
    std::string error;
    if (!core->libretro.run_frame(&error))
        return core->fail(W3_ERR_CORE_MISSING, error);
    return core->ok();
}

W3ErrorCode w3_core_set_input(W3Core* core, uint32_t port,
                              const W3InputState* input) {
    if (!core || !input || port >= 4)
        return core ? core->fail(W3_ERR_INVALID_ARGUMENT, "porta/entrada invalida")
                    : W3_ERR_INVALID_ARGUMENT;
    core->inputs[port] = *input;
    return core->ok();
}

size_t w3_core_serialize_size(W3Core* core) {
    return core ? core->libretro.serialize_size() : 0;
}
W3ErrorCode w3_core_serialize(W3Core* core, void* buffer, size_t size) {
    if (!core || !buffer) return W3_ERR_INVALID_ARGUMENT;
    return core->libretro.serialize(buffer, size)
               ? core->ok()
               : core->fail(W3_ERR_SAVE_FAILED, "serialize indisponivel ou falhou");
}
W3ErrorCode w3_core_deserialize(W3Core* core, const void* buffer, size_t size) {
    if (!core || !buffer) return W3_ERR_INVALID_ARGUMENT;
    return core->libretro.deserialize(buffer, size)
               ? core->ok()
               : core->fail(W3_ERR_SAVE_FAILED, "deserialize indisponivel ou falhou");
}
W3ErrorCode w3_core_set_cheat(W3Core* core, uint32_t index, int enabled,
                              const char* code) {
    if (!core || !code) return W3_ERR_INVALID_ARGUMENT;
    if (!core->libretro.loaded())
        return core->fail(W3_ERR_CORE_MISSING, "nenhum core Libretro carregado");
    core->libretro.set_cheat(index, enabled != 0, code);
    return core->ok();
}

W3ErrorCode w3_core_last_error(const W3Core* core) {
    return core ? core->last_error : g_last_error;
}
const char* w3_core_last_error_message(const W3Core* core) {
    return core ? core->last_message.c_str() : g_last_message.c_str();
}

}  // extern "C"
