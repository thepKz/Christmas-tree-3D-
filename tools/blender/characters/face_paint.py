"""Bake the 1K atlas and light-space lookup. Run with system Python, not bpy."""
from pathlib import Path

import numpy as np
from PIL import Image

from face_sources import RAW


def read(name):
    return np.asarray(Image.open(RAW / f'{name}.png').convert('RGB'), dtype=float)


def image(array):
    return Image.fromarray(np.clip(array, 0, 255).astype('uint8'))


def smooth(low, high, value):
    unit = np.clip((value - low) / (high - low), 0, 1)
    return unit * unit * (3 - 2 * unit)


def sample(paint, across, down):
    column = (np.clip(across, 0, 1) * (paint.shape[1]-1)).astype(int)
    row = (np.clip(down, 0, 1) * (paint.shape[0]-1)).astype(int)
    return paint[row, column]


def iris(her):
    brush = read('honey' if her else 'fjord')
    down, across = (np.indices((320, 320)) - 160) / 144
    radius = np.hypot(across, down)
    colour = sample(brush, .5+.451*across, .496+.451*down)
    ink = np.array([45, 17, 33] if her else [14, 24, 48])
    vignette = np.maximum(.62*smooth(.03, -.72, down), smooth(.83, .977, radius))
    colour += (ink-colour)*vignette[..., None]
    pupil = smooth(.466, .405, radius)
    pupil_colour = ink*.68+np.array([31, 11, 23] if her else [6, 24, 31])*smooth(0, .5, down)[..., None]
    return colour + (pupil_colour-colour)*pupil[..., None]


def bake(who):
    her = who == 'her'
    output = Path('public/characters') / who
    output.mkdir(parents=True, exist_ok=True)
    row, col = np.indices((1024, 1024))
    angle = (col-512)/303
    horizontal = 108*np.sin(angle)
    height = (381-row)/2.4
    distance = abs(horizontal)

    def wash(center, level, wide, tall):
        return np.exp(-((distance-center)/wide)**2-((height-level)/tall)**2)

    flesh = np.array([255., 231, 216] if her else [254., 222, 200])
    base = np.tile(flesh, (1024, 1024, 1))
    rouge = read('rouge')
    decal = sample(rouge, .5+(distance-55)/84, .5-(height+26)/48)
    base += (decal-rouge[:32].mean(axis=(0, 1)))*wash(55, -26, 49, 24)[..., None]*(1.17 if her else .64)
    for across, level in ((54, -22), (57, -21.4), (37, -29)):
        base += wash(across, level, 1.42, 1.15)[..., None]*[38, 53, 45]
    base -= wash(0, -32, 9, 6)[..., None]*[0, 37, 33]
    base -= wash(2, -36, 6, 2)[..., None]*[6, 32, 28]
    base += wash(0, -29, 3, 1.6)[..., None]*[15, 35, 36]
    base -= wash(0, -56, 18, 5)[..., None]*[1, 30 if her else 16, 23 if her else 11]
    base -= wash(0, -65, 10, 2)[..., None]*[5, 27, 24]
    base -= wash(45, 13, 29, 9)[..., None]*[8, 39, 39]
    base -= wash(46, -13, 32, 4)[..., None]*[2, 17, 21]
    occlusion = np.clip(.14*wash(43, 11, 33, 11)+.15*smooth(68, 109, distance)
                        +.38*smooth(32, 108, height)+.23*smooth(-72, -113, height), 0, .6)
    base -= occlusion[..., None]*[27, 111, 118]
    fringe = 50-26*wash(5, 24, 13, 42)-14*wash(65, 24, 22, 55)
    base -= smooth(fringe-5, fringe+5, height)[..., None]*[9, 34, 32]

    threshold = .53-.292*angle + .047*wash(42, -28, 38, 17) - .035*wash(46, 9, 31, 9)
    threshold -= (.078 if her else .098)*wash(14, -34, 14, 5)*smooth(-1, 7, horizontal)
    threshold += .054*wash(0, -29, 6, 12)-.09*smooth(-66, -100, height)
    data = np.stack([255*threshold, 255*(1-occlusion), np.full_like(row, 32)], -1)
    base[648:, 656:] = flesh - smooth(685, 988, row[648:, 656:])[..., None]*[11, 49, 53]
    data[648:, 656:] = [65, 186, 32]
    base[672:992, 8:328] = iris(her)
    base[656:, 330:416] = [255, 250, 240] - smooth(830, 715, row[656:, 330:416])[..., None]*[56, 63, 46]
    data[656:, :416] = [240, 255, 96]
    swatches = [
        ('351b2a' if her else '1c1623', 128), ('834046' if her else '392738', 160),
        ('ce7774', 128), ('f9b4a3', 128), ('ffffff', 96), ('fff6d9', 96),
        ('592236', 192), ('f08486', 192), ('fff7ec', 192), ('fff6df', 32),
        ('fb897f', 32), ('e96c67', 32), ('c27062', 32), ('ab4657', 192),
        ('faf0da', 96), ('d6877e', 32),
    ]
    for index, (hexcode, kind) in enumerate(swatches):
        left, top = 424+56*(index % 4), 670+76*(index//4)
        tile = np.s_[top:top+76, left:left+56]
        base[tile] = list(bytes.fromhex(hexcode))
        data[tile] = [232, 255, kind]
    shade = np.array([1., .60, .56])
    ramp = smooth(.425, .56, np.linspace(0, 1, 608))[:, None]
    base[989:1024, 416:] = 255*(shade+(1-shade)*ramp)
    image(base).save(RAW / f'{who}.png')
    image(data).save(output/'face_sdf.webp', lossless=True, method=6)
    print(who, 'threshold left/center/right', data[380, [242, 512, 782], 0].astype(int))


if __name__ == '__main__':
    for character in ('her', 'him'):
        bake(character)
