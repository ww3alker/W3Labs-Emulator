// bios_loader.hpp — Manifesto de BIOS (BYOB), hashes e validação.
// Sem dependência externa: parser JSON mínimo próprio + MD5/SHA-256/CRC32
// implementados neste módulo. Nenhum conteúdo proprietário é embutido ou
// baixado; só comparamos nome/tamanho/hash/região com o manifesto.
#pragma once

#include <cstdint>
#include <optional>
#include <string>
#include <vector>

namespace w3::bios {

// ---- Hashes (implementação própria, vetores testados em tests/) ----
std::string sha256_hex(const uint8_t* data, size_t size);
std::string md5_hex(const uint8_t* data, size_t size);
uint32_t crc32(const uint8_t* data, size_t size);
inline std::string sha256_hex(const std::string& s) {
    return sha256_hex(reinterpret_cast<const uint8_t*>(s.data()), s.size());
}
inline std::string md5_hex(const std::string& s) {
    return md5_hex(reinterpret_cast<const uint8_t*>(s.data()), s.size());
}
inline uint32_t crc32(const std::string& s) {
    return crc32(reinterpret_cast<const uint8_t*>(s.data()), s.size());
}

// ---- Manifesto (schemas/bios_manifest.json) ----
struct AcceptedFile {
    std::string canonical_name;
    std::optional<std::string> region;      // "NTSC-U" | "NTSC-J" | "PAL" | "ANY"
    std::optional<uint64_t> size_bytes;
    std::optional<std::string> md5;         // minúsculo; null = não consta
    std::optional<std::string> sha256;
    int priority = 1;                       // 1 = padrão/preferido
    bool auxiliary = false;                 // ex.: dc_flash.bin, prod.keys
};

struct SystemEntry {
    std::string system_id;
    std::string display_name;
    bool bios_required = false;
    bool hle_fallback_available = false;
    std::string hle_warning;
    std::string note;
    std::vector<AcceptedFile> accepted_files;
};

struct Manifest {
    int version = 0;
    std::vector<SystemEntry> systems;
    const SystemEntry* find(const std::string& system_id) const;
};

// Lê e interpreta o manifesto. Em erro retorna nullopt e preenche *error.
std::optional<Manifest> load_manifest(const std::string& path, std::string* error);
std::optional<Manifest> parse_manifest(const std::string& json_text, std::string* error);

// ---- Validação ----
enum class Status { Verified, Alternative, Corrupted, Missing };
const char* status_string(Status s);  // "VERIFIED" | "ALTERNATIVE" | ...

struct Validation {
    Status status = Status::Missing;
    std::string region;         // região casada, ou "" se desconhecida
    std::string matched_name;   // canonical_name casado, ou ""
    std::string sha256;
    std::string md5;
    uint32_t crc32_value = 0;
    uint64_t size_bytes = 0;
    bool hle_fallback_available = false;
    std::string message;        // diagnóstico legível (pt-BR)
};

// Valida um arquivo do usuário contra o sistema no manifesto:
//  - ausente                                  -> Missing (+ flag HLE)
//  - nome casa, tamanho/hash diverge          -> Corrupted
//  - nome+hash casam, prioridade 1            -> Verified
//  - hash casa em outra entrada / renomeado,
//    ou só o tamanho confere (hash não consta)-> Alternative
//  - nome desconhecido e nenhum hash casa     -> Corrupted
Validation validate_file(const Manifest& manifest, const std::string& system_id,
                         const std::string& file_path);

// Arquivo padrão do sistema: prefere a região pedida; senão, menor priority
// entre os não auxiliares. nullopt se o sistema não aceita BIOS.
std::optional<AcceptedFile> select_default(const Manifest& manifest,
                                           const std::string& system_id,
                                           const std::string& preferred_region = "");

// true quando não há BIOS utilizável e o sistema aceita rodar em HLE.
bool should_use_hle(const Manifest& manifest, const std::string& system_id,
                    const Validation& validation);

}  // namespace w3::bios
