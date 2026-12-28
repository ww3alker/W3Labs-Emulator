// libretro_wrapper.cpp — dlopen (Linux/macOS) / LoadLibrary (Windows).
#include "libretro_wrapper.hpp"

#include <fstream>

#if defined(_WIN32)
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#else
#include <dlfcn.h>
#endif

namespace w3::cores {
namespace {

std::string platform_suffix() {
#if defined(_WIN32)
    return "_libretro.dll";
#elif defined(__APPLE__)
    return "_libretro.dylib";
#else
    return "_libretro.so";
#endif
}

void* open_library(const std::string& path, std::string* error) {
#if defined(_WIN32)
    HMODULE h = LoadLibraryA(path.c_str());
    if (!h && error) *error = "LoadLibrary falhou (codigo " +
                              std::to_string(GetLastError()) + "): " + path;
    return reinterpret_cast<void*>(h);
#else
    void* h = dlopen(path.c_str(), RTLD_NOW | RTLD_LOCAL);
    if (!h && error) {
        const char* e = dlerror();
        *error = std::string("dlopen falhou: ") + (e ? e : path);
    }
    return h;
#endif
}

void* resolve(void* handle, const char* symbol) {
#if defined(_WIN32)
    return reinterpret_cast<void*>(
        GetProcAddress(reinterpret_cast<HMODULE>(handle), symbol));
#else
    return dlsym(handle, symbol);
#endif
}

void close_library(void* handle) {
#if defined(_WIN32)
    FreeLibrary(reinterpret_cast<HMODULE>(handle));
#else
    dlclose(handle);
#endif
}

template <typename Fn>
bool resolve_required(void* handle, const char* symbol, Fn& out, std::string* error) {
    out = reinterpret_cast<Fn>(resolve(handle, symbol));
    if (!out) {
        if (error) *error = std::string("simbolo Libretro ausente: ") + symbol;
        return false;
    }
    return true;
}

}  // namespace

std::vector<CoreDescriptor> core_registry() {
    auto make = [](const char* system, const char* core, bool heavy) {
        return CoreDescriptor{system, core, std::string(core) + platform_suffix(), heavy};
    };
    return {
        make("ps1", "mednafen_psx", false),
        make("ps2", "pcsx2", true),
        make("psp", "ppsspp", false),
        make("ps3", "rpcs3", true),
        make("gba", "mgba", false),
        make("nds", "melonds", false),
        make("saturn", "mednafen_saturn", false),
        make("dreamcast", "flycast", false),
        make("gamecube", "dolphin", true),
        make("xbox", "xemu", true),
        make("xbox360", "xenia", true),
        make("switch", "ryujinx", true),
    };
}

const CoreDescriptor* find_core(const std::string& system_id) {
    static const std::vector<CoreDescriptor> registry = core_registry();
    for (const auto& d : registry)
        if (d.system_id == system_id) return &d;
    return nullptr;
}

LibretroCore::~LibretroCore() { unload(); }

bool LibretroCore::load(const std::string& path, std::string* error) {
    unload();
    std::ifstream probe(path, std::ios::binary);
    if (!probe) {
        if (error) *error = "core Libretro nao encontrado: " + path +
                            " (instale/importe o core externo; nada e embutido)";
        return false;
    }
    probe.close();

    std::string open_error;
    handle_ = open_library(path, &open_error);
    if (!handle_) {
        if (error) *error = open_error;
        return false;
    }
    bool ok = resolve_required(handle_, "retro_init", retro_init_, error) &&
              resolve_required(handle_, "retro_deinit", retro_deinit_, error) &&
              resolve_required(handle_, "retro_run", retro_run_, error) &&
              resolve_required(handle_, "retro_load_game", retro_load_game_, error) &&
              resolve_required(handle_, "retro_unload_game", retro_unload_game_, error);
    if (!ok) {
        close_library(handle_);
        handle_ = nullptr;
        return false;
    }
    // Opcionais: save state e cheats nem todo core expõe.
    retro_serialize_size_ = reinterpret_cast<RetroSerializeSizeFn>(
        resolve(handle_, "retro_serialize_size"));
    retro_serialize_ = reinterpret_cast<RetroSerializeFn>(
        resolve(handle_, "retro_serialize"));
    retro_unserialize_ = reinterpret_cast<RetroDeserializeFn>(
        resolve(handle_, "retro_unserialize"));
    retro_cheat_set_ = reinterpret_cast<RetroCheatSetFn>(
        resolve(handle_, "retro_cheat_set"));

    path_ = path;
    retro_init_();
    return true;
}

void LibretroCore::unload() {
    if (!handle_) return;
    if (game_loaded_) unload_game();
    if (retro_deinit_) retro_deinit_();
    close_library(handle_);
    handle_ = nullptr;
    path_.clear();
    retro_init_ = nullptr;
    retro_deinit_ = nullptr;
    retro_run_ = nullptr;
    retro_load_game_ = nullptr;
    retro_unload_game_ = nullptr;
    retro_serialize_size_ = nullptr;
    retro_serialize_ = nullptr;
    retro_unserialize_ = nullptr;
    retro_cheat_set_ = nullptr;
}

bool LibretroCore::load_game(const std::string& game_path, std::string* error) {
    if (!loaded()) {
        if (error) *error = "nenhum core Libretro carregado";
        return false;
    }
    RetroGameInfo info{game_path.c_str(), nullptr, 0, nullptr};
    if (!retro_load_game_(&info)) {
        if (error) *error = "retro_load_game recusou: " + game_path;
        return false;
    }
    game_loaded_ = true;
    return true;
}

void LibretroCore::unload_game() {
    if (loaded() && game_loaded_) retro_unload_game_();
    game_loaded_ = false;
}

bool LibretroCore::run_frame(std::string* error) {
    if (!loaded() || !game_loaded_) {
        if (error) *error = "sem core/jogo carregado; nao ha frame para rodar";
        return false;
    }
    retro_run_();
    return true;
}

size_t LibretroCore::serialize_size() {
    return (loaded() && retro_serialize_size_) ? retro_serialize_size_() : 0;
}
bool LibretroCore::serialize(void* buffer, size_t size) {
    return loaded() && retro_serialize_ && retro_serialize_(buffer, size);
}
bool LibretroCore::deserialize(const void* buffer, size_t size) {
    return loaded() && retro_unserialize_ && retro_unserialize_(buffer, size);
}
void LibretroCore::set_cheat(unsigned index, bool enabled, const std::string& code) {
    if (loaded() && retro_cheat_set_)
        retro_cheat_set_(index, enabled, code.c_str());
}

}  // namespace w3::cores
