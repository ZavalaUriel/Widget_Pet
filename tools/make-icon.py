#!/usr/bin/env python3
"""Genera assets/icon.png sin dependencias externas.

La máquina de desarrollo no tiene rasterizador de SVG, así que el icono se
dibuja con círculos y se serializa a PNG a mano.
"""
import struct
import zlib

SIZE = 512
BG = (217, 119, 87, 255)      # naranja Claude
CREAM = (242, 231, 222, 255)
DARK = (61, 61, 58, 255)
EAR = (196, 103, 74, 255)
TRANSPARENT = (0, 0, 0, 0)


def blend(dst, src):
    a = src[3] / 255
    if a == 0:
        return dst
    return tuple(round(src[i] * a + dst[i] * (1 - a)) for i in range(3)) + (255,)


def circle(px, cx, cy, r, color):
    for y in range(max(0, int(cy - r) - 1), min(SIZE, int(cy + r) + 2)):
        for x in range(max(0, int(cx - r) - 1), min(SIZE, int(cx + r) + 2)):
            d = ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2) ** 0.5
            if d <= r - 0.5:
                px[y][x] = blend(px[y][x], color)
            elif d <= r + 0.5:  # antialias del borde
                edge = color[:3] + (round(color[3] * (r + 0.5 - d)),)
                px[y][x] = blend(px[y][x], edge)


def main():
    px = [[TRANSPARENT for _ in range(SIZE)] for _ in range(SIZE)]
    circle(px, 160, 150, 52, EAR)
    circle(px, 352, 150, 52, EAR)
    circle(px, 256, 260, 190, BG)
    circle(px, 256, 300, 118, CREAM)
    circle(px, 212, 230, 26, DARK)
    circle(px, 300, 230, 26, DARK)

    raw = b''.join(
        b'\x00' + b''.join(bytes(px[y][x]) for x in range(SIZE)) for y in range(SIZE)
    )

    def chunk(tag, data):
        body = tag + data
        return struct.pack('>I', len(data)) + body + struct.pack('>I', zlib.crc32(body))

    png = (
        b'\x89PNG\r\n\x1a\n'
        + chunk(b'IHDR', struct.pack('>IIBBBBB', SIZE, SIZE, 8, 6, 0, 0, 0))
        + chunk(b'IDAT', zlib.compress(raw, 9))
        + chunk(b'IEND', b'')
    )
    with open('assets/icon.png', 'wb') as handle:
        handle.write(png)
    print('assets/icon.png escrito')


if __name__ == '__main__':
    main()
