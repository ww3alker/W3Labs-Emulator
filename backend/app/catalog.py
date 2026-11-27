from dataclasses import dataclass


@dataclass(frozen=True)
class BiosRequirement:
    filenames: tuple[str, ...] = ()
    expected_md5: dict[str, str] | None = None
    alternatives: tuple[tuple[str, ...], ...] = ()
    optional: bool = False

    @property
    def groups(self) -> tuple[tuple[str, ...], ...]:
        if self.alternatives:
            return self.alternatives
        return tuple((filename,) for filename in self.filenames)

    @property
    def required(self) -> bool:
        return not self.optional and bool(self.groups)


@dataclass(frozen=True)
class ConsoleDefinition:
    slug: str
    name: str
    short_name: str
    manufacturer: str
    release_year: int
    generation: str
    extensions: tuple[str, ...]
    core_candidates: tuple[str, ...]
    engine: str = "libretro"
    bios: BiosRequirement | None = None
    executable_setting: str | None = None
    args_template: str = "{game_path}"
    firmware_note: str = ""
    firmware_source: str | None = None


CONSOLE_DEFINITIONS: dict[str, ConsoleDefinition] = {
    "nes": ConsoleDefinition(
        "nes", "Nintendo Entertainment System", "NES", "Nintendo", 1983, "8-bit",
        (".nes", ".fds", ".zip"), ("mesen_libretro", "nestopia_libretro"),
        firmware_note="Não exige BIOS para os cores recomendados.",
    ),
    "snes": ConsoleDefinition(
        "snes", "Super Nintendo", "SNES", "Nintendo", 1990, "16-bit",
        (".smc", ".sfc", ".zip"), ("bsnes_libretro", "snes9x_libretro"),
        firmware_note="Não exige BIOS para os cores recomendados.",
    ),
    "n64": ConsoleDefinition(
        "n64", "Nintendo 64", "N64", "Nintendo", 1996, "64-bit",
        (".z64", ".n64", ".v64"), ("mupen64plus_next_libretro",),
        firmware_note="Não exige BIOS para o core recomendado.",
    ),
    "ps1": ConsoleDefinition(
        "ps1", "PlayStation", "PS1", "Sony", 1994, "32-bit",
        (".chd", ".bin", ".cue", ".pbp", ".iso"), ("swanstation_libretro", "beetle_psx_hw_libretro"),
        bios=BiosRequirement(
            expected_md5={
                "scph5500.bin": "8dd7d5296a650fac7319bce665a6a53c",
                "scph5501.bin": "490f666e1afb15b7362b406ed1cea246",
                "scph5502.bin": "32736f17079d0b2b7024407c39bd3050",
                "PSXONPSP660.bin": "c53ca5908936d412331790f4426c6c33",
                "ps1_rom.bin": "81bbe60ba7a3d1cea1d48c14cbcc647b",
            },
            alternatives=(("scph5500.bin", "scph5501.bin", "scph5502.bin", "PSXONPSP660.bin", "ps1_rom.bin", "openbios.bin"),),
        ),
        firmware_note="A Libretro aceita uma BIOS regional ou openbios.bin. O Beetle PSX também oferece HLE, mas uma BIOS própria melhora a compatibilidade.",
        firmware_source="https://docs.libretro.com/library/beetle_psx/#bios",
    ),
    "ps2": ConsoleDefinition(
        "ps2", "PlayStation 2", "PS2", "Sony", 2000, "128-bit",
        (".chd", ".iso", ".cso"), ("pcsx2_libretro", "lrps2"),
        bios=BiosRequirement(("SCPH-70012.bin",)),
        firmware_note="A BIOS deve ser extraída do seu próprio PS2. A documentação oficial recomenda conferir o SHA1 no DAT ReDump; o W3Labs verifica o nome quando não há hash oficial fixo.",
        firmware_source="https://pcsx2.net/docs/setup/bios/",
    ),
    "ps3": ConsoleDefinition(
        "ps3", "PlayStation 3", "PS3", "Sony", 2006, "7ª geração",
        (".iso",), (), engine="standalone",
        executable_setting="paths.rpcs3", args_template="--no-gui {game_path}",
        firmware_note="O PS3 usa firmware do sistema, não uma BIOS avulsa. Instale o PS3UPDAT.PUP pelo instalador de firmware do próprio RPCS3.",
        firmware_source="https://rpcs3.net/quickstart",
    ),
    "xbox": ConsoleDefinition(
        "xbox", "Xbox Clássico", "XBOX", "Microsoft", 2001, "6ª geração",
        (".xiso", ".iso"), (), engine="standalone",
        bios=BiosRequirement(
            expected_md5={"mcpx_1.0.bin": "d49c52a4102f6df7bcf8d0617ac475ed"},
            alternatives=(("mcpx_1.0.bin",), ("Complex_4627.bin",)),
        ),
        executable_setting="paths.xemu", args_template="-full-screen -dvd_path {game_path}",
        firmware_note="São necessários MCPX e uma flash ROM modificada/debug. Os arquivos devem ser extraídos do seu Xbox físico; o xemu também precisa de uma imagem de HDD.",
        firmware_source="https://xemu.app/docs/required-files/",
    ),
    "xbox360": ConsoleDefinition(
        "xbox360", "Xbox 360", "X360", "Microsoft", 2005, "7ª geração",
        (".xex", ".iso", ".god"), (), engine="standalone",
        executable_setting="paths.xenia", args_template="--fullscreen {game_path}",
        firmware_note="A documentação oficial informa que Xenia não exige arquivos de sistema do Xbox 360.",
        firmware_source="https://github.com/xenia-canary/xenia-canary/wiki/Quickstart",
    ),
    "psp": ConsoleDefinition(
        "psp", "PlayStation Portable", "PSP", "Sony", 2004, "Portátil",
        (".cso", ".iso", ".pbp"), ("ppsspp_libretro",),
        firmware_note="PPSSPP é HLE e não exige BIOS. Assets auxiliares de fontes e compatibilidade são recomendados.",
        firmware_source="https://docs.libretro.com/library/ppsspp/#setup-required",
    ),
    "gamecube": ConsoleDefinition(
        "gamecube", "Nintendo GameCube", "GCN", "Nintendo", 2001, "6ª geração",
        (".cso", ".iso", ".rvz", ".wbfs", ".gcm"), ("dolphin_libretro",),
        bios=BiosRequirement(("IPL.bin",), optional=True),
        firmware_note="IPL.bin é opcional para a maioria dos jogos. A pasta Dolphin Sys é recomendada para compatibilidade.",
        firmware_source="https://docs.libretro.com/library/dolphin/#bios",
    ),
    "wii": ConsoleDefinition(
        "wii", "Nintendo Wii", "WII", "Nintendo", 2006, "7ª geração",
        (".cso", ".iso", ".rvz", ".wbfs", ".wad"), ("dolphin_libretro",),
        bios=BiosRequirement(("IPL.bin",), optional=True),
        firmware_note="IPL.bin é opcional para a maioria dos jogos. A pasta Dolphin Sys é recomendada para compatibilidade.",
        firmware_source="https://docs.libretro.com/library/dolphin/#bios",
    ),
    "switch": ConsoleDefinition(
        "switch", "Nintendo Switch", "SWITCH", "Nintendo", 2017, "Híbrida",
        (".nsp", ".xci", ".nsz", ".xcz", ".nca"), (), engine="standalone",
        bios=BiosRequirement(("prod.keys", "title.keys")),
        executable_setting="paths.ryujinx", args_template="{game_path}",
        firmware_note="Ryujinx exige prod.keys, title.keys e firmware fornecidos pelo usuário. Esses arquivos não são incluídos no instalador.",
        firmware_source="https://github.com/Ryubing/Assets",
    ),
}


DEFAULT_SETTINGS: dict[str, object] = {
    "general.language": "pt",
    "graphics.internal_resolution": "1x",
    "graphics.filter": "bilinear",
    "graphics.fullscreen": True,
    "metadata.auto_enrich": True,
    "controller.confirm_button": "south",
    "controller.deadzone": 0.18,
    "paths.roms_root": None,
    "paths.bios_dir": None,
    "paths.cores_root": None,
    "paths.retroarch": None,
    "paths.rpcs3": None,
    "paths.xemu": None,
    "paths.xenia": None,
    "paths.pcsx2": None,
    "paths.ryujinx": None,
}
