#!/usr/bin/env python3
"""Draw the original image target and its A4 print sheet (requires Pillow).

Changing the target requires recompiling assets/nox-target.mind. Do not run
this on an existing installation without replacing the printed sheets too.
"""

from math import cos, pi, sin
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SIZE = 1200
R = Random(17017)
INK = '#302036'
PLUM = '#57405d'
FADE = '#9b7b79'
GOLD = '#ae865a'
PAPER = '#e8d8b7'


def bezier(p0, p1, p2, p3, n=50):
    points = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        points.append(tuple(round(u**3*p0[k] + 3*u*u*t*p1[k] + 3*u*t*t*p2[k] + t**3*p3[k]) for k in (0, 1)))
    return points


def star(draw, x, y, r, color=INK, width=2):
    draw.line((x-r, y, x+r, y), fill=color, width=width)
    draw.line((x, y-r, x, y+r), fill=color, width=width)
    if r > 8:
        d = round(r * .37)
        draw.line((x-d, y-d, x+d, y+d), fill=color, width=width)
        draw.line((x-d, y+d, x+d, y-d), fill=color, width=width)


def rune(draw, x, y, scale, rotation=0):
    # A unique little angular mark, rather than repeated type or a font.
    points = [(0, -1), (.36, -.45), (-.2, 0), (.38, .48), (0, 1)]
    a = rotation * pi / 180
    points = [(x + scale*(px*cos(a)-py*sin(a)), y + scale*(px*sin(a)+py*cos(a))) for px, py in points]
    draw.line(points, fill=INK, width=2, joint='curve')
    draw.ellipse((x-2, y-2, x+2, y+2), fill=GOLD)


def diamond(draw, x, y, w, h, fill=PLUM):
    draw.polygon([(x, y-h), (x+w, y), (x, y+h), (x-w, y)], fill=fill, outline=INK, width=3)
    draw.line((x, y-h, x, y+h), fill='#cdb298', width=2)
    draw.line((x-w, y, x+w, y), fill='#cdb298', width=2)


def make_target():
    # Irregular paper grain stays subtle enough to preserve the ink features.
    grain = Image.new('RGB', (SIZE, SIZE), PAPER)
    noise = Image.new('L', (SIZE // 6, SIZE // 6))
    noise.putdata([R.randrange(142, 235) for _ in range(noise.width * noise.height)])
    noise = noise.resize((SIZE, SIZE), Image.Resampling.BILINEAR).filter(ImageFilter.GaussianBlur(4))
    warm = Image.merge('RGB', (noise.point(lambda p: min(255, p+21)), noise.point(lambda p: min(255, p+6)), noise.point(lambda p: max(0, p-19))))
    image = Image.blend(grain, warm, .21)
    d = ImageDraw.Draw(image)

    # A broken, deliberately off-centre chart: useful structure without relying
    # on a perfectly symmetrical circular marker.
    d.rectangle((23, 23, 1176, 1176), outline=PLUM, width=4)
    d.rectangle((35, 35, 1164, 1164), outline=GOLD, width=2)
    d.arc((213, 166, 1002, 972), 15, 344, fill=FADE, width=3)
    d.arc((244, 198, 972, 942), 38, 318, fill=PLUM, width=2)
    d.arc((171, 125, 1046, 1017), 125, 263, fill=GOLD, width=3)

    # Fine, non-repeating constellations spread across the full target.
    for zone in [(54, 54, 385, 370), (825, 52, 1144, 370), (51, 815, 386, 1143), (818, 808, 1144, 1145), (60, 390, 245, 790), (969, 392, 1144, 790)]:
        x0, y0, x1, y1 = zone
        pts = [(R.randint(x0, x1), R.randint(y0, y1)) for _ in range(16)]
        for a, b in zip(pts[::2], pts[1::2]):
            d.line((a, b), fill=FADE, width=2)
        for x, y in pts:
            star(d, x, y, R.randrange(4, 11), R.choice([INK, PLUM, GOLD]), 2)

    # Scattered hand-inked dashes, short hatching and tiny points, distinct at
    # several scales so the compiler has features beyond the central motif.
    for _ in range(520):
        x, y = R.randrange(43, 1156), R.randrange(43, 1156)
        if 330 < x < 880 and 375 < y < 710:
            continue
        r = R.choice([1, 1, 2, 3])
        d.ellipse((x-r, y-r, x+r, y+r), fill=R.choice([FADE, GOLD, PLUM]))
        if R.random() < .18:
            d.line((x+5, y-2, x+R.randrange(12, 22), y-R.randrange(4, 12)), fill=FADE, width=1)

    # Central dragon eye. Both eyelids are different freehand curves.
    upper = bezier((305, 560), (395, 397), (691, 348), (913, 521))
    lower = bezier((913, 521), (795, 720), (449, 736), (305, 560))
    d.polygon(upper + lower, fill='#f0d5bc', outline=INK, width=8)
    d.line(bezier((318, 534), (432, 357), (729, 321), (932, 501)), fill=PLUM, width=5)
    d.line(bezier((325, 585), (482, 755), (746, 752), (903, 555)), fill=GOLD, width=5)
    d.ellipse((478, 420, 728, 670), fill='#88608c', outline=INK, width=7)
    d.ellipse((494, 436, 712, 654), outline='#c5a2a6', width=4)
    for i in range(66):
        angle = 2*pi*i/66
        inner = R.randrange(50, 69)
        outer = R.randrange(92, 105)
        x, y = 603, 545
        d.line((x+inner*cos(angle), y+inner*sin(angle), x+outer*cos(angle), y+outer*sin(angle)), fill=R.choice([INK, '#d1a6a9', '#b78f9d']), width=R.choice([2, 3]))
    d.polygon([(603, 449), (624, 524), (625, 563), (603, 641), (582, 563), (582, 524)], fill=INK)
    d.ellipse((543, 469, 572, 498), fill='#f4e7c9')
    star(d, 686, 496, 13, '#efd7b6', 3)

    # Distinct moth in the upper-left.
    d.polygon([(211, 190), (104, 117), (79, 166), (126, 232), (195, 251)], fill='#b693a4', outline=INK, width=4)
    d.polygon([(222, 190), (291, 105), (321, 147), (295, 219), (231, 250)], fill='#d4b19f', outline=INK, width=4)
    d.polygon([(205, 233), (129, 236), (113, 282), (173, 310), (214, 260)], fill='#c5a0a3', outline=INK, width=4)
    d.polygon([(230, 233), (291, 226), (310, 271), (265, 299), (220, 263)], fill='#ae899c', outline=INK, width=4)
    d.ellipse((199, 177, 235, 273), fill=INK)
    for a, b in [((199, 206), (104, 143)), ((196, 224), (125, 222)), ((238, 206), (297, 137)), ((238, 225), (294, 216)), ((204, 250), (143, 278)), ((233, 250), (280, 274))]:
        d.line((a, b), fill=PLUM, width=3)
    d.line(bezier((208, 184), (191, 158), (188, 150), (177, 145)), fill=INK, width=3)
    d.line(bezier((226, 184), (236, 160), (244, 149), (257, 141)), fill=INK, width=3)
    for x, y, r in [(126, 171, 12), (276, 158, 13), (151, 268, 9), (275, 261, 8)]:
        d.ellipse((x-r, y-r, x+r, y+r), outline=INK, width=3)
        d.ellipse((x-3, y-3, x+3, y+3), fill=INK)

    # Crescent and a small, uneven crystal cluster, upper-right.
    d.ellipse((917, 99, 1083, 265), fill=INK)
    d.ellipse((967, 76, 1101, 221), fill='#e5d3b2')
    d.arc((929, 111, 1070, 253), 75, 252, fill=GOLD, width=3)
    for x, y, w, h in [(1000, 309, 20, 47), (1047, 325, 16, 34), (954, 321, 13, 27)]:
        diamond(d, x, y, w, h, '#ac8a9b')

    # Branch with leaves, bottom-left.
    branch = bezier((90, 1090), (182, 1030), (214, 901), (340, 818))
    d.line(branch, fill=INK, width=7)
    for x, y, angle in [(140, 1054, 205), (178, 1002, 25), (198, 955, 200), (238, 910, 25), (277, 868, 202), (312, 837, 22)]:
        a = angle*pi/180
        end = (x+70*cos(a), y+70*sin(a))
        side = (-18*sin(a), 18*cos(a))
        d.polygon([(x, y), (x+side[0]+(end[0]-x)*.55, y+side[1]+(end[1]-y)*.55), end, (x-side[0]+(end[0]-x)*.55, y-side[1]+(end[1]-y)*.55)], fill='#b7a198', outline=INK, width=3)
        d.line(((x, y), end), fill=PLUM, width=2)
    d.arc((80, 814, 334, 1080), 190, 350, fill=GOLD, width=3)

    # An antique key and flame constellation, bottom-right.
    d.ellipse((907, 918, 1024, 1035), fill='#c9ad93', outline=INK, width=6)
    d.ellipse((930, 941, 1001, 1012), outline=PLUM, width=5)
    d.line((1003, 943, 1106, 840), fill=INK, width=12)
    d.line((1010, 942, 1111, 841), fill=GOLD, width=3)
    d.line((1063, 882, 1092, 911, 1107, 896), fill=INK, width=7)
    d.line((1084, 861, 1113, 890), fill=INK, width=7)
    d.line(bezier((1012, 1106), (973, 1060), (1060, 1050), (1052, 994)), fill=PLUM, width=4)
    d.line(bezier((1012, 1106), (1062, 1084), (1110, 1060), (1082, 1013)), fill=PLUM, width=4)
    for x, y in [(1012, 1106), (1036, 1069), (1052, 994), (1082, 1013), (1088, 1062)]:
        star(d, x, y, 9, INK, 2)

    # Uneven runes and diamonds around the illustration.
    for x, y, s, a in [(405, 166, 19, -16), (464, 126, 15, 11), (547, 169, 20, -10), (650, 111, 17, 15), (749, 168, 18, 8), (829, 125, 13, -18), (377, 1029, 17, 20), (465, 1091, 15, -4), (555, 1024, 20, 10), (667, 1093, 16, -15), (758, 1021, 20, 8), (825, 1104, 14, -12), (117, 426, 15, -16), (151, 682, 18, 11), (1090, 489, 18, -7), (1061, 722, 15, 19)]:
        rune(d, x, y, s, a)
    for x, y, w, h in [(371, 292, 12, 25), (796, 276, 16, 30), (366, 822, 10, 23), (776, 854, 14, 29), (1030, 612, 9, 20), (182, 604, 12, 25)]:
        diamond(d, x, y, w, h, '#b999a3')

    (ROOT / 'assets').mkdir(exist_ok=True)
    image.save(ROOT / 'assets/nox-rune.png', optimize=True)
    return image


def make_print(image):
    # A4 at 300 dpi. The image is 1772 px / 300 dpi = 150.03 mm square.
    page = Image.new('RGB', (2480, 3508), 'white')
    d = ImageDraw.Draw(page)
    def font(names, size):
        for name in names:
            try:
                return ImageFont.truetype(name, size)
            except OSError:
                pass
        return ImageFont.load_default()

    title = font(['/System/Library/Fonts/Supplemental/Baskerville.ttc', 'DejaVuSerif.ttf'], 96)
    small = font(['/System/Library/Fonts/Supplemental/Arial.ttf', 'DejaVuSans.ttf'], 29)
    d.text((1240, 260), 'The Eye of Nox', font=title, fill=INK, anchor='mm')
    d.text((1240, 350), 'A RUNE FOR THE CURIOUS', font=small, fill=PLUM, anchor='mm', stroke_width=0)
    target = image.resize((1772, 1772), Image.Resampling.LANCZOS)
    page.paste(target, ((2480-1772)//2, 525))
    d.text((1240, 2425), 'Keep the whole illustration in view.', font=small, fill=PLUM, anchor='mm')
    d.text((1240, 3160), 'Print on A4 at 100% scale  |  Image: 150 mm square', font=small, fill='#777078', anchor='mm')
    (ROOT / 'print').mkdir(exist_ok=True)
    page.save(ROOT / 'print/nox-rune-a4.pdf', 'PDF', resolution=300.0, quality=95)


if __name__ == '__main__':
    make_print(make_target())
    print('Created assets/nox-rune.png and print/nox-rune-a4.pdf')
