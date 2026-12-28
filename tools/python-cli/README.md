# W3Labs-EmulAI — Python CLI tools 2.0.0 (stdlib only)

BYOB: these tools hash/patch/compress **your own** files locally. No BIOS/ROM
is shipped, downloaded or uploaded.

```bash
python3 w3_bios_audit.py ~/my-bios-folder [--manifest path] [--json]   # exit 0/1/2
python3 w3_patcher.py game.rom patch.ips game-patched.rom             # IPS full; BPS basic; UPS/xDelta detected, honestly not applied (exit 3)
python3 w3_disc_compress.py game.cue game.chd [--media cd|dvd|hd] [--dry-run]  # needs chdman in PATH
python3 w3_headless_qa.py [--manifest path] [--json]
python3 -m pytest tests -q   # or: python3 tests/test_cli.py
```
