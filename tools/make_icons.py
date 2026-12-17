#!/usr/bin/env python3
"""HARU TRIP PWA 아이콘 생성 (Pillow)."""
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "icons")
os.makedirs(OUT, exist_ok=True)

NAVY = (16, 26, 43, 255)
NAVY_2 = (23, 37, 60, 255)
BRASS = (195, 154, 88, 255)
CREAM = (247, 242, 232, 255)


def make_icon(size, maskable=False):
    S = 1024
    # 1) background with rounded corners (full bleed when maskable)
    mask = Image.new("L", (S, S), 0)
    md = ImageDraw.Draw(mask)
    if maskable:
        md.rectangle([0, 0, S, S], fill=255)
    else:
        md.rounded_rectangle([0, 0, S, S], radius=220, fill=255)

    bg = Image.new("RGBA", (S, S), NAVY)
    bg.putalpha(mask)

    img = bg
    d = ImageDraw.Draw(img)

    scale = 0.70 if maskable else 1.0
    c = S / 2

    def P(x, y):
        return (c + (x - 500) * scale, c + (y - 500) * scale)

    r = 320 * scale
    d.ellipse([c - r, c - r, c + r, c + r], outline=BRASS, width=int(24 * scale))
    r2 = 246 * scale
    d.ellipse([c - r2, c - r2, c + r2, c + r2], fill=NAVY_2)

    # paper plane pointing upper-right
    plane = [P(295, 545), P(730, 280), P(588, 725), P(505, 545)]
    d.polygon(plane, fill=CREAM)
    wing = [P(505, 545), P(588, 725), P(642, 520)]
    d.polygon(wing, fill=BRASS)
    d.line([P(505, 545), P(730, 280)], fill=NAVY_2, width=int(16 * scale))

    for x, y in [(300, 745), (370, 775), (440, 765)]:
        px, py = P(x, y)
        rr = 12 * scale
        d.ellipse([px - rr, py - rr, px + rr, py + rr], fill=BRASS)

    # keep rounded mask edges clean
    img.putalpha(mask)
    img = img.resize((size, size), Image.LANCZOS)
    return img


def main():
    sizes = {
        "icon-192.png": (192, False),
        "icon-512.png": (512, False),
        "icon-maskable-512.png": (512, True),
        "apple-touch-icon.png": (180, False),
    }
    for name, (s, mask) in sizes.items():
        img = make_icon(s, maskable=mask)
        img.save(os.path.join(OUT, name))
        print("saved", name, img.size)


if __name__ == "__main__":
    main()
