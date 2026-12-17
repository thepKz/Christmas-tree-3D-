"""Prepare working maps after reviewing sources.py outputs, before running Blender."""
from math import cos, sin, tau
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path('assets-src/H-blender')
RNG = np.random.default_rng(1224)


def photo(name):
    return Image.open(ROOT / f'{name}.png').convert('RGB')


def save(pixels, name):
    Image.fromarray(np.uint8(np.clip(pixels, 0, 255))).save(ROOT / f'{name}.png')


def papers():
    """Five contiguous panels per row: front, right, back, left, top. UVs never tile over an AO island."""
    for name, patterns in [('wrap', ['wine', 'tartan', 'kraft']), ('brocade', ['foil', 'foil'])]:
        atlas = Image.new('RGB', (1024, 1024), '#cfaa68')
        for row, pattern in enumerate(patterns):
            source = photo(pattern)
            if pattern == 'foil':
                ink = ImageOps.autocontrast(source.convert('L'), cutoff=0.15)
                dark, light = ('#825021', '#ffdd87') if not row else ('#062733', '#147575')
                source = ImageOps.colorize(ink, dark, light).crop((0, 0, 540, 540))
            if pattern == 'tartan':
                source = source.point(lambda value: value * 1.42 + 4)
            for panel in range(5):
                tile = source.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if panel % 2 else source
                tile = tile.resize((204, 232), Image.Resampling.LANCZOS)
                if panel in (1, 3) and not (pattern == 'foil' and row):
                    crease = ImageDraw.Draw(tile, 'RGBA')
                    for edge in (0, 203):
                        crease.line((edge, 18, 102, 117, edge, 216), (31, 9, 6, 58), 2)
                        crease.line((edge, 16, 102, 115, edge, 214), (248, 214, 158, 70), 1)
                pos = (204 * panel, row * 336)
                atlas.paste(tile, pos)
                atlas.paste(tile.crop((0, 0, 204, 73)), (pos[0], pos[1] + 238))
        atlas.save(ROOT / f'{name}.png')


def silk():
    along, across = np.mgrid[:128, :256]
    fiber = 233 + RNG.normal(0, 8, (1, 256)) + 11 * np.cos(2.1 * (along * 2 + across))
    edge = np.minimum(across, 255 - across)
    fiber -= 62 * np.exp(-((edge - 12) / 2.5) ** 2)
    fiber += np.where((edge > 6) & (edge < 11) & (along % 8 < 6), 25, 0)
    save(np.repeat(fiber[..., None], 3, axis=2), 'silk')


def chalet():
    atlas = Image.new('RGB', (1024, 1024), 'white')
    atlas.paste(photo('cedar').resize((1024, 512)), (0, 0))
    vertical, horizontal = np.mgrid[-1:1:512j, -1:1:512j]
    radius = np.hypot(horizontal + .14, vertical - .08)
    grain = np.sin(radius * 118 + 3 * np.sin(horizontal * 9) + np.cos(vertical * 17))
    rings = 1 - .17 * grain ** 7 - .09 * grain + RNG.normal(0, .08, radius.shape)
    rings[radius > .91] *= .67
    end = Image.fromarray(np.uint8(np.clip(rings[..., None] * [192, 119, 62], 0, 255)))
    pencil = ImageDraw.Draw(end, 'RGBA')
    for index in range(9):
        angle = RNG.random() * tau
        pencil.line([(256 + extent * cos(angle + RNG.uniform(-.025, .025)),
                      256 + extent * sin(angle)) for extent in range(255, int(RNG.uniform(30, 211)), -14)],
                    (49, 21, 10, 170), 3)
    atlas.paste(end, (0, 512))
    stone = RNG.normal(131, 22, (416, 512))
    for step in (4, 12, 28):
        noise = Image.fromarray(RNG.normal(120, 19, (step, step)).astype('float32'))
        stone += np.asarray(noise.resize((512, 416))) - 120
    masonry = Image.fromarray(np.uint8(stone.clip(0, 255))).convert('RGB')
    mortar = ImageDraw.Draw(masonry, 'RGBA')
    for offset in range(0, 416, 52):
        cuts = [0, *sorted(RNG.integers(25, 487, 4)), 512]
        for start, end in zip(cuts, cuts[1:]):
            mortar.rounded_rectangle((float(start), offset, float(end), offset + 51), radius=9,
                                     fill=(86, 57, 38, int(RNG.integers(15, 110))),
                                     outline=(51, 45, 41, 200), width=4)
            mortar.line((float(start), offset + 4, float(end), offset + 4), (250, 212, 179, 122), 2)
    atlas.paste(masonry, (512, 512))
    atlas.save(ROOT / 'timber.png')
    warmth = np.exp(-.8 * ((vertical - .25) ** 2 + .66 * horizontal ** 2))
    curtain = .42 * (abs(horizontal) > .69 + .13 * np.cos(vertical * 3 + 1))
    glow = (.96 - curtain * (1 + .32 * np.sin(50 * horizontal))) * warmth
    save([126, 44, 9] + glow[..., None] * [165, 148, 62], 'hearth')


def needles():
    atlas = []
    for variant in ('spray', 'snowy'):
        image = Image.open(ROOT / f'{variant}.png').convert('RGBA')
        image = image.resize((512, 512), Image.Resampling.LANCZOS)
        opacity = np.asarray(image.getchannel('A').filter(ImageFilter.MaxFilter(3)), dtype=float)
        branch = np.array(image.convert('RGB'), dtype=float)
        branch *= [.56, .79, .73] if variant == 'spray' else [.71, .86, .96]
        branch[opacity < 125] = [29, 63, 56]
        atlas.append(np.dstack((branch, opacity)))
    save(np.vstack(atlas), 'needles')


if __name__ == '__main__':
    papers()
    silk()
    chalet()
    needles()
