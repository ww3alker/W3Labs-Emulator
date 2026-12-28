// bios_loader.cpp — ver bios_loader.hpp. Implementações compactas e
// corretas de SHA-256 (FIPS 180-4), MD5 (RFC 1321) e CRC32 (IEEE),
// parser JSON mínimo e a lógica de validação BYOB.
#include "bios_loader.hpp"

#include <algorithm>
#include <array>
#include <cctype>
#include <cstring>
#include <fstream>
#include <map>
#include <memory>
#include <sstream>

namespace w3::bios {
namespace {

// ============================ utilidades ============================
std::string to_lower(std::string s) {
    std::transform(s.begin(), s.end(), s.begin(),
                   [](unsigned char c) { return (char)std::tolower(c); });
    return s;
}
std::string base_name(const std::string& path) {
    size_t pos = path.find_last_of("/\\");
    return pos == std::string::npos ? path : path.substr(pos + 1);
}
std::string hex_of(const uint8_t* d, size_t n) {
    static const char* h = "0123456789abcdef";
    std::string out;
    out.reserve(n * 2);
    for (size_t i = 0; i < n; ++i) { out += h[d[i] >> 4]; out += h[d[i] & 15]; }
    return out;
}
uint32_t rotr(uint32_t x, int n) { return (x >> n) | (x << (32 - n)); }
uint32_t rotl(uint32_t x, int n) { return (x << n) | (x >> (32 - n)); }

// ============================ SHA-256 ============================
struct Sha256 {
    uint32_t h[8] = {0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,
                     0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19};
    void block(const uint8_t* p) {
        static const uint32_t K[64] = {
            0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
            0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
            0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
            0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
            0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
            0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
            0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
            0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2};
        uint32_t w[64];
        for (int i = 0; i < 16; ++i)
            w[i] = (uint32_t(p[i*4]) << 24) | (uint32_t(p[i*4+1]) << 16) |
                   (uint32_t(p[i*4+2]) << 8) | uint32_t(p[i*4+3]);
        for (int i = 16; i < 64; ++i) {
            uint32_t s0 = rotr(w[i-15],7) ^ rotr(w[i-15],18) ^ (w[i-15] >> 3);
            uint32_t s1 = rotr(w[i-2],17) ^ rotr(w[i-2],19) ^ (w[i-2] >> 10);
            w[i] = w[i-16] + s0 + w[i-7] + s1;
        }
        uint32_t a=h[0],b=h[1],c=h[2],d=h[3],e=h[4],f=h[5],g=h[6],hh=h[7];
        for (int i = 0; i < 64; ++i) {
            uint32_t S1 = rotr(e,6) ^ rotr(e,11) ^ rotr(e,25);
            uint32_t ch = (e & f) ^ (~e & g);
            uint32_t t1 = hh + S1 + ch + K[i] + w[i];
            uint32_t S0 = rotr(a,2) ^ rotr(a,13) ^ rotr(a,22);
            uint32_t maj = (a & b) ^ (a & c) ^ (b & c);
            uint32_t t2 = S0 + maj;
            hh=g; g=f; f=e; e=d+t1; d=c; c=b; b=a; a=t1+t2;
        }
        h[0]+=a; h[1]+=b; h[2]+=c; h[3]+=d; h[4]+=e; h[5]+=f; h[6]+=g; h[7]+=hh;
    }
};

// ============================ MD5 ============================
struct Md5 {
    uint32_t a=0x67452301, b=0xefcdab89, c=0x98badcfe, d=0x10325476;
    void block(const uint8_t* p) {
        static const uint32_t K[64] = {
            0xd76aa478,0xe8c7b756,0x242070db,0xc1bdceee,0xf57c0faf,0x4787c62a,0xa8304613,0xfd469501,
            0x698098d8,0x8b44f7af,0xffff5bb1,0x895cd7be,0x6b901122,0xfd987193,0xa679438e,0x49b40821,
            0xf61e2562,0xc040b340,0x265e5a51,0xe9b6c7aa,0xd62f105d,0x02441453,0xd8a1e681,0xe7d3fbc8,
            0x21e1cde6,0xc33707d6,0xf4d50d87,0x455a14ed,0xa9e3e905,0xfcefa3f8,0x676f02d9,0x8d2a4c8a,
            0xfffa3942,0x8771f681,0x6d9d6122,0xfde5380c,0xa4beea44,0x4bdecfa9,0xf6bb4b60,0xbebfbc70,
            0x289b7ec6,0xeaa127fa,0xd4ef3085,0x04881d05,0xd9d4d039,0xe6db99e5,0x1fa27cf8,0xc4ac5665,
            0xf4292244,0x432aff97,0xab9423a7,0xfc93a039,0x655b59c3,0x8f0ccc92,0xffeff47d,0x85845dd1,
            0x6fa87e4f,0xfe2ce6e0,0xa3014314,0x4e0811a1,0xf7537e82,0xbd3af235,0x2ad7d2bb,0xeb86d391};
        static const int S[64] = {
            7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,
            5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,
            4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,
            6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21};
        uint32_t m[16];
        for (int i = 0; i < 16; ++i)
            m[i] = uint32_t(p[i*4]) | (uint32_t(p[i*4+1]) << 8) |
                   (uint32_t(p[i*4+2]) << 16) | (uint32_t(p[i*4+3]) << 24);
        uint32_t A=a, B=b, C=c, D=d;
        for (int i = 0; i < 64; ++i) {
            uint32_t f; int g;
            if (i < 16)      { f = (B & C) | (~B & D); g = i; }
            else if (i < 32) { f = (D & B) | (~D & C); g = (5*i + 1) % 16; }
            else if (i < 48) { f = B ^ C ^ D;          g = (3*i + 5) % 16; }
            else             { f = C ^ (B | ~D);       g = (7*i) % 16; }
            uint32_t tmp = D; D = C; C = B;
            B = B + rotl(A + f + K[i] + m[g], S[i]);
            A = tmp;
        }
        a+=A; b+=B; c+=C; d+=D;
    }
};

// Padding Merkle-Damgard compartilhado (bit 0x80 + zeros + tamanho).
// big_endian_len: SHA-256; little: MD5.
template <typename H>
void hash_padded(H& ctx, const uint8_t* data, size_t size, bool big_endian_len) {
    size_t full = size / 64 * 64;
    for (size_t off = 0; off < full; off += 64) ctx.block(data + off);
    uint8_t tail[128] = {0};
    size_t rem = size - full;
    if (rem) std::memcpy(tail, data + full, rem);
    tail[rem] = 0x80;
    size_t tail_len = (rem < 56) ? 64 : 128;
    uint64_t bits = uint64_t(size) * 8;
    for (int i = 0; i < 8; ++i) {
        int shift = big_endian_len ? (56 - 8*i) : (8*i);
        tail[tail_len - 8 + i] = uint8_t(bits >> shift);
    }
    ctx.block(tail);
    if (tail_len == 128) ctx.block(tail + 64);
}

// ============================ JSON mínimo ============================
// Valor JSON genérico suficiente para o manifesto (objetos, arrays,
// strings com escapes \uXXXX básicos, números, bool, null).
struct Json {
    enum Type { Null, Bool, Num, Str, Arr, Obj } type = Null;
    bool boolean = false;
    double number = 0;
    std::string str;
    std::vector<Json> arr;
    std::map<std::string, Json> obj;
    const Json* get(const char* key) const {
        if (type != Obj) return nullptr;
        auto it = obj.find(key);
        return it == obj.end() ? nullptr : &it->second;
    }
};

struct JsonParser {
    const char* p;
    const char* end;
    std::string error;
    void ws() { while (p < end && (*p==' '||*p=='\n'||*p=='\r'||*p=='\t')) ++p; }
    bool fail(const char* msg) { error = msg; return false; }
    bool parse_value(Json& out) {
        ws();
        if (p >= end) return fail("fim inesperado do JSON");
        switch (*p) {
            case '{': return parse_obj(out);
            case '[': return parse_arr(out);
            case '"': out.type = Json::Str; return parse_str(out.str);
            case 't': return literal("true", Json::Bool, true, out);
            case 'f': return literal("false", Json::Bool, false, out);
            case 'n': return literal("null", Json::Null, false, out);
            default: return parse_num(out);
        }
    }
    bool literal(const char* word, Json::Type t, bool b, Json& out) {
        size_t n = std::strlen(word);
        if (size_t(end - p) < n || std::strncmp(p, word, n) != 0)
            return fail("literal JSON invalido");
        p += n; out.type = t; out.boolean = b; return true;
    }
    bool parse_num(Json& out) {
        const char* start = p;
        if (p < end && *p == '-') ++p;
        bool any = false;
        while (p < end && (std::isdigit((unsigned char)*p) || *p=='.' ||
                           *p=='e' || *p=='E' || *p=='+' || *p=='-')) { ++p; any = true; }
        if (!any) return fail("numero JSON invalido");
        out.type = Json::Num;
        out.number = std::stod(std::string(start, p));
        return true;
    }
    bool parse_str(std::string& out) {
        if (*p != '"') return fail("esperava string");
        ++p; out.clear();
        while (p < end && *p != '"') {
            if (*p == '\\') {
                ++p;
                if (p >= end) return fail("escape incompleto");
                switch (*p) {
                    case '"': out += '"'; break;
                    case '\\': out += '\\'; break;
                    case '/': out += '/'; break;
                    case 'b': out += '\b'; break;
                    case 'f': out += '\f'; break;
                    case 'n': out += '\n'; break;
                    case 'r': out += '\r'; break;
                    case 't': out += '\t'; break;
                    case 'u': {
                        if (end - p < 5) return fail("\\u incompleto");
                        unsigned cp = 0;
                        for (int i = 1; i <= 4; ++i) {
                            char c = p[i]; cp <<= 4;
                            if (c >= '0' && c <= '9') cp += unsigned(c - '0');
                            else if (c >= 'a' && c <= 'f') cp += unsigned(c - 'a' + 10);
                            else if (c >= 'A' && c <= 'F') cp += unsigned(c - 'A' + 10);
                            else return fail("\\u invalido");
                        }
                        p += 4;
                        // Codifica em UTF-8 (sem pares substitutos: suficiente
                        // para o manifesto, que nao usa caracteres fora do BMP).
                        if (cp < 0x80) out += char(cp);
                        else if (cp < 0x800) {
                            out += char(0xC0 | (cp >> 6));
                            out += char(0x80 | (cp & 0x3F));
                        } else {
                            out += char(0xE0 | (cp >> 12));
                            out += char(0x80 | ((cp >> 6) & 0x3F));
                            out += char(0x80 | (cp & 0x3F));
                        }
                        break;
                    }
                    default: return fail("escape invalido");
                }
                ++p;
            } else {
                out += *p++;
            }
        }
        if (p >= end) return fail("string nao terminada");
        ++p;  // fecha aspas
        return true;
    }
    bool parse_arr(Json& out) {
        out.type = Json::Arr; ++p; ws();
        if (p < end && *p == ']') { ++p; return true; }
        while (true) {
            Json v;
            if (!parse_value(v)) return false;
            out.arr.push_back(std::move(v));
            ws();
            if (p < end && *p == ',') { ++p; continue; }
            if (p < end && *p == ']') { ++p; return true; }
            return fail("esperava ',' ou ']'");
        }
    }
    bool parse_obj(Json& out) {
        out.type = Json::Obj; ++p; ws();
        if (p < end && *p == '}') { ++p; return true; }
        while (true) {
            ws();
            std::string key;
            if (p >= end || *p != '"' || !parse_str(key)) return fail("esperava chave");
            ws();
            if (p >= end || *p != ':') return fail("esperava ':'");
            ++p;
            Json v;
            if (!parse_value(v)) return false;
            out.obj[std::move(key)] = std::move(v);
            ws();
            if (p < end && *p == ',') { ++p; continue; }
            if (p < end && *p == '}') { ++p; return true; }
            return fail("esperava ',' ou '}'");
        }
    }
};

std::string json_str(const Json* j, const std::string& fallback = "") {
    return (j && j->type == Json::Str) ? j->str : fallback;
}
bool json_bool(const Json* j, bool fallback = false) {
    return (j && j->type == Json::Bool) ? j->boolean : fallback;
}
std::optional<std::string> json_opt_str(const Json* j) {
    if (j && j->type == Json::Str) return j->str;
    return std::nullopt;
}

}  // namespace

// ============================ hashes públicos ============================
std::string sha256_hex(const uint8_t* data, size_t size) {
    Sha256 ctx;
    hash_padded(ctx, data, size, true);
    uint8_t digest[32];
    for (int i = 0; i < 8; ++i)
        for (int j = 0; j < 4; ++j)
            digest[i*4+j] = uint8_t(ctx.h[i] >> (24 - 8*j));
    return hex_of(digest, 32);
}

std::string md5_hex(const uint8_t* data, size_t size) {
    Md5 ctx;
    hash_padded(ctx, data, size, false);
    uint32_t words[4] = {ctx.a, ctx.b, ctx.c, ctx.d};
    uint8_t digest[16];
    for (int i = 0; i < 4; ++i)
        for (int j = 0; j < 4; ++j)
            digest[i*4+j] = uint8_t(words[i] >> (8*j));
    return hex_of(digest, 16);
}

uint32_t crc32(const uint8_t* data, size_t size) {
    static const std::array<uint32_t, 256> table = [] {
        std::array<uint32_t, 256> t{};
        for (uint32_t i = 0; i < 256; ++i) {
            uint32_t c = i;
            for (int k = 0; k < 8; ++k) c = (c & 1) ? (0xEDB88320u ^ (c >> 1)) : (c >> 1);
            t[i] = c;
        }
        return t;
    }();
    uint32_t crc = 0xFFFFFFFFu;
    for (size_t i = 0; i < size; ++i)
        crc = table[(crc ^ data[i]) & 0xFF] ^ (crc >> 8);
    return crc ^ 0xFFFFFFFFu;
}

// ============================ manifesto ============================
const SystemEntry* Manifest::find(const std::string& system_id) const {
    for (const auto& s : systems)
        if (s.system_id == system_id) return &s;
    return nullptr;
}

std::optional<Manifest> parse_manifest(const std::string& json_text, std::string* error) {
    JsonParser parser{json_text.data(), json_text.data() + json_text.size(), ""};
    Json root;
    if (!parser.parse_value(root)) {
        if (error) *error = "JSON invalido: " + parser.error;
        return std::nullopt;
    }
    parser.ws();
    if (parser.p != parser.end) {
        if (error) *error = "JSON invalido: conteudo apos o documento";
        return std::nullopt;
    }
    Manifest manifest;
    const Json* version = root.get("version");
    manifest.version = (version && version->type == Json::Num) ? int(version->number) : 0;
    const Json* systems = root.get("systems");
    if (!systems || systems->type != Json::Arr) {
        if (error) *error = "manifesto sem array 'systems'";
        return std::nullopt;
    }
    for (const Json& js : systems->arr) {
        SystemEntry entry;
        entry.system_id = json_str(js.get("system_id"));
        entry.display_name = json_str(js.get("display_name"));
        entry.bios_required = json_bool(js.get("bios_required"));
        entry.hle_fallback_available = json_bool(js.get("hle_fallback_available"));
        entry.hle_warning = json_str(js.get("hle_warning"));
        entry.note = json_str(js.get("note"));
        const Json* files = js.get("accepted_files");
        if (files && files->type == Json::Arr) {
            for (const Json& jf : files->arr) {
                AcceptedFile f;
                f.canonical_name = json_str(jf.get("canonical_name"));
                if (const Json* r = jf.get("region"); r && r->type == Json::Str)
                    f.region = r->str;
                if (const Json* s = jf.get("size_bytes"); s && s->type == Json::Num)
                    f.size_bytes = uint64_t(s->number);
                if (auto m = json_opt_str(jf.get("md5"))) f.md5 = to_lower(*m);
                if (auto s = json_opt_str(jf.get("sha256"))) f.sha256 = to_lower(*s);
                if (const Json* pr = jf.get("priority"); pr && pr->type == Json::Num)
                    f.priority = int(pr->number);
                f.auxiliary = json_bool(jf.get("auxiliary"));
                entry.accepted_files.push_back(std::move(f));
            }
        }
        manifest.systems.push_back(std::move(entry));
    }
    return manifest;
}

std::optional<Manifest> load_manifest(const std::string& path, std::string* error) {
    std::ifstream in(path, std::ios::binary);
    if (!in) {
        if (error) *error = "nao foi possivel abrir o manifesto: " + path;
        return std::nullopt;
    }
    std::ostringstream ss;
    ss << in.rdbuf();
    return parse_manifest(ss.str(), error);
}

// ============================ validação ============================
const char* status_string(Status s) {
    switch (s) {
        case Status::Verified: return "VERIFIED";
        case Status::Alternative: return "ALTERNATIVE";
        case Status::Corrupted: return "CORRUPTED";
        case Status::Missing: return "MISSING";
    }
    return "MISSING";
}

Validation validate_file(const Manifest& manifest, const std::string& system_id,
                         const std::string& file_path) {
    Validation v;
    const SystemEntry* system = manifest.find(system_id);
    if (!system) {
        v.status = Status::Missing;
        v.message = "sistema desconhecido no manifesto: " + system_id;
        return v;
    }
    v.hle_fallback_available = system->hle_fallback_available;

    std::ifstream in(file_path, std::ios::binary);
    if (!in) {
        v.status = Status::Missing;
        v.message = system->hle_fallback_available
            ? "BIOS ausente; fallback HLE disponivel. " + system->hle_warning
            : "BIOS ausente e sem fallback HLE; importe sua BIOS original (BYOB).";
        return v;
    }
    std::vector<uint8_t> data((std::istreambuf_iterator<char>(in)),
                              std::istreambuf_iterator<char>());
    v.size_bytes = data.size();
    v.sha256 = sha256_hex(data.data(), data.size());
    v.md5 = md5_hex(data.data(), data.size());
    v.crc32_value = crc32(data.data(), data.size());

    const std::string name = to_lower(base_name(file_path));
    const AcceptedFile* by_name = nullptr;
    const AcceptedFile* by_hash = nullptr;
    for (const auto& f : system->accepted_files) {
        if (to_lower(f.canonical_name) == name) by_name = &f;
        bool hash_matches =
            (f.sha256 && *f.sha256 == v.sha256) || (f.md5 && *f.md5 == v.md5);
        if (hash_matches && (!by_hash || f.priority < by_hash->priority)) by_hash = &f;
    }

    auto fill_match = [&](const AcceptedFile& f) {
        v.matched_name = f.canonical_name;
        v.region = f.region.value_or("");
    };

    if (by_name) {
        fill_match(*by_name);
        if (by_name->size_bytes && *by_name->size_bytes != v.size_bytes) {
            v.status = Status::Corrupted;
            v.message = "tamanho divergente: esperado " +
                        std::to_string(*by_name->size_bytes) + " bytes, arquivo tem " +
                        std::to_string(v.size_bytes) + " bytes.";
            return v;
        }
        bool has_hash = by_name->sha256.has_value() || by_name->md5.has_value();
        bool hash_ok = (!by_name->sha256 || *by_name->sha256 == v.sha256) &&
                       (!by_name->md5 || *by_name->md5 == v.md5);
        if (has_hash && !hash_ok) {
            v.status = Status::Corrupted;
            v.message = "hash divergente do manifesto para " + by_name->canonical_name +
                        " (arquivo corrompido ou de outra revisao).";
            return v;
        }
        if (!has_hash) {
            v.status = Status::Alternative;
            v.message = "nome e tamanho conferem, mas o manifesto nao tem hash "
                        "para " + by_name->canonical_name + " (verificacao parcial).";
            return v;
        }
        v.status = by_name->priority == 1 ? Status::Verified : Status::Alternative;
        v.message = v.status == Status::Verified
            ? "BIOS verificada contra o manifesto."
            : "BIOS valida de regiao/revisao alternativa (" + v.region + ").";
        return v;
    }

    if (by_hash) {
        fill_match(*by_hash);
        v.status = Status::Alternative;
        v.message = "hash confere com " + by_hash->canonical_name +
                    ", mas o nome do arquivo e diferente do canonico.";
        return v;
    }

    v.status = Status::Corrupted;
    v.message = "arquivo nao reconhecido para " + system->display_name +
                ": nome e hash fora do manifesto.";
    return v;
}

std::optional<AcceptedFile> select_default(const Manifest& manifest,
                                           const std::string& system_id,
                                           const std::string& preferred_region) {
    const SystemEntry* system = manifest.find(system_id);
    if (!system) return std::nullopt;
    const AcceptedFile* best = nullptr;
    for (const auto& f : system->accepted_files) {
        if (f.auxiliary) continue;
        if (!preferred_region.empty() && f.region && *f.region == preferred_region) {
            if (!best || f.priority < best->priority) best = &f;
        }
    }
    if (best) return *best;
    for (const auto& f : system->accepted_files) {
        if (f.auxiliary) continue;
        if (!best || f.priority < best->priority) best = &f;
    }
    if (!best) return std::nullopt;
    return *best;
}

bool should_use_hle(const Manifest& manifest, const std::string& system_id,
                    const Validation& validation) {
    const SystemEntry* system = manifest.find(system_id);
    if (!system || !system->hle_fallback_available) return false;
    return validation.status == Status::Missing ||
           validation.status == Status::Corrupted;
}

}  // namespace w3::bios
