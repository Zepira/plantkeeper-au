"""
App icons and splash from the watercolour logo (docs/ILLUSTRATIONS.md, "The logo").

    python scripts/brand.py                   reads art/logo.webp
    python scripts/brand.py path/to/logo.png

Takes the tool's square original of the logo (watercolour on white paper, 1024 px or more) and writes:

    assets/icon.png                       1024 px, opaque, the drawing on white (iOS and the store listing)
    assets/android-icon-foreground.png    1024 px, transparent, inside Android's safe circle (white background colour in app.json)
    assets/android-icon-monochrome.png    1024 px, the ink and shading as alpha, for themed icons on Android 13+
    assets/splash-icon.png                1024 px, transparent, on the white splash background

Uses the cut-out from scripts/sticker.py. Needs Python 3 and Pillow. Runs on your machine only: commit the PNGs.
"""
import pathlib
import sys

from PIL import Image, ImageFilter

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from sticker import LIFT, SIZE, drawing_mask  # noqa: E402

OUT_PX = 1024
ICON_FILL = 0.80      # the drawing's longer side as a share of the iOS icon (corners are rounded off)
ANDROID_FILL = 0.60   # Android crops to a circle or squircle of 66 % of the side; keep inside it
SPLASH_FILL = 0.92    # the splash image is shown small (imageWidth in app.json), so fill it

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'assets'


def cut_out(src: pathlib.Path):
    """The drawing, lifted to white paper, cropped to its bounding box, with an alpha mask (no border)."""
    full = Image.open(src).convert('RGB').point(LIFT * 3)
    small = full.resize((SIZE, SIZE), Image.LANCZOS)
    mask = drawing_mask(small).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1))
    mask = mask.resize(full.size, Image.LANCZOS)
    box = mask.getbbox()
    art = full.convert('RGBA')
    art.putalpha(mask)
    return art.crop(box)


def placed(art, fill, background=None):
    """The drawing scaled so its longer side is `fill` of the canvas, centred."""
    k = fill * OUT_PX / max(art.size)
    a = art.resize((round(art.width * k), round(art.height * k)), Image.LANCZOS)
    canvas = Image.new('RGBA', (OUT_PX, OUT_PX), background or (255, 255, 255, 0))
    canvas.alpha_composite(a, ((OUT_PX - a.width) // 2, (OUT_PX - a.height) // 2))
    return canvas


def monochrome(art):
    """Ink and paint as alpha: dark strokes solid, pale washes faint, paper clear. Android tints it."""
    grey = art.convert('L')
    ink = grey.point(lambda v: min(255, round((255 - v) * 1.6)))
    ink = Image.composite(ink, Image.new('L', art.size, 0), art.getchannel('A'))
    out = Image.new('RGBA', art.size, (255, 255, 255, 0))
    out.putalpha(ink)
    return out


if __name__ == '__main__':
    src = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'art' / 'logo.webp'
    if not src.exists():
        sys.exit(f'No logo original at {src}')
    art = cut_out(src)
    files = {
        'icon.png': placed(art, ICON_FILL, (255, 255, 255, 255)).convert('RGB'),
        'android-icon-foreground.png': placed(art, ANDROID_FILL),
        'android-icon-monochrome.png': placed(monochrome(art), ANDROID_FILL),
        'splash-icon.png': placed(art, SPLASH_FILL),
    }
    for name, img in files.items():
        img.save(ASSETS / name, optimize=True)
        print(f'{name} ({(ASSETS / name).stat().st_size // 1024} KB)')
