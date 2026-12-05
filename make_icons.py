"""Generate simple PNG icons without third-party dependencies."""
import struct
import zlib
from pathlib import Path

HERE = Path(__file__).parent
W, H = 64, 64


def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def make(size):
    scale = size / W
    rows = []
    for y in range(size):
        row = bytearray()
        gy = y / scale
        for x in range(size):
            gx = x / scale
            # rounded-square mask
            radius = 12
            inside = True
            cx = min(max(gx, radius), W - radius)
            cy = min(max(gy, radius), H - radius)
            if (gx - cx) ** 2 + (gy - cy) ** 2 > radius ** 2:
                inside = False
            if not inside:
                row += bytes((247, 245, 240, 0))
                continue
            # Oman flag: white / red / green horizontal, red vertical stripe
            if gx >= 44:
                rgb = (204, 42, 48)
            elif gy < 21:
                rgb = (255, 255, 255)
            elif gy < 43:
                rgb = (204, 42, 48)
            else:
                rgb = (0, 122, 61)
            row += bytes((rgb[0], rgb[1], rgb[2], 255))
        rows.append(bytes(row))

    raw = b"".join(b"\x00" + r for r in rows)
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    return png


for s in (192, 512):
    (HERE / f"icon-{s}.png").write_bytes(make(s))
print("icons written")
