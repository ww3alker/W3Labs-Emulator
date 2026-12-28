#!/usr/bin/env python3
"""Apply ROM patches. Stdlib only.
IPS: fully implemented (normal + RLE records + truncate extension).
BPS: basic implementation (source/target checksums verified, SourceRead/
TargetRead/SourceCopy/TargetCopy) for uncompressed BPS patches.
UPS/xDelta: detected and reported honestly as not applied by this tool
(use a dedicated tool); exit code 3. Nothing is faked."""
from __future__ import annotations
import argparse, binascii, sys
from pathlib import Path

def apply_ips(rom: bytes, patch: bytes) -> bytes:
    if patch[:5] != b"PATCH":
        raise ValueError("not an IPS patch (missing PATCH header)")
    out = bytearray(rom)
    pos, truncate = 5, None
    while True:
        if patch[pos:pos+3] == b"EOF":
            pos += 3
            if len(patch) - pos >= 3:
                truncate = int.from_bytes(patch[pos:pos+3], "big")
            break
        if pos + 5 > len(patch):
            raise ValueError("truncated IPS record")
        offset = int.from_bytes(patch[pos:pos+3], "big")
        size = int.from_bytes(patch[pos+3:pos+5], "big")
        pos += 5
        if size == 0:  # RLE
            if pos + 3 > len(patch):
                raise ValueError("truncated IPS RLE record")
            rle_size = int.from_bytes(patch[pos:pos+2], "big")
            value = patch[pos+2]; pos += 3
            data = bytes([value]) * rle_size
        else:
            data = patch[pos:pos+size]
            if len(data) != size:
                raise ValueError("truncated IPS data")
            pos += size
        end = offset + len(data)
        if end > len(out):
            out.extend(b"\x00" * (end - len(out)))
        out[offset:end] = data
    if truncate is not None:
        if truncate < len(out):
            del out[truncate:]
        else:
            out.extend(b"\x00" * (truncate - len(out)))
    return bytes(out)

def _bps_varint(patch: bytes, pos: int) -> tuple[int, int]:
    result, shift = 0, 1
    while True:
        x = patch[pos]; pos += 1
        result += (x & 0x7F) * shift
        if x & 0x80:
            break
        shift <<= 7
        result += shift
    return result, pos

def apply_bps(rom: bytes, patch: bytes) -> bytes:
    if patch[:4] != b"BPS1":
        raise ValueError("not a BPS patch (missing BPS1 header)")
    if len(patch) < 4 + 12:
        raise ValueError("truncated BPS patch")
    src_crc, tgt_crc, patch_crc = (int.from_bytes(patch[-12+i*4:-8+i*4] if i < 2 else patch[-4:], "little")
                                   for i in range(3))
    if binascii.crc32(patch[:-4]) & 0xFFFFFFFF != patch_crc:
        raise ValueError("BPS patch CRC mismatch")
    if binascii.crc32(rom) & 0xFFFFFFFF != src_crc:
        raise ValueError("BPS source CRC mismatch: wrong base ROM")
    pos = 4
    src_size, pos = _bps_varint(patch, pos)
    tgt_size, pos = _bps_varint(patch, pos)
    meta_size, pos = _bps_varint(patch, pos)
    pos += meta_size
    if src_size != len(rom):
        raise ValueError(f"BPS source size mismatch: expected {src_size}, got {len(rom)}")
    out = bytearray()
    src_rel = tgt_rel = 0
    end = len(patch) - 12
    while pos < end:
        action, pos = _bps_varint(patch, pos)
        mode, length = action & 3, (action >> 2) + 1
        if mode == 0:  # SourceRead
            start = len(out)
            out += rom[start:start+length]
        elif mode == 1:  # TargetRead
            out += patch[pos:pos+length]; pos += length
        elif mode == 2:  # SourceCopy
            delta, pos = _bps_varint(patch, pos)
            src_rel += (-1 if delta & 1 else 1) * (delta >> 1)
            for _ in range(length):
                out.append(rom[src_rel]); src_rel += 1
        else:  # TargetCopy
            delta, pos = _bps_varint(patch, pos)
            tgt_rel += (-1 if delta & 1 else 1) * (delta >> 1)
            for _ in range(length):
                out.append(out[tgt_rel]); tgt_rel += 1
    if len(out) != tgt_size:
        raise ValueError(f"BPS target size mismatch: expected {tgt_size}, got {len(out)}")
    if binascii.crc32(bytes(out)) & 0xFFFFFFFF != tgt_crc:
        raise ValueError("BPS target CRC mismatch")
    return bytes(out)

def detect_format(patch: bytes) -> str:
    if patch[:5] == b"PATCH": return "ips"
    if patch[:4] == b"BPS1": return "bps"
    if patch[:4] == b"UPS1": return "ups"
    if patch[:3] == b"\xd6\xc3\xc4": return "xdelta"
    return "unknown"

def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("rom"); ap.add_argument("patch"); ap.add_argument("output")
    args = ap.parse_args(argv)
    rom = Path(args.rom).read_bytes()
    patch = Path(args.patch).read_bytes()
    fmt = detect_format(patch)
    try:
        if fmt == "ips":
            result = apply_ips(rom, patch)
        elif fmt == "bps":
            result = apply_bps(rom, patch)
        elif fmt in ("ups", "xdelta"):
            print(f"error: {fmt.upper()} patch detected but NOT applied by this tool. "
                  f"Use a dedicated {fmt} tool; no output was written.", file=sys.stderr)
            return 3
        else:
            print("error: unknown patch format; no output was written.", file=sys.stderr)
            return 3
    except (ValueError, IndexError) as e:
        print(f"error: {e}", file=sys.stderr); return 1
    Path(args.output).write_bytes(result)
    print(f"applied {fmt.upper()} patch: {len(rom)} -> {len(result)} bytes -> {args.output}")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
