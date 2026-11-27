"""initial schema

Revision ID: 0001_initial
Revises:
Create Date: 2026-11-27
"""

from alembic import op
import sqlalchemy as sa


revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "consoles",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("slug", sa.String(40), nullable=False, unique=True),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("manufacturer", sa.String(80), nullable=False),
        sa.Column("release_year", sa.Integer(), nullable=False),
        sa.Column("rom_directory", sa.String(1024), nullable=False),
        sa.Column("bios_required", sa.Boolean(), nullable=False),
        sa.Column("bios_status", sa.Boolean(), nullable=False),
        sa.Column("core_path", sa.String(1024), nullable=True),
        sa.Column("launch_args_template", sa.Text(), nullable=False),
    )
    op.create_table(
        "games",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("console_id", sa.Integer(), sa.ForeignKey("consoles.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(300), nullable=False),
        sa.Column("clean_title", sa.String(300), nullable=False),
        sa.Column("file_path", sa.String(2048), nullable=False, unique=True),
        sa.Column("file_hash_md5", sa.String(32), nullable=True),
        sa.Column("cover_local_path", sa.String(1024), nullable=True),
        sa.Column("banner_local_path", sa.String(1024), nullable=True),
        sa.Column("wikipedia_url", sa.String(1024), nullable=True),
        sa.Column("summary", sa.Text(), nullable=True),
        sa.Column("developer", sa.String(300), nullable=True),
        sa.Column("release_date", sa.Date(), nullable=True),
        sa.Column("genre", sa.String(300), nullable=True),
        sa.Column("playtime_seconds", sa.Integer(), nullable=False),
        sa.Column("last_played_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("is_favorite", sa.Boolean(), nullable=False),
        sa.Column("custom_core_override", sa.String(1024), nullable=True),
    )
    op.create_table(
        "save_states",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("game_id", sa.Integer(), sa.ForeignKey("games.id", ondelete="CASCADE"), nullable=False),
        sa.Column("slot_number", sa.Integer(), nullable=False),
        sa.Column("state_file_path", sa.String(2048), nullable=False),
        sa.Column("screenshot_path", sa.String(2048), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("game_id", "slot_number", name="uq_save_state_game_slot"),
    )
    op.create_table(
        "controller_profiles",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("console_id", sa.Integer(), sa.ForeignKey("consoles.id", ondelete="CASCADE"), nullable=True),
        sa.Column("device_guid", sa.String(300), nullable=False),
        sa.Column("mapping_json", sa.JSON(), nullable=False),
    )
    op.create_table(
        "app_settings",
        sa.Column("key", sa.String(120), primary_key=True),
        sa.Column("value", sa.JSON(), nullable=False),
    )
    op.create_index("ix_games_file_hash_md5", "games", ["file_hash_md5"])
    op.create_index("ix_games_console_title", "games", ["console_id", "title"])
    op.create_index("ix_games_clean_title", "games", ["clean_title"])
    op.create_index("ix_games_favorite", "games", ["is_favorite"])
    op.create_index("ix_games_last_played", "games", ["last_played_at"])
    op.create_index("ix_save_states_game_id", "save_states", ["game_id"])
    op.create_index("ix_controller_profiles_console_device", "controller_profiles", ["console_id", "device_guid"])
    op.execute(
        "CREATE VIRTUAL TABLE games_fts USING fts5(title, clean_title, developer, content='games', content_rowid='id', tokenize='unicode61 remove_diacritics 2')"
    )
    op.execute(
        "CREATE TRIGGER games_ai AFTER INSERT ON games BEGIN INSERT INTO games_fts(rowid,title,clean_title,developer) VALUES(new.id,new.title,new.clean_title,new.developer); END"
    )
    op.execute(
        "CREATE TRIGGER games_ad AFTER DELETE ON games BEGIN INSERT INTO games_fts(games_fts,rowid,title,clean_title,developer) VALUES('delete',old.id,old.title,old.clean_title,old.developer); END"
    )
    op.execute(
        "CREATE TRIGGER games_au AFTER UPDATE ON games BEGIN INSERT INTO games_fts(games_fts,rowid,title,clean_title,developer) VALUES('delete',old.id,old.title,old.clean_title,old.developer); INSERT INTO games_fts(rowid,title,clean_title,developer) VALUES(new.id,new.title,new.clean_title,new.developer); END"
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS games_au")
    op.execute("DROP TRIGGER IF EXISTS games_ad")
    op.execute("DROP TRIGGER IF EXISTS games_ai")
    op.execute("DROP TABLE IF EXISTS games_fts")
    op.drop_index("ix_controller_profiles_console_device", table_name="controller_profiles")
    op.drop_index("ix_save_states_game_id", table_name="save_states")
    op.drop_index("ix_games_last_played", table_name="games")
    op.drop_index("ix_games_favorite", table_name="games")
    op.drop_index("ix_games_clean_title", table_name="games")
    op.drop_index("ix_games_console_title", table_name="games")
    op.drop_index("ix_games_file_hash_md5", table_name="games")
    op.drop_table("controller_profiles")
    op.drop_table("app_settings")
    op.drop_table("save_states")
    op.drop_table("games")
    op.drop_table("consoles")
