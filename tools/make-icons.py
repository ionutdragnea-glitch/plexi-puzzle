"""Draws the app icons: the heart of level 1, cut into its four plates, on the cobalt ground.
Usage: python tools/make-icons.py   (needs Pillow)"""
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
N = 1024
GROUND, COLORS = (35, 64, 216), [(255, 90, 31), (0, 196, 232), (255, 208, 0), (255, 60, 140)]


def verts(x, y):
    i, j, u, v = x // 6, y // 6, x % 6, y % 6
    c = (i + .5, j + .5)
    if v == 1: return [(i, j), (i + 1, j), c]
    if v == 5: return [(i + 1, j + 1), (i, j + 1), c]
    if u == 1: return [(i, j + 1), (i, j), c]
    return [(i + 1, j), (i + 1, j + 1), c]


def icon(part):
    s = next(s for s in json.loads((ROOT / 'levels.json').read_text('utf8')) if s['id'] == 'inima')
    cells = list(zip(s['cells'][::2], s['cells'][1::2]))
    pts = [p for c in cells for p in verts(*c)]
    w, h = max(p[0] for p in pts), max(p[1] for p in pts)
    u = N * part / max(w, h)
    ox, oy = (N - w * u) / 2, (N - h * u) / 2 + N * .015
    img = Image.new('RGB', (N, N), GROUND)
    for k, col in enumerate(COLORS):
        m = Image.new('L', (N, N), 0)
        d = ImageDraw.Draw(m)
        for c, ch in zip(cells, s['levels'][0]):
            if ord(ch) - 97 == k:
                d.polygon([(ox + x * u, oy + y * u) for x, y in verts(*c)], fill=255, outline=255)
        m = m.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(9)).point(lambda v: max(0, min(255, (v - 118) * 12)))
        img.paste(tuple(int(v * .62) for v in GROUND), (0, 12), m)
        img.paste(col, (0, 0), m)
        light = ImageChops.subtract(m, ImageChops.offset(m, 7, 9)).point(lambda v: v * 0.55)
        img.paste((255, 255, 255), (0, 0), light)
    return img


for name, size, part in [('icon-180', 180, .68), ('icon-192', 192, .68), ('icon-512', 512, .68), ('icon-512-maskable', 512, .54)]:
    icon(part).resize((size, size), Image.LANCZOS).save(ROOT / f'{name}.png', optimize=True)
    print(name)
