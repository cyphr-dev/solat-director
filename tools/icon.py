"""Draws the app icon in every size, and the picture shown when a link to the app is shared.

    npm install && pip install pillow && python3 tools/icon.py

Needs Chrome or Chromium (set CHROME if it isn't found). Writes public/icon*, public/favicon.ico and public/share.jpg.
The sign is the khatam: two squares woven over and under each other into an eight-pointed star.
"""
import math, os, pathlib, shutil, subprocess, sys, tempfile
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUBLIC, FONTS = ROOT / 'public', ROOT / 'node_modules/@fontsource-variable'
GOLD, NIGHT, LINE = '#fbbf24', '#0f172a', '#33425f'
ADDRESS = 'solatdirector.cyphr.my'
CHROME = os.environ.get('CHROME') or next(filter(None, map(shutil.which, ['google-chrome', 'chromium', 'chromium-browser', 'chrome'])), None) or '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'


def at(cx, cy, r, deg): return cx + r * math.cos(math.radians(deg)), cy + r * math.sin(math.radians(deg))
def path(pts, close=True): return 'M' + 'L'.join(f'{x:.2f} {y:.2f}' for x, y in pts) + ('Z' if close else '')
def line(d, color, width): return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width:.2f}"/>'


def star(cx, cy, r):
    """The outline of two overlapping squares whose corners are r from the middle."""
    return path([at(cx, cy, r if i % 2 == 0 else r * .7654, i * 22.5) for i in range(16)])


def khatam(cx, cy, r, band, gap, color=GOLD):
    """Two woven squares around a small star. `gap` is the dark space beside a band that passes underneath."""
    a, b = ([at(cx, cy, r, o + 90 * i) for i in range(4)] for o in (0, 45))
    out = line(path(a), color, band) + line(path(b), NIGHT, band + 2 * gap) + line(path(b), color, band)
    # Each side of the first square passes under at one crossing and over at the other. This puts it on top at the second.
    for i in range(4):
        (x0, y0), (x1, y1) = a[i], a[(i + 1) % 4]
        x, y, along = x0 + (x1 - x0) * .29289, y0 + (y1 - y0) * .29289, math.degrees(math.atan2(y1 - y0, x1 - x0))
        def patch(across_a, across_b, fill):
            # Where two strips at 45 degrees to each other overlap, given half the width of each.
            p, q = across_b * math.sqrt(2), across_a * math.sqrt(2)
            corners = [at(*at(x, y, p * m, along), q * n, along - 45) for m, n in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
            return f'<path d="{path(corners)}" fill="{fill}"/>'
        out += patch(band / 2 + gap, band / 2 + band * .02, NIGHT) + patch(band / 2, band / 2 + gap + band * .04, color)
    return out + f'<path d="{star(cx, cy, r * .36)}" fill="{color}"/>'


def pattern(cx, cy, r, band, gap, w, h):
    """The same star repeated until the space is full, with each one touching the next. The star at cx, cy is the gold one."""
    step, out = 2 * r + band * math.sqrt(2) + gap, ''
    nx, ny = int(w / step) + 2, int(h / step) + 2
    for i in range(-nx, nx + 1):
        for j in range(-ny, ny + 1):
            x, y = cx + step * i, cy + step * j
            if (i or j) and -step / 2 < x < w + step / 2 and -step / 2 < y < h + step / 2: out += khatam(x, y, r, band, gap, LINE)
    return out


def icon(r=50, band=8, gap=2.6, corner=0, repeat=True):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="{corner}" fill="{NIGHT}"/>'
            + (f'<clipPath id="c"><rect width="128" height="128" rx="{corner}"/></clipPath><g clip-path="url(#c)">{pattern(64, 64, r, band, gap, 128, 128)}</g>' if repeat else '')
            + khatam(64, 64, r, band, gap) + '</svg>\n')


def share():
    star_at = 880, 315, 134, 21, 6
    font = lambda name, file, weight: f"@font-face{{font-family:{name};src:url('{(FONTS / file).as_uri()}');font-weight:{weight}}}"
    return f"""<!doctype html><meta charset="utf-8"><style>
{font('Playfair', 'playfair-display/files/playfair-display-latin-wght-normal.woff2', '400 900')}{font('Geist', 'geist/files/geist-latin-wght-normal.woff2', '100 900')}
*{{margin:0}} body{{width:1200px;height:630px;overflow:hidden;position:relative;background:{NIGHT};color:#fff}} svg{{position:absolute;inset:0}}
.fade{{position:absolute;inset:0;background:linear-gradient(90deg,{NIGHT} 45%,transparent 70%)}}
div.t{{position:absolute;left:80px;top:0;height:630px;width:540px;display:flex;flex-direction:column;justify-content:center}}
h1{{font:700 92px/1.02 Playfair;letter-spacing:-.01em}} p{{font:400 31px/1.42 Geist;color:#cbd5e1;margin-top:30px;width:500px}} b{{font:500 25px Geist;color:{GOLD};margin-top:38px}}
</style><svg viewBox="0 0 1200 630">{pattern(*star_at, 1200, 630)}</svg><div class="fade"></div><svg viewBox="0 0 1200 630">{khatam(*star_at)}</svg>
<div class="t"><h1>Solat Director</h1><p>Plan the surahs for each rakaat, then follow your solat in large, clear pages.</p><b>{ADDRESS}</b></div>"""


def shoot(page, w, h, out, tmp):
    src = tmp / 'page.html'
    src.write_text(page, encoding='utf-8')
    out.unlink(missing_ok=True)
    subprocess.run([CHROME, '--headless=new', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files', '--default-background-color=00000000', '--virtual-time-budget=3000', f'--window-size={w},{h}', f'--screenshot={out}', src.as_uri()], check=True, stderr=subprocess.DEVNULL)
    return Image.open(out)


def main():
    small, rounded = icon(54, 10.5, 3.4, 28, False), icon(corner=28)
    (PUBLIC / 'icon.svg').write_text(small)
    with tempfile.TemporaryDirectory() as d:
        tmp = pathlib.Path(d)
        # Drawn at 1024 and made smaller, which keeps fine edges clean.
        draw = lambda svg: shoot(f'<style>*{{margin:0}}svg{{display:block;width:1024px}}</style>{svg}', 1024, 1024, tmp / 'icon.png', tmp).convert('RGBA')
        save = lambda img, size, name: img.resize((size, size), Image.LANCZOS).save(PUBLIC / name, optimize=True)
        img = draw(rounded); save(img, 192, 'icon-192.png'); save(img, 512, 'icon-512.png')
        # Phones cut these to their own shape, so they fill the square. The maskable one keeps the star inside the safe circle.
        save(draw(icon()).convert('RGB'), 180, 'apple-touch-icon.png')
        save(draw(icon(r=42, band=6.8, gap=2.2)).convert('RGB'), 512, 'icon-maskable-512.png')
        draw(small).save(PUBLIC / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
        shoot(share(), 1200, 630, tmp / 'share.png', tmp).convert('RGB').save(PUBLIC / 'share.jpg', quality=90, optimize=True, subsampling=0)


if __name__ == '__main__': sys.exit(main())
