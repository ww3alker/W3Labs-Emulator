-- W3Labs-EmulAI 2.0.0 — banco local SQLite (schema v1)
-- BYOB: guarda apenas metadados/hashes de BIOS importadas pelo usuário.
-- Nunca armazena conteúdo de BIOS/ROM/firmware proprietário.
-- Aplicar com: sqlite3 emulai.db < sqlite_local_v1.sql

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA user_version = 1;

BEGIN TRANSACTION;

-- BIOS importadas e validadas contra schemas/bios_manifest.json
CREATE TABLE IF NOT EXISTS bios_registry (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    system_id         TEXT    NOT NULL,
    canonical_name    TEXT    NOT NULL,
    region            TEXT    CHECK (region IS NULL OR region IN ('NTSC-U', 'NTSC-J', 'PAL', 'ANY')),
    file_path         TEXT    NOT NULL UNIQUE,
    size_bytes        INTEGER CHECK (size_bytes IS NULL OR size_bytes > 0),
    md5               TEXT    CHECK (md5 IS NULL OR (length(md5) = 32 AND md5 NOT GLOB '*[^0-9a-f]*')),
    sha256            TEXT    CHECK (sha256 IS NULL OR (length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*')),
    crc32             TEXT    CHECK (crc32 IS NULL OR (length(crc32) = 8 AND crc32 NOT GLOB '*[^0-9a-f]*')),
    status            TEXT    NOT NULL DEFAULT 'MISSING'
                              CHECK (status IN ('VERIFIED', 'ALTERNATIVE', 'CORRUPTED', 'MISSING')),
    auxiliary         INTEGER NOT NULL DEFAULT 0 CHECK (auxiliary IN (0, 1)),
    is_default        INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
    imported_at       TEXT    NOT NULL DEFAULT (datetime('now')),
    last_validated_at TEXT,
    UNIQUE (system_id, canonical_name, file_path)
);
CREATE INDEX IF NOT EXISTS idx_bios_system_status ON bios_registry (system_id, status);
-- No máximo uma BIOS padrão (não auxiliar) por sistema.
CREATE UNIQUE INDEX IF NOT EXISTS idx_bios_one_default
    ON bios_registry (system_id) WHERE is_default = 1 AND auxiliary = 0;

-- Biblioteca de jogos do usuário (metadados; o arquivo fica onde o usuário o tem)
CREATE TABLE IF NOT EXISTS games_library (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    system_id        TEXT    NOT NULL,
    title            TEXT    NOT NULL,
    file_path        TEXT    NOT NULL UNIQUE,
    size_bytes       INTEGER CHECK (size_bytes IS NULL OR size_bytes > 0),
    md5              TEXT    CHECK (md5 IS NULL OR (length(md5) = 32 AND md5 NOT GLOB '*[^0-9a-f]*')),
    sha256           TEXT    CHECK (sha256 IS NULL OR (length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*')),
    crc32            TEXT    CHECK (crc32 IS NULL OR (length(crc32) = 8 AND crc32 NOT GLOB '*[^0-9a-f]*')),
    region           TEXT    CHECK (region IS NULL OR region IN ('NTSC-U', 'NTSC-J', 'PAL', 'ANY')),
    cover_path       TEXT,
    favorite         INTEGER NOT NULL DEFAULT 0 CHECK (favorite IN (0, 1)),
    playtime_seconds INTEGER NOT NULL DEFAULT 0 CHECK (playtime_seconds >= 0),
    last_played_at   TEXT,
    boot_mode        TEXT    NOT NULL DEFAULT 'FULL'
                             CHECK (boot_mode IN ('FULL', 'FAST', 'HLE')),
    bios_id          INTEGER REFERENCES bios_registry (id) ON DELETE SET NULL,
    config_json      TEXT    NOT NULL DEFAULT '{}' CHECK (json_valid(config_json)),
    added_at         TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_games_system ON games_library (system_id);
CREATE INDEX IF NOT EXISTS idx_games_last_played ON games_library (last_played_at DESC);

-- Saves: SRAM/bateria, save states manuais e automáticos
CREATE TABLE IF NOT EXISTS save_records (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id    INTEGER NOT NULL REFERENCES games_library (id) ON DELETE CASCADE,
    kind       TEXT    NOT NULL CHECK (kind IN ('SRAM', 'STATE', 'AUTO_STATE', 'MEMORY_CARD')),
    slot       INTEGER NOT NULL DEFAULT 0 CHECK (slot >= 0),
    file_path  TEXT    NOT NULL,
    size_bytes INTEGER CHECK (size_bytes IS NULL OR size_bytes >= 0),
    sha256     TEXT    CHECK (sha256 IS NULL OR (length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*')),
    created_at TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT    NOT NULL DEFAULT (datetime('now')),
    UNIQUE (game_id, kind, slot)
);
CREATE INDEX IF NOT EXISTS idx_saves_game ON save_records (game_id, kind);

-- Perfis de controle (layout/remap em JSON, por modelo)
CREATE TABLE IF NOT EXISTS controller_profiles (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL UNIQUE,
    model       TEXT    NOT NULL,
    system_id   TEXT,
    layout_json TEXT    NOT NULL DEFAULT '{}' CHECK (json_valid(layout_json)),
    is_default  INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_controller_one_default_per_model
    ON controller_profiles (model) WHERE is_default = 1;

-- Diagnóstico de boot: cada tentativa registra modo, resultado e código de erro
CREATE TABLE IF NOT EXISTS boot_diagnostics (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id     INTEGER REFERENCES games_library (id) ON DELETE SET NULL,
    system_id   TEXT    NOT NULL,
    bios_id     INTEGER REFERENCES bios_registry (id) ON DELETE SET NULL,
    boot_mode   TEXT    NOT NULL CHECK (boot_mode IN ('FULL', 'FAST', 'HLE')),
    status      TEXT    NOT NULL CHECK (status IN ('OK', 'WARNING', 'ERROR')),
    error_code  TEXT    CHECK (error_code IS NULL OR error_code IN (
                    'ERR_BIOS_MISSING', 'ERR_BIOS_CORRUPTED', 'ERR_BIOS_REGION_MISMATCH',
                    'ERR_CORE_MISSING', 'ERR_CORE_LOAD_FAILED', 'ERR_GAME_NOT_FOUND',
                    'ERR_GAME_UNSUPPORTED', 'ERR_SAVE_FAILED', 'ERR_UNKNOWN')),
    message     TEXT    NOT NULL DEFAULT '',
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_boot_diag_system_time
    ON boot_diagnostics (system_id, created_at DESC);

COMMIT;
