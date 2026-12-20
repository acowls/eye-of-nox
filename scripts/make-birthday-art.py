#!/usr/bin/env python3
"""Create the separate birthday tracking image, A4 sheet and AR disc.

Requires Pillow. If the tracking image changes, recompile its .mind file and
print a new sheet; the original Eye of Nox target is deliberately untouched.
"""

from math import cos, pi, sin
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'birthday/assets'
PRINT = ROOT / 'birthday/print'
R = Random(81986)
INK = '#292039'
PLUM = '#60476c'
TEAL = '#457978'
GOLD = '#aa8660'
FADE = '#a68a8c'
PARCHMENT = '#e8d6c3'


def font(size, serif=True):
    names = (['/System/Library/Fonts/Supplemental/Baskerville.ttc', 'DejaVuSerif.ttf']
             if serif else ['/System/Library/Fonts/Supplemental/Arial.ttf', 'DejaVuSans.ttf'])
    for name in names:
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def curve(p0, p1, p2, p3, n=50):
    points = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        points.append(tuple(round(u**3*p0[k] + 3*u*u*t*p1[k] + 3*u*t*t*p2[k] + t**3*p3[k]) for k in (0, 1)))
    return points


def star(d, x, y, r, color=INK, width=2):
    d.line((x-r, y, x+r, y), fill=color, width=width)
    d.line((x, y-r, x, y+r), fill=color, width=width)
    if r > 7:
        q = round(r * .36)
        d.line((x-q, y-q, x+q, y+q), fill=color, width=width)
        d.line((x-q, y+q, x+q, y-q), fill=color, width=width)


def diamond(d, x, y, w, h, fill=PLUM):
    d.polygon([(x, y-h), (x+w, y), (x, y+h), (x-w, y)], fill=fill, outline=INK, width=3)
    d.line((x, y-h, x, y+h), fill='#d6beb0', width=2)
    d.line((x-w, y, x+w, y), fill='#d6beb0', width=2)


def make_target():
    size = 1200
    grain = Image.new('RGB', (size, size), PARCHMENT)
    noise = Image.new('L', (200, 200))
    noise.putdata([R.randrange(145, 235) for _ in range(200 * 200)])
    noise = noise.resize((size, size), Image.Resampling.BILINEAR).filter(ImageFilter.GaussianBlur(4))
    warm = Image.merge('RGB', (noise.point(lambda p: min(255, p+18)), noise.point(lambda p: min(255, p+3)), noise.point(lambda p: max(0, p-6))))
    image = Image.blend(grain, warm, .22)
    d = ImageDraw.Draw(image)

    d.rectangle((22, 22, 1177, 1177), outline=INK, width=4)
    d.rectangle((35, 35, 1164, 1164), outline=GOLD, width=2)
    d.arc((196, 156, 997, 997), 20, 302, fill=PLUM, width=3)
    d.arc((249, 206, 946, 950), 108, 338, fill=TEAL, width=3)
    d.arc((150, 123, 1050, 1054), 155, 287, fill=GOLD, width=2)

    # Distinct, irregular constellations distributed across the whole image.
    for x0, y0, x1, y1 in [(50, 50, 390, 400), (415, 50, 800, 330), (815, 50, 1145, 390), (50, 410, 285, 790), (915, 400, 1145, 785), (50, 810, 390, 1145), (410, 900, 810, 1145), (815, 810, 1145, 1145)]:
        points = [(R.randrange(x0, x1), R.randrange(y0, y1)) for _ in range(22)]
        for a, b in zip(points[::3], points[1::3]):
            d.line((a, b), fill=FADE, width=2)
        for x, y in points:
            star(d, x, y, R.randrange(3, 10), R.choice([INK, PLUM, TEAL, GOLD]))
    for _ in range(680):
        x, y = R.randrange(48, 1152), R.randrange(48, 1152)
        if 400 < x < 820 and 355 < y < 780:
            continue
        radius = R.choice([1, 1, 2, 3])
        d.ellipse((x-radius, y-radius, x+radius, y+radius), fill=R.choice([PLUM, TEAL, GOLD, FADE]))
        if R.random() < .19:
            d.line((x+5, y, x+R.randrange(12, 25), y-R.randrange(4, 12)), fill=FADE, width=1)

    # An off-centre, faceted star set into a broken magic diagram.
    d.ellipse((361, 345, 823, 808), fill='#dac2bb', outline=INK, width=5)
    d.ellipse((382, 366, 802, 787), outline=GOLD, width=3)
    cx, cy = 592, 575
    vertices = []
    for i in range(16):
        a = -pi/2 + i*pi/8
        radius = 164 if i % 2 == 0 else 52
        vertices.append((cx + radius*cos(a), cy + radius*sin(a)))
    d.polygon(vertices, fill='#805e86', outline=INK, width=6)
    d.polygon([(cx, 424), (cx+44, 542), (cx, 572), (cx-44, 542)], fill='#c2a3bc', outline=PLUM, width=3)
    d.polygon([(cx, 572), (cx+44, 542), (cx+155, 575), (cx+45, 607)], fill='#a582a5', outline=PLUM, width=3)
    d.polygon([(cx, 572), (cx+45, 607), (cx, 729), (cx-44, 606)], fill='#6e5079', outline=PLUM, width=3)
    d.polygon([(cx, 572), (cx-44, 606), (cx-154, 575), (cx-44, 542)], fill='#b594af', outline=PLUM, width=3)
    d.ellipse((566, 548, 618, 600), fill='#e9d0bf', outline=INK, width=4)
    star(d, 592, 574, 15, PLUM, 3)
    for i in range(24):
        a = 2*pi*i/24
        r1, r2 = 220, R.choice([229, 235, 241])
        d.line((cx+r1*cos(a), cy+r1*sin(a), cx+r2*cos(a), cy+r2*sin(a)), fill=PLUM, width=3)

    # Upper left: an asymmetrical moth and tiny alchemical circles.
    d.polygon([(203, 177), (102, 106), (80, 155), (128, 225), (205, 243)], fill='#b192a5', outline=INK, width=4)
    d.polygon([(222, 178), (296, 91), (327, 135), (297, 215), (225, 245)], fill='#d3b5a7', outline=INK, width=4)
    d.polygon([(208, 226), (132, 230), (115, 279), (178, 305), (217, 252)], fill='#c8a1a3', outline=INK, width=4)
    d.polygon([(224, 226), (293, 220), (311, 268), (266, 292), (219, 252)], fill='#a17d99', outline=INK, width=4)
    d.ellipse((199, 165, 233, 265), fill=INK)
    for a, b in [((199, 199), (109, 130)), ((197, 220), (127, 214)), ((235, 199), (297, 120)), ((235, 219), (290, 211)), ((209, 246), (147, 273)), ((230, 244), (279, 261))]:
        d.line((a, b), fill=PLUM, width=3)
    d.line(curve((208, 171), (188, 150), (186, 136), (174, 131)), fill=INK, width=3)
    d.line(curve((225, 171), (240, 151), (247, 138), (261, 133)), fill=INK, width=3)
    for x, y, r in [(128, 158, 11), (279, 145, 13), (154, 263, 9), (276, 253, 9)]:
        d.ellipse((x-r, y-r, x+r, y+r), outline=INK, width=3)
        d.ellipse((x-3, y-3, x+3, y+3), fill=TEAL)

    # Upper right: a potion bottle, crescents and scattered little crystals.
    d.polygon([(929, 169), (1000, 169), (1000, 209), (1043, 248), (1038, 309), (891, 309), (886, 248), (929, 209)], fill='#ad9aac', outline=INK, width=5)
    d.rectangle((925, 149, 1004, 171), fill=PLUM, outline=INK, width=4)
    d.arc((902, 216, 1027, 300), 20, 165, fill='#ead4c2', width=3)
    d.polygon([(905, 270), (920, 256), (947, 270), (975, 251), (1019, 267), (1019, 294), (906, 294)], fill=TEAL)
    star(d, 968, 238, 15, '#f4d9c4', 3)
    for x, y, w, h in [(1086, 118, 15, 30), (866, 169, 12, 24), (1090, 321, 17, 34)]:
        diamond(d, x, y, w, h, '#a17e9a')

    # Lower left: a feather and leafy vine.
    d.polygon([(98, 1066), (156, 953), (267, 854), (339, 819), (311, 910), (217, 1030)], fill='#b0a0ab', outline=INK, width=4)
    d.line(curve((97, 1093), (156, 1000), (248, 904), (339, 819)), fill=INK, width=5)
    for i in range(9):
        x, y = 142 + i*19, 1010 - i*18
        d.line((x, y, x-11, y-33), fill=PLUM, width=2)
        d.line((x, y, x+32, y-5), fill=PLUM, width=2)
    d.line(curve((52, 871), (83, 900), (122, 943), (145, 1031)), fill=TEAL, width=5)
    for x, y in [(79, 901), (100, 925), (118, 952), (134, 983)]:
        d.ellipse((x-18, y-10, x+7, y+6), outline=INK, width=3)

    # Lower right: a different key with an angular star-shaped bow.
    d.polygon([(965, 897), (980, 918), (1006, 909), (1004, 937), (1030, 949), (1006, 963), (1007, 992), (981, 983), (965, 1005), (949, 983), (923, 991), (926, 963), (902, 949), (925, 936), (924, 910), (951, 918)], fill='#c3a5a0', outline=INK, width=5)
    d.ellipse((945, 929, 985, 969), outline=PLUM, width=4)
    d.line((1009, 984, 1092, 1067), fill=INK, width=12)
    d.line((1011, 985, 1094, 1068), fill=GOLD, width=3)
    d.line((1059, 1035, 1038, 1056, 1051, 1070), fill=INK, width=7)
    d.line((1080, 1057, 1060, 1077), fill=INK, width=7)

    # Angular marks echo handwriting without being fake text or repeated tiles.
    for x, y, s in [(391, 153, 18), (473, 118, 15), (553, 167, 19), (666, 117, 14), (742, 158, 19), (820, 123, 15), (397, 1052, 17), (475, 1091, 14), (565, 1043, 18), (666, 1098, 16), (745, 1035, 18), (831, 1098, 14), (130, 432, 14), (160, 701, 18), (1069, 453, 17), (1090, 718, 14)]:
        d.line([(x, y-s), (x+s*.4, y-s*.4), (x-s*.2, y), (x+s*.4, y+s*.5), (x, y+s)], fill=INK, width=3)
        d.ellipse((x-2, y-2, x+2, y+2), fill=GOLD)

    ASSETS.mkdir(parents=True, exist_ok=True)
    image.save(ASSETS / 'nox-rune.png', optimize=True)
    return image


def make_print(image):
    # A4 at 300 dpi; 1772 / 300 inches = 150.03 mm.
    page = Image.new('RGB', (2480, 3508), 'white')
    d = ImageDraw.Draw(page)
    d.text((1240, 260), 'The Rune of Nox', font=font(96), fill=INK, anchor='mm')
    d.text((1240, 350), 'A LITTLE MAGIC FOR ISLA', font=font(29, False), fill=PLUM, anchor='mm')
    page.paste(image.resize((1772, 1772), Image.Resampling.LANCZOS), ((2480-1772)//2, 525))
    d.text((1240, 2425), 'Keep the whole illustration in view.', font=font(29, False), fill=PLUM, anchor='mm')
    d.text((1240, 3160), 'Print on A4 at 100% scale  |  Image: 150 mm square', font=font(29, False), fill='#777078', anchor='mm')
    PRINT.mkdir(parents=True, exist_ok=True)
    page.save(PRINT / 'nox-rune-a4.pdf', 'PDF', resolution=300.0, quality=95)


def make_disc():
    # Transparent texture viewed from above; the actual A-Frame cylinder adds
    # three-dimensional depth. Latin letters are readable, arranged like runes.
    size = 1024
    image = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(image)
    d.ellipse((23, 23, 1001, 1001), fill='#211a32', outline='#d6b8e3', width=10)
    d.ellipse((55, 55, 969, 969), fill='#322340', outline='#9372a6', width=5)
    d.ellipse((104, 104, 920, 920), fill='#39294a', outline='#d3a6c3', width=3)
    d.ellipse((187, 187, 837, 837), outline='#8a678e', width=3)
    d.ellipse((258, 258, 766, 766), fill='#30243e', outline='#ba88ba', width=4)
    d.polygon([(512, 290), (558, 445), (708, 512), (558, 565), (512, 734), (466, 565), (316, 512), (466, 445)], outline='#b994c8', width=5)
    d.ellipse((482, 482, 542, 542), fill='#b684c6', outline='#ecd0ed', width=3)
    for i in range(14):
        angle = pi + i*pi/13
        star(d, 512 + 360*cos(angle), 512 + 360*sin(angle), 10 if i % 3 else 15, '#bd9abf', 3)

    text = 'HAPPY BIRTHDAY ISLA'
    f = font(58)
    start, end = 147, 33
    for i, letter in enumerate(text):
        angle = start + (end-start)*i/(len(text)-1)
        radians = angle*pi/180
        x, y = 512 + 395*cos(radians), 512 + 395*sin(radians)
        tile = Image.new('RGBA', (105, 105), (0, 0, 0, 0))
        td = ImageDraw.Draw(tile)
        td.text((52, 52), letter, font=f, fill='#f7e9d9', anchor='mm')
        tile = tile.rotate(90-angle, resample=Image.Resampling.BICUBIC, expand=True)
        image.alpha_composite(tile, (round(x-tile.width/2), round(y-tile.height/2)))
    image.save(ASSETS / 'birthday-disc.png', optimize=True)


if __name__ == '__main__':
    target = make_target()
    make_print(target)
    make_disc()
    print('Created the birthday rune, A4 sheet and disc texture.')
