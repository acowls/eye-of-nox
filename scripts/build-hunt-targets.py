#!/usr/bin/env python3
"""Draw five distinct white-background tracking images for the hunt.

The chest uses the existing birthday rune unchanged. Recompile all six images
in the documented order whenever any target changes.
"""

from math import cos, pi, sin
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
DESTINATION = ROOT / 'hunt/assets/targets'
SIZE = 1200
INK = '#302036'
PLUM = '#674d70'
FADE = '#92747f'
GOLD = '#a88157'
TEAL = '#4a7d7b'
LILAC = '#c5a4c2'

TARGETS = [
    ('noticeboard', 74113, 0),
    ('cello', 28137, 1),
    ('laundry', 68123, 2),
    ('boardgames', 93617, 3),
    ('pottery', 47231, 4)
]


def star(draw, x, y, radius, color=INK, width=2):
    draw.line((x-radius, y, x+radius, y), fill=color, width=width)
    draw.line((x, y-radius, x, y+radius), fill=color, width=width)
    if radius > 7:
        q = round(radius * .35)
        draw.line((x-q, y-q, x+q, y+q), fill=color, width=width)
        draw.line((x-q, y+q, x+q, y-q), fill=color, width=width)


def diamond(draw, x, y, width, height, color=LILAC):
    points = [(x, y-height), (x+width, y), (x, y+height), (x-width, y)]
    draw.polygon(points, fill=color, outline=INK, width=3)
    draw.line((x, y-height, x, y+height), fill='#ead4e2', width=2)
    draw.line((x-width, y, x+width, y), fill='#ead4e2', width=2)


def glyph(draw, x, y, size, variant, angle):
    patterns = [
        [(0, -1), (.4, -.45), (-.25, 0), (.35, .45), (0, 1)],
        [(-.4, -1), (-.4, 1), (.35, .4), (-.4, 0), (.35, -.45)],
        [(0, -1), (.48, 0), (0, 1), (-.48, 0), (0, -1), (0, 1)],
        [(-.4, -1), (.35, -.5), (-.35, 0), (.4, .5), (-.4, 1)]
    ]
    radians = angle*pi/180
    points = [(x + size*(px*cos(radians)-py*sin(radians)), y + size*(px*sin(radians)+py*cos(radians))) for px, py in patterns[variant % len(patterns)]]
    draw.line(points, fill=INK, width=3, joint='curve')
    draw.ellipse((x-2, y-2, x+2, y+2), fill=GOLD)


def corner(draw, x, y, kind):
    """Draw a distinctive, non-repeating corner motif for image tracking."""
    if kind == 'moth':
        draw.polygon([(x-8, y-8), (x-65, y-57), (x-73, y-20), (x-35, y+8)], fill='#b995b6', outline=INK, width=3)
        draw.polygon([(x+8, y-8), (x+49, y-66), (x+72, y-32), (x+34, y+9)], fill='#d2b8be', outline=INK, width=3)
        draw.polygon([(x-9, y+8), (x-54, y+5), (x-53, y+40), (x-18, y+47)], fill='#d3b1bc', outline=INK, width=3)
        draw.polygon([(x+9, y+8), (x+47, y+2), (x+61, y+34), (x+20, y+45)], fill='#9a7da4', outline=INK, width=3)
        draw.ellipse((x-9, y-23, x+9, y+39), fill=INK)
        draw.line((x-5, y-20, x-20, y-42), fill=INK, width=3)
        draw.line((x+5, y-20, x+22, y-39), fill=INK, width=3)
    elif kind == 'key':
        draw.ellipse((x-67, y-55, x+3, y+15), fill='#d2b8b2', outline=INK, width=4)
        draw.ellipse((x-49, y-37, x-15, y-3), outline=PLUM, width=3)
        draw.line((x-6, y+8, x+63, y+77), fill=INK, width=8)
        draw.line((x+39, y+53, x+25, y+69, x+35, y+78), fill=GOLD, width=5)
    elif kind == 'leaf':
        draw.polygon([(x-65, y+60), (x-43, y-20), (x+9, y-62), (x+67, y-72), (x+55, y-18), (x+5, y+35)], fill='#b0b7aa', outline=INK, width=4)
        draw.line((x-68, y+70, x+60, y-65), fill=INK, width=4)
        for i in range(5):
            px, py = x-39+i*20, y+37-i*21
            draw.line((px, py, px-15, py-23), fill=PLUM, width=2)
            draw.line((px, py, px+25, py-4), fill=PLUM, width=2)
    elif kind == 'hourglass':
        draw.line((x-52, y-65, x+52, y-65), fill=INK, width=6)
        draw.line((x-52, y+65, x+52, y+65), fill=INK, width=6)
        draw.polygon([(x-40, y-58), (x+40, y-58), (x+26, y-24), (x, y), (x+26, y+24), (x+40, y+58), (x-40, y+58), (x-26, y+24), (x, y), (x-26, y-24)], fill='#d4bdcb', outline=INK, width=4)
        draw.polygon([(x-24, y+40), (x, y+12), (x+24, y+40)], fill=GOLD)
    elif kind == 'moon':
        draw.ellipse((x-65, y-65, x+65, y+65), fill=INK)
        draw.ellipse((x-25, y-76, x+73, y+30), fill='white')
        draw.arc((x-56, y-56, x+56, y+56), 75, 250, fill=GOLD, width=3)
        star(draw, x+46, y+38, 13, TEAL, 3)
    elif kind == 'bottle':
        draw.polygon([(x-24, y-60), (x+25, y-60), (x+25, y-28), (x+55, y), (x+50, y+62), (x-50, y+62), (x-55, y), (x-24, y-28)], fill='#baa8ba', outline=INK, width=4)
        draw.rectangle((x-28, y-74, x+29, y-60), fill=PLUM, outline=INK, width=3)
        draw.polygon([(x-45, y+29), (x-25, y+15), (x-5, y+27), (x+20, y+11), (x+45, y+25), (x+45, y+53), (x-45, y+53)], fill=TEAL)
        star(draw, x+4, y-5, 12, 'white', 2)
    elif kind == 'feather':
        draw.polygon([(x-65, y+65), (x-38, y-13), (x+20, y-57), (x+67, y-72), (x+47, y-13), (x+7, y+38)], fill='#b4a5b5', outline=INK, width=4)
        draw.line((x-65, y+68, x+62, y-65), fill=INK, width=4)
        for i in range(5):
            px, py = x-33+i*17, y+34-i*18
            draw.line((px, py, px-11, py-23), fill=PLUM, width=2)
            draw.line((px, py, px+23, py-4), fill=PLUM, width=2)
    elif kind == 'shield':
        draw.polygon([(x-59, y-57), (x+57, y-57), (x+51, y+16), (x, y+73), (x-51, y+16)], fill='#b4a1ba', outline=INK, width=5)
        draw.polygon([(x-44, y-43), (x+42, y-43), (x+37, y+10), (x, y+54), (x-37, y+10)], outline=GOLD, width=3)
        star(draw, x, y-5, 22, INK, 3)
    elif kind == 'book':
        draw.polygon([(x-68, y-52), (x-10, y-58), (x, y-48), (x+12, y-58), (x+68, y-52), (x+64, y+52), (x+12, y+48), (x, y+58), (x-12, y+48), (x-64, y+52)], fill='#d5c2ca', outline=INK, width=4)
        draw.line((x, y-48, x, y+58), fill=INK, width=3)
        for offset in (-25, -10, 5, 20):
            draw.line((x-50, y+offset, x-13, y+offset-4), fill=PLUM, width=2)
            draw.line((x+13, y+offset-4, x+50, y+offset), fill=PLUM, width=2)
    elif kind == 'comet':
        draw.line((x-76, y+56, x-4, y-2), fill=TEAL, width=7)
        draw.line((x-61, y+73, x+5, y+24), fill=GOLD, width=3)
        draw.ellipse((x-16, y-66, x+65, y+15), fill='#a17daa', outline=INK, width=4)
        draw.ellipse((x+4, y-46, x+45, y-5), outline='#eddae8', width=2)
        star(draw, x+25, y-25, 11, 'white', 2)
    elif kind == 'flame':
        draw.polygon([(x, y-74), (x+31, y-34), (x+20, y-10), (x+48, y-24), (x+64, y+19), (x+46, y+61), (x, y+76), (x-48, y+58), (x-63, y+19), (x-42, y-27), (x-19, y-4)], fill='#c79586', outline=INK, width=4)
        draw.polygon([(x, y-18), (x+22, y+19), (x+16, y+45), (x, y+53), (x-19, y+40), (x-21, y+16)], fill='#eed1b8', outline=PLUM, width=2)
    elif kind == 'dice':
        draw.polygon([(x-62, y-29), (x-15, y-70), (x+58, y-47), (x+70, y+19), (x+13, y+71), (x-53, y+43)], fill='#bba1bf', outline=INK, width=4)
        draw.line([(x-62, y-29), (x+3, y-21), (x+58, y-47), (x+13, y+71), (x+3, y-21), (x-53, y+43)], fill=PLUM, width=3)
        star(draw, x+7, y+7, 11, 'white', 2)
    elif kind == 'crown':
        draw.polygon([(x-67, y-34), (x-39, y+37), (x+41, y+37), (x+67, y-34), (x+30, y-4), (x+2, y-66), (x-29, y-4)], fill='#d1b4a5', outline=INK, width=4)
        draw.rectangle((x-41, y+37, x+42, y+55), fill=GOLD, outline=INK, width=3)
        for dx in (-34, 0, 34):
            diamond(draw, x+dx, y+13, 6, 12, '#a07ba8')


def centre(draw, variant):
    if variant == 0:
        # A faceted compass and a deliberately off-centre crescent.
        draw.ellipse((405, 356, 793, 744), outline=INK, width=5)
        draw.ellipse((424, 375, 774, 725), outline=GOLD, width=3)
        draw.polygon([(588, 391), (633, 527), (741, 565), (635, 598), (590, 711), (553, 597), (446, 565), (552, 528)], fill=LILAC, outline=INK, width=5)
        draw.polygon([(588, 397), (633, 527), (590, 565), (553, 528)], fill='#9f7daa', outline=PLUM, width=2)
        draw.polygon([(590, 565), (635, 598), (590, 706), (553, 597)], fill='#87638f', outline=PLUM, width=2)
        draw.ellipse((564, 540, 616, 592), fill='white', outline=INK, width=4)
        star(draw, 590, 566, 14, TEAL, 3)
        draw.arc((460, 458, 735, 705), 125, 290, fill=TEAL, width=3)
    elif variant == 1:
        # An asymmetric comet crossing an engraved night chart.
        draw.ellipse((421, 359, 799, 737), outline=INK, width=5)
        draw.ellipse((438, 376, 782, 720), outline=GOLD, width=3)
        draw.line([(422, 654), (478, 614), (526, 585), (566, 546)], fill=TEAL, width=10)
        draw.line([(448, 674), (499, 638), (539, 616), (573, 579)], fill=FADE, width=4)
        draw.ellipse((520, 444, 698, 622), fill='#9974a5', outline=INK, width=6)
        draw.ellipse((540, 464, 678, 602), outline='#e9cfe1', width=3)
        draw.ellipse((573, 497, 645, 569), fill='white', outline=PLUM, width=3)
        star(draw, 609, 533, 19, TEAL, 3)
        for x, y, r in [(725, 419, 15), (739, 493, 10), (468, 477, 13), (684, 665, 17)]:
            star(draw, x, y, r, PLUM, 3)
    elif variant == 2:
        # A winding angular labyrinth and uneven rune stones.
        draw.polygon([(430, 390), (760, 371), (797, 699), (471, 746), (392, 613)], outline=INK, width=6)
        draw.line([(446, 420), (727, 406), (755, 674), (500, 704), (430, 601), (454, 465), (691, 449), (706, 631), (522, 653), (476, 582), (492, 510), (653, 494), (662, 589), (555, 603)], fill=PLUM, width=5, joint='curve')
        diamond(draw, 575, 551, 36, 55, '#a47eac')
        star(draw, 712, 397, 12, TEAL, 3)
        star(draw, 472, 702, 13, GOLD, 3)
    elif variant == 3:
        # A hand-drawn cluster of four different gems.
        draw.arc((390, 350, 807, 767), 23, 315, fill=INK, width=5)
        draw.arc((421, 382, 775, 735), 160, 353, fill=GOLD, width=3)
        diamond(draw, 525, 490, 60, 96, '#a27daf')
        diamond(draw, 667, 454, 54, 83, '#b995a7')
        diamond(draw, 574, 644, 58, 88, '#83a5a0')
        diamond(draw, 704, 613, 47, 72, '#8799b8')
        draw.line([(585, 504), (613, 526), (621, 576), (601, 590)], fill=PLUM, width=3)
        star(draw, 440, 604, 17, TEAL, 3)
    else:
        # An alchemical spiral, offset cross and faceted droplets.
        points = []
        for i in range(280):
            a = i * .065
            radius = 12 + i * .67
            points.append((round(595 + radius*cos(a)), round(557 + radius*sin(a))))
        draw.line(points, fill=INK, width=5, joint='curve')
        draw.arc((386, 346, 804, 764), 26, 316, fill=GOLD, width=4)
        draw.line((595, 357, 595, 759), fill=PLUM, width=3)
        draw.line((396, 557, 795, 557), fill=PLUM, width=3)
        for x, y, w, h in [(444, 440, 18, 36), (737, 478, 20, 39), (490, 689, 16, 31), (718, 660, 17, 34)]:
            diamond(draw, x, y, w, h, '#a584ad')
        draw.ellipse((570, 532, 620, 582), fill='#92709c', outline=INK, width=4)
        star(draw, 595, 557, 12, 'white', 2)


def make_target(name, seed, variant):
    rng = Random(seed)
    image = Image.new('RGB', (SIZE, SIZE), 'white')
    d = ImageDraw.Draw(image)
    d.rectangle((22, 22, 1177, 1177), outline=INK, width=4)
    d.rectangle((36, 36, 1163, 1163), outline=GOLD, width=2)

    # Independent, irregular marks in every part of the image give the
    # tracker distinctive features without printing a coloured background.
    zones = [(48, 48, 370, 350), (404, 48, 803, 320), (839, 48, 1152, 350),
             (48, 380, 330, 815), (870, 380, 1152, 815),
             (48, 846, 370, 1152), (404, 879, 803, 1152), (839, 846, 1152, 1152)]
    for x0, y0, x1, y1 in zones:
        points = [(rng.randrange(x0, x1), rng.randrange(y0, y1)) for _ in range(26)]
        for a, b in zip(points[::3], points[1::3]):
            d.line((a, b), fill=FADE, width=2)
        for x, y in points:
            star(d, x, y, rng.randrange(4, 12), rng.choice([INK, PLUM, GOLD, TEAL]), 2)
    for _ in range(650):
        x, y = rng.randrange(47, 1153), rng.randrange(47, 1153)
        if 355 < x < 845 and 325 < y < 790:
            continue
        radius = rng.choice([1, 1, 2, 3])
        d.ellipse((x-radius, y-radius, x+radius, y+radius), fill=rng.choice([INK, PLUM, GOLD, TEAL]))
        if rng.random() < .16:
            d.line((x+5, y, x+rng.randrange(12, 25), y-rng.randrange(3, 13)), fill=FADE, width=1)

    # Broken charts vary in position and orientation instead of repeating a
    # symmetric logo. The middle symbol differs for every destination.
    for i in range(3):
        left = 142 + i*42 + variant*9
        top = 112 + i*37 + variant*7
        right = 1046 - i*34 - variant*6
        bottom = 1044 - i*37 - variant*8
        start = (37 + variant*51 + i*23) % 360
        d.arc((left, top, right, bottom), start, (start+220) % 360, fill=[PLUM, GOLD, TEAL][i], width=3 if i != 1 else 2)
    for index in range(26):
        side = index % 4
        if side == 0:
            x, y = rng.randrange(150, 1050), rng.randrange(83, 265)
        elif side == 1:
            x, y = rng.randrange(150, 1050), rng.randrange(930, 1115)
        elif side == 2:
            x, y = rng.randrange(77, 270), rng.randrange(300, 900)
        else:
            x, y = rng.randrange(930, 1122), rng.randrange(300, 900)
        glyph(d, x, y, rng.randrange(10, 23), rng.randrange(4), rng.randrange(-25, 26))

    # Different motifs in each corner make targets distinct at phone distance.
    corner_sets = [
        ['moth', 'key', 'leaf', 'hourglass'],
        ['moon', 'bottle', 'feather', 'shield'],
        ['book', 'comet', 'leaf', 'flame'],
        ['dice', 'crown', 'key', 'feather'],
        ['flame', 'moon', 'hourglass', 'bottle']
    ]
    for index in range(4):
        anchors = [(172, 190), (1027, 180), (160, 1015), (1029, 1020)]
        x, y = anchors[index]
        x += rng.randrange(-24, 25)
        y += rng.randrange(-24, 25)
        corner(d, x, y, corner_sets[variant][index])
        for _ in range(8):
            dx, dy = rng.randrange(-70, 71), rng.randrange(-70, 71)
            star(d, x+dx, y+dy, rng.randrange(5, 11), rng.choice([INK, PLUM, GOLD]), 2)

    centre(d, variant)
    DESTINATION.mkdir(parents=True, exist_ok=True)
    output = DESTINATION / f'{name}.png'
    image.save(output, optimize=True)
    print(f'Created {output}')


if __name__ == '__main__':
    for target in TARGETS:
        make_target(*target)
