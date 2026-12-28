// test_main.cpp — Testes do core (sem framework externo).
// Vetores de hash conhecidos, manifesto real, validação sintética e HLE.
#include <cstdio>
#include <cstring>
#include <filesystem>
#include <fstream>
#include <string>
#include <vector>

#include "bios_loader/bios_loader.hpp"
#include "cores/libretro_wrapper.hpp"
#include "video_audio/video_audio.hpp"
#include "w3_core_abi.h"

namespace {
int failures = 0;
int checks = 0;
void check(bool cond, const char* label) {
    ++checks;
    std::printf("%s %s\n", cond ? "[ok]  " : "[FALHA]", label);
    if (!cond) ++failures;
}
void check_eq(const std::string& got, const std::string& want, const char* label) {
    ++checks;
    bool ok = got == want;
    std::printf("%s %s\n", ok ? "[ok]  " : "[FALHA]", label);
    if (!ok) {
        std::printf("       esperado: %s\n       obtido:   %s\n", want.c_str(), got.c_str());
        ++failures;
    }
}
std::filesystem::path write_temp(const std::filesystem::path& dir,
                                 const std::string& name, size_t size, uint8_t fill) {
    auto path = dir / name;
    std::ofstream out(path, std::ios::binary);
    std::vector<uint8_t> data(size, fill);
    out.write(reinterpret_cast<const char*>(data.data()), std::streamsize(data.size()));
    return path;
}
}  // namespace

int main() {
    using namespace w3;

    // ---- SHA-256 / MD5 / CRC32: vetores conhecidos ----
    check_eq(bios::sha256_hex(std::string("")),
             "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
             "sha256(\"\")");
    check_eq(bios::sha256_hex(std::string("abc")),
             "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
             "sha256(\"abc\")");
    check_eq(bios::sha256_hex(std::string(
                 "abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq")),
             "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1",
             "sha256(vetor FIPS 56 bytes, padding 2 blocos)");
    check_eq(bios::md5_hex(std::string("")), "d41d8cd98f00b204e9800998ecf8427e",
             "md5(\"\")");
    check_eq(bios::md5_hex(std::string("abc")), "900150983cd24fb0d6963f7d28e17f72",
             "md5(\"abc\")");
    check_eq(bios::md5_hex(std::string("The quick brown fox jumps over the lazy dog")),
             "9e107d9d372bb6826bd81d3542a419d6", "md5(quick brown fox)");
    check(bios::crc32(std::string("123456789")) == 0xCBF43926u, "crc32(\"123456789\")");
    check(bios::crc32(std::string("")) == 0u, "crc32(\"\")");

    // ---- Manifesto real do monorepo ----
    std::string error;
    auto manifest = bios::load_manifest(W3_MANIFEST_PATH, &error);
    check(manifest.has_value(), "manifesto real carrega");
    if (!manifest) {
        std::printf("erro: %s\n", error.c_str());
        return 1;
    }
    check(manifest->version == 1, "manifesto version == 1");
    check(manifest->systems.size() == 12, "manifesto tem 12 sistemas");
    const auto* ps1 = manifest->find("ps1");
    check(ps1 && ps1->bios_required && ps1->hle_fallback_available,
          "ps1: bios_required + HLE");
    check(ps1 && ps1->accepted_files.size() == 2 &&
              ps1->accepted_files[0].canonical_name == "scph5501.bin" &&
              ps1->accepted_files[0].region.value_or("") == "NTSC-U" &&
              ps1->accepted_files[0].size_bytes.value_or(0) == 524288 &&
              ps1->accepted_files[0].sha256.has_value(),
          "ps1: scph5501.bin NTSC-U 524288 com sha256");
    const auto* ps2 = manifest->find("ps2");
    check(ps2 && ps2->accepted_files.size() == 1 &&
              !ps2->accepted_files[0].md5.has_value() &&
              !ps2->accepted_files[0].sha256.has_value(),
          "ps2: hashes null (nao inventados)");
    const auto* dc = manifest->find("dreamcast");
    check(dc && dc->accepted_files.size() == 2 && dc->accepted_files[1].auxiliary,
          "dreamcast: dc_flash.bin auxiliar");
    const auto* sw = manifest->find("switch");
    check(sw && !sw->bios_required && sw->accepted_files.size() == 2 &&
              sw->accepted_files[0].auxiliary,
          "switch: bios_required=false, chaves auxiliares");
    for (const char* id : {"psp", "ps3", "xbox360"}) {
        const auto* s = manifest->find(id);
        check(s && !s->bios_required && s->accepted_files.empty() && !s->note.empty(),
              (std::string(id) + ": bios_required=false com nota").c_str());
    }
    auto def_ps1 = bios::select_default(*manifest, "ps1");
    check(def_ps1 && def_ps1->canonical_name == "scph5501.bin",
          "select_default ps1 = scph5501.bin");
    auto def_ps1_jp = bios::select_default(*manifest, "ps1", "NTSC-J");
    check(def_ps1_jp && def_ps1_jp->canonical_name == "scph5500.bin",
          "select_default ps1 NTSC-J = scph5500.bin");
    check(!bios::select_default(*manifest, "psp").has_value(),
          "select_default psp = nenhum");

    // ---- Validação de arquivo sintético ----
    auto tmp = std::filesystem::temp_directory_path() / "w3_core_tests_tmp";
    std::filesystem::create_directories(tmp);

    // Nome certo + tamanho certo, conteúdo sintético: hash diverge.
    auto fake = write_temp(tmp, "scph5501.bin", 524288, 0x00);
    auto v_fake = bios::validate_file(*manifest, "ps1", fake.string());
    check(v_fake.status == bios::Status::Corrupted,
          "sintetico 524288 bytes nome certo -> CORRUPTED (hash diverge)");
    check(v_fake.size_bytes == 524288 && v_fake.sha256.size() == 64,
          "validacao reporta tamanho e sha256 calculado");

    // Nome certo + tamanho errado.
    auto wrong_size = write_temp(tmp / "sub", "scph5501.bin", 1024, 0x00);
    // (cria a subpasta antes, se preciso)
    if (!std::filesystem::exists(wrong_size)) {
        std::filesystem::create_directories(tmp / "sub");
        wrong_size = write_temp(tmp / "sub", "scph5501.bin", 1024, 0x00);
    }
    auto v_size = bios::validate_file(*manifest, "ps1", wrong_size.string());
    check(v_size.status == bios::Status::Corrupted,
          "nome certo tamanho errado -> CORRUPTED");

    // Ausente -> MISSING + HLE (ps1 tem fallback; ps2 não).
    auto v_missing = bios::validate_file(*manifest, "ps1",
                                         (tmp / "nao_existe.bin").string());
    check(v_missing.status == bios::Status::Missing &&
              v_missing.hle_fallback_available,
          "ausente ps1 -> MISSING com HLE disponivel");
    check(bios::should_use_hle(*manifest, "ps1", v_missing),
          "should_use_hle ps1 ausente = true");
    auto v_missing_ps2 = bios::validate_file(*manifest, "ps2",
                                             (tmp / "nao_existe.bin").string());
    check(v_missing_ps2.status == bios::Status::Missing &&
              !v_missing_ps2.hle_fallback_available &&
              !bios::should_use_hle(*manifest, "ps2", v_missing_ps2),
          "ausente ps2 -> MISSING sem HLE");

    // VERIFIED de verdade: manifesto sintético com o hash do conteúdo.
    std::string content(4096, 'W');
    std::string manifest_json =
        "{\"version\":1,\"systems\":[{\"system_id\":\"ps1\","
        "\"display_name\":\"PlayStation\",\"bios_required\":true,"
        "\"hle_fallback_available\":true,\"hle_warning\":\"aviso\","
        "\"accepted_files\":[{\"canonical_name\":\"teste.bin\","
        "\"region\":\"NTSC-U\",\"size_bytes\":4096,\"md5\":\"" +
        bios::md5_hex(content) + "\",\"sha256\":\"" + bios::sha256_hex(content) +
        "\",\"priority\":1,\"auxiliary\":false}]}]}";
    auto synth = bios::parse_manifest(manifest_json, &error);
    check(synth.has_value(), "manifesto sintetico parseia");
    auto good = tmp / "teste.bin";
    { std::ofstream out(good, std::ios::binary); out << content; }
    auto v_good = bios::validate_file(*synth, "ps1", good.string());
    check(v_good.status == bios::Status::Verified &&
              v_good.region == "NTSC-U" && v_good.matched_name == "teste.bin",
          "hash confere prioridade 1 -> VERIFIED");
    // Renomeado, hash confere -> ALTERNATIVE.
    auto renamed = tmp / "outro_nome.bin";
    std::filesystem::copy_file(good, renamed,
                               std::filesystem::copy_options::overwrite_existing);
    check(bios::validate_file(*synth, "ps1", renamed.string()).status ==
              bios::Status::Alternative,
          "renomeado com hash certo -> ALTERNATIVE");
    // JSON inválido não passa.
    check(!bios::parse_manifest("{invalido", &error).has_value(),
          "JSON invalido rejeitado");

    // ---- ABI C ----
    check(w3_system_id_from_string("ps1") == W3_SYSTEM_PS1 &&
              std::strcmp(w3_system_id_string(W3_SYSTEM_SWITCH), "switch") == 0,
          "ABI: system_id string <-> enum");
    check(std::strcmp(w3_error_code_string(W3_ERR_BIOS_MISSING),
                      "ERR_BIOS_MISSING") == 0,
          "ABI: nome do codigo de erro");
    W3CoreConfig config{W3_SYSTEM_PS1, W3_MANIFEST_PATH, nullptr, nullptr, W3_BOOT_HLE};
    W3Core* core = w3_core_create(&config);
    check(core != nullptr, "ABI: w3_core_create");
    W3BiosValidationResult result{};
    check(w3_core_validate_bios(core, fake.string().c_str(), &result) == W3_OK &&
              result.status == W3_BIOS_CORRUPTED,
          "ABI: validate_bios sintetico -> CORRUPTED");
    check(w3_core_load_bios(core, nullptr) == W3_OK,
          "ABI: load_bios HLE sem BIOS (ps1) = OK com aviso");
    check(w3_core_load_bios(core, fake.string().c_str()) == W3_ERR_BIOS_CORRUPTED,
          "ABI: load_bios corrompida -> ERR_BIOS_CORRUPTED");
    auto game = write_temp(tmp, "jogo.iso", 2048, 0x01);
    check(w3_core_load_game(core, game.string().c_str()) == W3_ERR_CORE_MISSING,
          "ABI: load_game sem core Libretro -> ERR_CORE_MISSING (nao finge)");
    check(w3_core_run_frame(core, nullptr, nullptr) == W3_ERR_CORE_MISSING,
          "ABI: run_frame sem core -> ERR_CORE_MISSING");
    check(w3_core_serialize_size(core) == 0, "ABI: serialize_size sem core = 0");
    W3InputState input{};
    input.buttons = W3_BUTTON_A;
    check(w3_core_set_input(core, 0, &input) == W3_OK &&
              w3_core_set_input(core, 9, &input) == W3_ERR_INVALID_ARGUMENT,
          "ABI: set_input porta valida/invalida");
    w3_core_destroy(core);

    // ---- Registro de cores / wrapper sem core ----
    check(cores::core_registry().size() == 12, "registro de cores: 12 sistemas");
    const auto* ps3_core = cores::find_core("ps3");
    check(ps3_core && ps3_core->heavy_external, "ps3: core pesado externo");
    cores::LibretroCore libretro;
    std::string load_error;
    check(!libretro.load((tmp / "core_que_nao_existe.so").string(), &load_error) &&
              !load_error.empty(),
          "wrapper: core ausente -> erro claro");

    // ---- Vídeo/áudio ----
    check(video_audio::rgb565_to_rgba8888(0xF800) == 0xFF0000FFu, "rgb565 vermelho");
    check(video_audio::rgb565_to_rgba8888(0xFFFF) == 0xFFFFFFFFu, "rgb565 branco");
    check(video_audio::xrgb8888_to_rgba8888(0x00112233) == 0x112233FFu,
          "xrgb8888 -> rgba8888");
    video_audio::Framebuffer fb;
    fb.resize(2, 1, video_audio::PixelFormat::Rgb565);
    fb.pixels = {0x00, 0xF8, 0xFF, 0xFF};  // little-endian: vermelho, branco
    std::vector<uint8_t> rgba;
    check(fb.convert_to_rgba8888(rgba) && rgba.size() == 8 &&
              rgba[0] == 0xFF && rgba[1] == 0x00 && rgba[4] == 0xFF && rgba[5] == 0xFF,
          "framebuffer rgb565 -> rgba8888");
    video_audio::AudioRingBuffer ring(4, 2, 44100);
    int16_t in[12] = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12};
    ring.push(in, 6);  // capacidade 4: descarta os 2 frames mais antigos
    check(ring.available_frames() == 4 && ring.dropped_frames() == 2,
          "ring-buffer: overflow descarta o mais antigo");
    int16_t out[12] = {};
    uint32_t got = ring.pop(out, 6);  // pede 6, tem 4: resto é silêncio
    check(got == 4 && out[0] == 5 && out[7] == 12 && out[8] == 0 &&
              ring.underrun_frames() == 2,
          "ring-buffer: pop com underrun preenche silencio");
    check(video_audio::pcm16_to_float(0) == 0.0f &&
              video_audio::pcm16_to_float(-32768) == -1.0f,
          "pcm16 -> float");

    std::filesystem::remove_all(tmp);
    std::printf("\n%d verificacoes, %d falha(s)\n", checks, failures);
    return failures == 0 ? 0 : 1;
}
