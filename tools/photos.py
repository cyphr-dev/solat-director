"""Makes the sizes of the home page's masjid photos: python3 tools/photos.py <folder of originals>

The browser picks the one that fits the display (src/lib/photos.ts). The originals, from Wikimedia Commons, aren't kept here.
wide: for displays on their side. tall: a 2:3 crop around `mid`, for phones and upright displays.
AVIF in every size, and one WebP of each for browsers without AVIF. Needs Pillow 11.3 or later.
"""
import sys
from pathlib import Path
from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = None
# name: (words in the original's file name, crop as parts of its width and height, middle of the tall crop)
PHOTOS = {
    'nabawi': ('Nabawi', (.006, .009, .994, .991), .714),  # a thin pale line runs along its edges
    'rock': ('Dome_of_the_Rock', (0, 0, 1, 1), .5),
    'putra': ('MasjidPutra', (0, 0, 1, 1), .538),
    'faisal': ('FAISAL', (0, 0, 1, 1), .506),
    'haram': ('al-Haram', (0, .405, 1, 1), .5),  # below the cranes
    'kinabalu': ('CityMosque', (0, 0, 1, 1), .65),
}
WIDE, TALL = (960, 1600, 2400), (480, 800, 1120)
out = Path(__file__).parent.parent / 'src/photos'


def sizes(im, kind, widths, spare):
    for w in widths:
        small = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        small.save(out / f'{kind}-{w}.avif', quality=50, speed=5)
        if w == spare:
            small.save(out / f'{kind}-{w}.webp', quality=66, method=6)


for name, (words, (l, t, r, b), mid) in PHOTOS.items():
    found = [f for f in Path(sys.argv[1]).iterdir() if words.lower() in f.name.lower()]
    if not found:
        print('no original for', name)
        continue
    im = ImageOps.exif_transpose(Image.open(found[0])).convert('RGB')
    W, H = im.size
    im = im.crop((round(l * W), round(t * H), round(r * W), round(b * H)))
    W, H = im.size
    sizes(im, f'{name}-wide', WIDE, 1600)
    half = H / 3
    x = min(max(mid * W, half), W - half)
    sizes(im.crop((round(x - half), 0, round(x + half), H)), f'{name}-tall', TALL, 800)
    print(name, f'ratio {W / H:.2f}')
