// libretro_wrapper.hpp — Carregamento dinâmico opcional de um core Libretro
// externo (arquivo do usuário/instalação, nunca embutido neste repositório).
// Sem core presente, tudo falha com erro claro: nada finge emular.
#pragma once

#include <cstddef>
#include <cstdint>
#include <string>
#include <vector>

namespace w3::cores {

// Core esperado por sistema (nome/arquivo). Cores pesados (PS3, Switch,
// Xbox 360...) são externos e opcionais; o registro só documenta o esperado.
struct CoreDescriptor {
    std::string system_id;
    std::string core_name;      // ex.: "mednafen_psx"
    std::string expected_file;  // ex.: "mednafen_psx_libretro.so" (sufixo da plataforma)
    bool heavy_external = false;
};

std::vector<CoreDescriptor> core_registry();
const CoreDescriptor* find_core(const std::string& system_id);

// Tipos mínimos da ABI Libretro usados pelo wrapper.
struct RetroGameInfo {
    const char* path;
    const void* data;
    size_t size;
    const char* meta;
};
using RetroInitFn = void (*)();
using RetroDeinitFn = void (*)();
using RetroRunFn = void (*)();
using RetroLoadGameFn = bool (*)(const RetroGameInfo*);
using RetroUnloadGameFn = void (*)();
using RetroSerializeSizeFn = size_t (*)();
using RetroSerializeFn = bool (*)(void*, size_t);
using RetroDeserializeFn = bool (*)(const void*, size_t);
using RetroCheatSetFn = void (*)(unsigned, bool, const char*);

class LibretroCore {
public:
    LibretroCore() = default;
    ~LibretroCore();
    LibretroCore(const LibretroCore&) = delete;
    LibretroCore& operator=(const LibretroCore&) = delete;

    // Carrega a biblioteca dinâmica e resolve os símbolos retro_*.
    // Retorna false com *error legível se o arquivo não existir ou se
    // faltar algum símbolo obrigatório.
    bool load(const std::string& path, std::string* error);
    void unload();
    bool loaded() const { return handle_ != nullptr; }
    const std::string& path() const { return path_; }

    bool load_game(const std::string& game_path, std::string* error);
    void unload_game();
    bool run_frame(std::string* error);
    size_t serialize_size();
    bool serialize(void* buffer, size_t size);
    bool deserialize(const void* buffer, size_t size);
    void set_cheat(unsigned index, bool enabled, const std::string& code);

private:
    void* handle_ = nullptr;  // dlopen/LoadLibrary
    std::string path_;
    bool game_loaded_ = false;
    RetroInitFn retro_init_ = nullptr;
    RetroDeinitFn retro_deinit_ = nullptr;
    RetroRunFn retro_run_ = nullptr;
    RetroLoadGameFn retro_load_game_ = nullptr;
    RetroUnloadGameFn retro_unload_game_ = nullptr;
    RetroSerializeSizeFn retro_serialize_size_ = nullptr;
    RetroSerializeFn retro_serialize_ = nullptr;
    RetroDeserializeFn retro_unserialize_ = nullptr;
    RetroCheatSetFn retro_cheat_set_ = nullptr;
};

}  // namespace w3::cores
