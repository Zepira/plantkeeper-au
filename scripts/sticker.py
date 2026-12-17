"""
Watercolour stickers for the plant illustrations (docs/ILLUSTRATIONS.md, ADR 0014).

    python scripts/sticker.py                 every image in art/raw/
    python scripts/sticker.py art/raw/tomato.webp

Takes the tool's square original (watercolour on white paper), named by the plant's id like the finished file
(tomato.png, tomato--seedling.webp ...), and writes assets/illustrations/{same name}.webp: 512 px, cut out like a
sticker. The drawing is cropped and scaled to fill the same share of every sticker (FILL), its highlights stay solid; a rounded white border of paper goes round it; everything outside
is transparent. Loose splatter dots too small to matter are dropped.

Needs Python 3 and Pillow (pip install pillow). Runs on your machine only: commit the .webp it writes.
"""
import pathlib
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

SIZE = 512        # px, the finished sticker (ART_PX in src/domain/illustrations.ts)
PAPER = 246       # paper is ~249-254 grey; anything this light or lighter is lifted to pure white
INK = 232         # a pixel darker than this (after lifting) is part of the drawing
BORDER = 9        # px of white border round the drawing
MIN_AREA = 400    # px; islands smaller than this (splatter dots) are dropped
QUALITY = 80      # WebP quality; lower it if a file is over the size limit
FILL = 0.88       # the drawing's longer side as a share of the sticker, so every plant sits at the same size

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / 'art' / 'raw', ROOT / 'assets' / 'illustrations'
LIFT = [min(255, round(v * 255 / PAPER)) for v in range(256)]


def drawing_mask(rgb):
    """White where the drawing is, with its holes (highlights) filled and stray dots dropped."""
    r, g, b = rgb.split()
    m = ImageChops.darker(ImageChops.darker(r, g), b).point(lambda v: 255 if v < INK else 0)
    m = m.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))  # close hairline gaps in the outline
    # Flood the outside from a padded corner; whatever it can't reach is inside the drawing.
    pad = Image.new('L', (SIZE + 2, SIZE + 2), 0)
    pad.paste(m, (1, 1))
    ImageDraw.floodfill(pad, (0, 0), 128)
    m = pad.crop((1, 1, SIZE + 1, SIZE + 1)).point(lambda v: 0 if v == 128 else 255)
    # Measure each island by flood-filling it; note the small ones and clear them.
    px, small = m.load(), []
    for y in range(SIZE):
        for x in range(SIZE):
            if px[x, y] == 255:
                before = m.histogram()[255]
                ImageDraw.floodfill(m, (x, y), 254)
                if before - m.histogram()[255] < MIN_AREA:
                    small.append((x, y))
    for x, y in small:
        ImageDraw.floodfill(m, (x, y), 0)
    return m.point(lambda v: 255 if v else 0)


def fitted(src: pathlib.Path):
    """The original, cropped square round its drawing and scaled so every plant fills the frame the same way."""
    full = Image.open(src).convert('RGB').point(LIFT * 3)
    box = drawing_mask(full.resize((SIZE, SIZE), Image.LANCZOS)).getbbox()
    if not box:
        return full.resize((SIZE, SIZE), Image.LANCZOS)
    k = full.width / SIZE
    x0, y0, x1, y1 = (v * k for v in box)
    side = max(x1 - x0, y1 - y0) / FILL                     # the drawing takes FILL of the side; the rest is margin
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    canvas = Image.new('RGB', (round(side), round(side)), (255, 255, 255))
    canvas.paste(full, (round(side / 2 - cx), round(side / 2 - cy)))   # white paper past the original's edges
    return canvas.resize((SIZE, SIZE), Image.LANCZOS)


def sticker(src: pathlib.Path) -> pathlib.Path:
    rgb = fitted(src)
    m = drawing_mask(rgb)
    m = m.filter(ImageFilter.GaussianBlur(BORDER)).point(lambda v: 255 if v > 18 else 0)            # grow a round border
    m = m.filter(ImageFilter.GaussianBlur(BORDER * 0.8)).point(lambda v: 255 if v > 110 else 0)     # smooth its wiggles
    m = m.filter(ImageFilter.GaussianBlur(1))                                                          # anti-aliased edge
    out = rgb.convert('RGBA')
    out.putalpha(m)
    OUT.mkdir(parents=True, exist_ok=True)
    dest = OUT / f'{src.stem}.webp'
    out.save(dest, 'WEBP', quality=QUALITY, method=6)
    return dest


if __name__ == '__main__':
    files = [pathlib.Path(a) for a in sys.argv[1:]] or sorted(p for p in RAW.glob('*') if p.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp'))
    if not files:
        sys.exit(f'No images given and none in {RAW}')
    for f in files:
        d = sticker(f)
        print(f'{f.name} -> {d.relative_to(ROOT)} ({d.stat().st_size // 1024} KB)')
