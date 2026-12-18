import sys
from pathlib import Path

import numpy as np
from PIL import Image


def pixels(values):
    return np.clip(values + .5, 0, 255).astype('uint8')


def mix(first, second, amount):
    return first + (np.asarray(second, np.float32) - first) * amount[..., None]


def ramp(start, end, value):
    step = np.clip((value - start) / (end - start), 0, 1)
    return step * step * (3 - 2 * step)


def soft(value, width):
    return np.exp(-(value / width) ** 2)


def iris(female):
    row, col = np.indices((320, 320), dtype=np.float32) - 159.5
    across = col / (105 if female else 110)
    down = (row - (1 if female else 6)) / (125 if female else 129)
    radius = np.hypot(across, down)
    angle = np.arctan2(across, down)
    night = [21, 17, 33] if female else [22, 22, 31]
    mid = [69, 63, 84] if female else [95, 97, 109]
    pearl = [160, 152, 186] if female else [179, 185, 194]
    colour = mix(night, mid, ramp(-.38, .56, down))
    petals = np.sin(17 * angle + radius) + .43 * np.sin(37 * angle - 2 * radius)
    rays = petals * .22 + .13 * np.cos(91 * angle) + .10 * np.sin(132 * angle)
    crescent = soft(radius - .71 - .024 * petals, .156) * ramp(.06, .74, down)
    colour = mix(colour, pearl, (.79 + rays) * crescent)
    colour = mix(colour, pearl, .24 * soft(radius - .79, .024) * ramp(.32, .69, down))
    colour = mix(colour, mid, .42 * soft(radius - .72, .28) * soft(down + .26, .22))
    pupil = np.hypot(across / (.385 if female else .36), (down + .035) / .535)
    colour = mix(colour, [187, 148, 148], .48 * soft(pupil - 1.08, .07) * ramp(.12, .49, down))
    colour = mix(colour, [14, 12, 24], ramp(1.09, .94, pupil))
    colour = mix(colour, [12, 11, 24], ramp(.78, .936, radius))
    colour = mix(colour, night, .68 * ramp(-.29, -.36, down + .19 * across**2))
    window = soft(across - .59, .21) * soft(down + .32, .35)
    colour = mix(colour, [141, 147, 184], .47 * window * ramp(.03, -.02, down + .51 * across - .14))
    rim = soft(radius - .775, .015) * ramp(.39, .54, down) * ramp(.36, .07, across)
    colour = mix(colour, [239, 210, 191], .67 * rim)
    for center_col, center_row, size in [(-33, -33, 17), (54, 38, 10)]:
        distance = np.hypot((col - center_col) * .94, row - center_row)
        colour = mix(colour, [217, 203, 250], .42 * soft(distance, size * 1.53))
        colour = mix(colour, [255, 250, 244], ramp(size + 1, size - 1, distance))
    return pixels(colour), pixels(255 * ramp(1.012, .99, radius))


def features(base, female):
    row, col = np.indices(base.shape[:2], dtype=np.float32)
    side = abs(col - 511.5)
    cheek = soft(side - 188, 104) * soft(row - 642 + .19 * (side - 188), 49)
    colour = mix(base, [239, 115, 125], cheek * (.22 if female else .115))
    edge = np.interp(side, [116, 130, 145, 161, 176, 192, 205, 214, 220, 226],
                     [586, 591, 594, 596, 595, 591, 584, 575, 564, 552]).astype(np.float32)
    under = soft(side - 178, 60) * soft(row - edge - 6, 15)
    colour = mix(colour, [198, 99, 112], under * (.36 if female else .23))
    colour = mix(colour, [255, 250, 227], .6 * soft(side - 168, 42) * soft(row - edge - 12, 3.5))
    liner = ramp(126, 180, side) * ramp(226, 205, side) * soft(row - edge - .85, 2.6)
    colour = mix(colour, [82, 39, 55], .83 * liner)
    if female:
        colour = mix(colour, [77, 41, 47], .88 * ramp(3.8, 1.9, np.hypot(col - 730, row - 611)))
    bridge = soft(col - 501, 13) * soft(row - 636, 36) * ramp(512, 507, col)
    colour = mix(colour, [186, 102, 102], .34 * bridge)
    colour = mix(colour, [222, 92, 86], .19 * soft(side, 25) * soft(row - 660, 19))
    colour = mix(colour, [148, 82, 71], .64 * soft(col - 508, 6) * soft(row - 671 + .4 * side, 3))
    colour = mix(colour, [255, 254, 237], .99 * soft(col - 518, 7) * soft(row - 651, 5.5))
    mouth = row - 775 + (5.2 if female else 3.2) * (side / 62) ** 2
    tint = soft(side, 50) * (.91 if female else .36)
    bow = soft(mouth + 4 + 3 * soft(side - 15, 10), 5)
    colour = mix(colour, [207, 100, 110], tint * bow)
    colour = mix(colour, [239, 114, 132], tint * soft(mouth - 8, 7.6))
    colour = mix(colour, [102, 46, 52], .85 * ramp(66, 55, side) * soft(mouth, 2.6))
    colour = mix(colour, [158, 82, 75], .22 * soft(side, 22) * soft(mouth - 17, 4))
    if female:
        reflection = soft(col - 508, 13) + .69 * soft(col - 529, 3.6)
        colour = mix(colour, [255, 248, 228], reflection * soft(mouth - 10, 3.8))
    return pixels(colour)


def portrait(base, shade, ink, female):
    face = base[:1024, :1024, :3]
    painted = features(face.astype(np.float32), female)
    shadow = shade[:1024, :1024]
    shadow[:] = pixels(shadow.astype(np.float32) + painted - face)
    face[:] = painted
    for start, end in [(0, 512), (1200, 1490)]:
        strokes = ink[start:end]
        panel = np.concatenate((strokes, strokes[:, ::-1]), axis=1)
        base[start:end, 1024:] = panel
        shade[start:end, 1024:] = panel[:, :, :3]
    base[1024:1536, :1024] = 0
    shade[1024:1536, :1024] = 0
    colour, alpha = iris(female)
    for center in (258, 766):
        area = np.s_[1636:1956, center-160:center+160]
        base[area][:, :, :3] = colour
        base[area][:, :, 3] = alpha
        shade[area] = pixels(colour * [.91, .91, .97])
    row, col = np.indices((512, 1024), dtype=np.float32)
    lid = ramp(302, 231, row - .0008 * (col % 512 - 256) ** 2)
    for layer in (base, shade):
        sclera = layer[512:1024, 1024:, :3]
        sclera[:] = pixels(mix(sclera.astype(np.float32), [121, 91, 112], .52 * lid))
        teeth = layer[1536:1792, 1024:1280, :3]
        teeth[:] = pixels(teeth * [.93, .80, .79])
        cavity = layer[1792:, 1024:1536, :3]
        cavity[:] = pixels(cavity * [.64, .41, .48])
        tongue = layer[1536:1792, 1280:1536, :3]
        tongue[:] = pixels(tongue * [1, .79, .82])


def hair(base, shade, female):
    size, left = (512, 1024) if female else (256, 0)
    for panel, center in enumerate((.38, .565 if female else .40)):
        area = np.s_[size*panel:size*(panel+1), left:left+size, :3]
        down, across = (np.indices((size, size), dtype=np.float32) + .5) / size
        flow = across + .005 * np.sin(9 * down + 32 * across) + .007 * np.cos(6 * down)
        wave = .51 * np.cos(62 * flow) + .32 * np.cos(127 * flow + 3) + .17 * np.sin(288 * flow)
        strands = .62 * np.sin(206 * flow) + .38 * np.sin(334 * flow + down)
        light = soft(down - .54, .36) * (.79 + .37 * wave + .15 * strands)
        root = [13, 11, 23] if female else [20, 17, 30]
        mid = [56, 52, 80] if female else [54, 54, 74]
        colour = mix(root, mid, light)
        band = down - center + .024 * np.cos(21 * flow) + .028 * wave
        glint = ramp(.068 + .032 * strands, .007, abs(band)) * ramp(-.65, .69, wave + .36 * strands)
        reflection = ramp(-.01, .008, band) * soft(band, .12)
        shine = [159, 150, 215] if female else [143, 156, 203]
        colour = mix(colour, shine, .68 * glint + .11 * reflection)
        colour = mix(colour, shine, .22 * soft(down - .77, .105) * ramp(-.35, .8, -wave + .3 * strands))
        colour = mix(colour, root, .64 * ramp(.80, .98, -strands) * ramp(.02, .3, down))
        base[area] = pixels(colour)
        shade[area] = pixels(colour * [.75, .76, .87])
    crown = np.s_[:512, 1536:] if female else np.s_[256:512, 256:512]
    fringe = .22 + .31 * soft(down - .53, .29) + .09 * wave
    undercoat = mix(root, mid, fringe)
    mask = base[crown][:, :, 3] > 0
    base[crown][mask, :3] = pixels(undercoat)[mask]
    shade[crown][mask] = pixels(undercoat * [.75, .76, .87])[mask]


def topstitch(gain, points, weight, mirror=True):
    distance = 0
    for (start_col, start_row), (end_col, end_row) in zip(points, points[1:]):
        left, right = sorted((start_col, end_col))
        top, bottom = sorted((start_row, end_row))
        left, top = max(0, left - 9), max(0, top - 9)
        segment = np.s_[top:bottom+10, left:right+10]
        row, col = np.indices(gain[segment].shape, dtype=np.float32)
        row += top - start_row
        col += left - start_col
        width, height = end_col - start_col, end_row - start_row
        length = np.hypot(width, height)
        across = (row * width - col * height) / length
        along = (col * width + row * height) / length
        dash = ramp(-.65, .15, np.cos((distance + along) * .57))
        crease = -.28 * soft(across, 1.85) + .12 * soft(across - 2.8, 1.9)
        thread = dash * (.23 * soft(across - 4.2, 1.48) - .17 * soft(across - 5.9, 1.65))
        change = weight * (crease + thread) * (along >= 0) * (along < length)
        gain[segment] += change
        if mirror:
            gain[:, ::-1][segment] += change
        distance += length


def hoodie(gain, row, col):
    side = abs(col - 511.5)
    ribbing = ((row > 402) & (row < 500) & (side > 210)) | (row > 930)
    gain += ribbing * (.073 * np.cos(col * .76) - .054)
    gain -= .15 * soft(side - 124, 22) * soft(row - 861, 57)
    gain -= .10 * soft(side - 171, 26) * soft(row - 649, 60)
    drawstring = (side > 147) & (side < 158) & (row > 431) & (row < 525)
    gain[drawstring] *= 1 + .13 * np.cos(row[drawstring] * 1.55 + side[drawstring] * .77)
    for path in [
        [(6, 182), (45, 163), (100, 133), (143, 127), (180, 133), (265, 178), (299, 185)],
        [(6, 402), (298, 402)], [(8, 412), (294, 412)],
        [(248, 121), (511, 121)], [(311, 681), (311, 928)],
        [(383, 480), (412, 479), (423, 504), (451, 526), (511, 540)],
        [(402, 782), (511, 782)], [(405, 785), (379, 876), (390, 923)],
        [(429, 785), (387, 902)], [(106, 932), (511, 932)],
    ]:
        topstitch(gain, path, .73)
    topstitch(gain, [(512, 148), (512, 297)], .59, False)


def trench(gain, row, col):
    side = abs(col - 255.5)
    gain -= .056 * soft(side - 19, 17) * soft(row - 174, 34)
    gain -= .066 * soft(side - 55, 8) * soft(row - 296, 18)
    for path in [
        [(37, 5), (37, 104)], [(100, 134), (118, 132), (137, 123), (146, 107)],
        [(103, 187), (161, 187)], [(180, 193), (180, 380)],
        [(191, 111), (191, 185), (232, 185)],
        [(209, 112), (204, 143), (233, 133)], [(223, 145), (207, 154), (225, 172), (248, 190)],
        [(209, 271), (197, 307), (207, 311), (221, 276), (209, 271)],
        [(108, 259), (151, 248), (155, 263), (112, 274), (108, 259)],
        [(103, 382), (255, 382)],
    ]:
        topstitch(gain, path, .32)
    topstitch(gain, [(256, 183), (243, 210), (234, 251), (247, 382)], .47, False)
    for center_col, center_row in [(21.8, 207), (19, 251), (22, 291)]:
        button = np.hypot(side - center_col, row - center_row)
        gain *= 1 - .44 * ramp(4.4, 3.4, button) + .24 * soft(button - 4.9, .85)


def wardrobe(base, shade, female):
    area = np.s_[:1024, :1024] if female else np.s_[1024:1434, :512]
    panel = base[area]
    swatch = 'rib.png' if female else 'weave.png'
    tile = Image.open(Path(__file__).with_name(swatch))
    if not female:
        tile = tile.resize((430, 430), Image.Resampling.BICUBIC)
    tile = np.asarray(tile, dtype=np.float32)
    row, col = np.indices(panel.shape[:2])
    grain = (tile[row % len(tile), col % len(tile)] - 128) / 37
    if female:
        gain = 1 + .092 * grain
        hoodie(gain, row, col)
    else:
        sleeve = row < 105
        grain[sleeve] = (tile[col[sleeve] % len(tile), row[sleeve]] - 128) / 37
        gain = 1 + .034 * np.clip(grain, -1.6, 1.6)
        trench(gain, row, col)
    gain[panel[:, :, 3] == 0] = 1
    for layer in (panel[:, :, :3], shade[area]):
        layer[:] = pixels(layer * gain[..., None])


def paint(prefix, female):
    for part, name in [('face', 'faceShade'), ('body', 'bodyShade')]:
        base = np.array(Image.open(f'{prefix}-{part}.png'))
        shade = np.array(Image.open(f'{prefix}-{name}.png'))
        if part == 'face':
            ink = np.array(Image.open(f'{prefix}-ink.png'))
            portrait(base, shade, ink, female)
        else:
            hair(base, shade, female)
            wardrobe(base, shade, female)
        for label, data in [(part, base), (name, shade)]:
            Image.fromarray(data).save(f'{prefix}-{label}-paint.png', compress_level=1)


if __name__ == '__main__':
    paint(sys.argv[1], sys.argv[2] == 'her')
