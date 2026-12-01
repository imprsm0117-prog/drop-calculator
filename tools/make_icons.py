"""Generate the calculator's solid RGB PNG icons."""

from pathlib import Path
import struct
import zlib


BACKGROUND = bytes.fromhex("086763")
WHITE = b"\xff\xff\xff"
ICON_DIR = Path(__file__).resolve().parents[1] / "icons"


def chunk(kind, data):
    return (
        struct.pack(">I", len(data))
        + kind
        + data
        + struct.pack(">I", zlib.crc32(kind + data))
    )


def make_icon(filename, size, arrow_scale):
    rows = bytearray()
    for row in range(size):
        y = ((row + 0.5) / size - 0.5) / arrow_scale
        rows.append(0)  # PNG filter type None
        for column in range(size):
            x = abs((column + 0.5) / size - 0.5) / arrow_scale
            stem = -0.27 <= y <= 0 and x <= 0.075
            head = 0 <= y <= 0.27 and x <= 0.27 - y
            rows.extend(WHITE if stem or head else BACKGROUND)

    header = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    png = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(rows))
        + chunk(b"IEND", b"")
    )
    (ICON_DIR / filename).write_bytes(png)


if __name__ == "__main__":
    ICON_DIR.mkdir(exist_ok=True)
    make_icon("icon-192.png", 192, 1)
    make_icon("icon-512.png", 512, 1)
    make_icon("apple-touch-icon.png", 180, 1)
    make_icon("icon-maskable-512.png", 512, 0.85)
